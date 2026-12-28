"""Turns the clean pages into office scans, and binds them into one PDF per file.

python scan.py <folder with the clean pages> [UV01,T5,...]

For every page it writes down, in plain words, exactly what was done to it (cases/truth.json).
The places of the printed values are carried through every tilt and photo, so check.py can cut them out.
"""
import io, json, sys, zlib, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
CASES = HERE.parent
RAW = Path(sys.argv[1])
ONLY = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else set()
SRC = 200 / 96  # clean pictures are drawn at 200 dots an inch; boxes are in 96-an-inch units

# How each file was "scanned". One machine per file, as in an office.
FILE_MODE = dict(UV01='colour', UV02='grey', UV03='photocopy', UV04='colour', UV05='grey', UV06='colour', UV07='photocopy', UV08='grey',
                 UV09='colour', UV10='photocopy', UV11='colour', UV12='colour', UV13='grey', UV14='photocopy', UV15='colour', UV16='grey',
                 UV17='colour', UV18='photocopy', UV19='grey', UV20='colour', UV21='grey', UV22='photocopy', UV23='colour', UV24='photocopy',
                 T1='colour', T2='grey', T3='photocopy', T4='colour', T5='colour', T6='colour')
PAGE_MODE = {'UV06p3': 'phone', 'UV12p4': 'phone', 'UV19p8': 'phone', 'UV13p4': 'phone', 'T5p3': 'phone', 'UV11p4': 'photocopy', 'T5p2': 'photocopy',
             'UV04p2': 'photocopy', 'UV09p3': 'photocopy', 'UV15p4': 'photocopy', 'UV20p3': 'photocopy', 'UV23p3': 'photocopy', 'T1p3': 'photocopy', 'UV17p4': 'photocopy', 'UV01p4': 'photocopy'}
SIDEWAYS = {'UV08p6'}  # fed into the scanner the wrong way round
BLUR_BANDS = {'UV13p4': ['account_number', 'ifsc'], 'T5p3': ['account_number', 'ifsc']}
FOLD_ON = {'UV11p4': 'account_number', 'T5p2': 'account_number'}
SOFT_FOLDS = {'UV02p5', 'UV05p1', 'UV08p6', 'UV10p7', 'UV15p7', 'UV16p5', 'UV18p1', 'UV19p7', 'UV21p2', 'UV24p6', 'T2p1'}


def cloud(rng, h, w, cells):
    """Slow, uneven light: a few random values, stretched smooth over the page. Range about -1 to 1."""
    a = rng.uniform(0, 255, (max(2, int(cells * h / w)), cells)).astype(np.uint8)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC), np.float32) / 127.5 - 1


def homography(src, dst):
    A, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    return np.append(np.linalg.solve(np.array(A, float), np.array(b, float)), 1).reshape(3, 3)


def warp(im, H, size, fill):
    c = np.linalg.inv(H)
    c = (c / c[2, 2]).ravel()[:8]
    return im.transform(size, Image.PERSPECTIVE, tuple(c), Image.BICUBIC, fillcolor=fill)


def move(H, box):
    x0, y0, x1, y1 = [v * SRC for v in box]
    p = H @ np.array([[x0, x1, x1, x0], [y0, y0, y1, y1], [1, 1, 1, 1]], float)
    p = p[:2] / p[2]
    return [float(p[0].min()), float(p[1].min()), float(p[0].max()), float(p[1].max())]


def smear(im, length, angle):
    """Motion blur: the picture laid over itself many times along a short line."""
    a = np.asarray(im, np.float32)
    out = np.zeros_like(a)
    n = max(3, int(length))
    dx, dy = np.cos(np.radians(angle)), np.sin(np.radians(angle))
    for i in range(n):
        t = (i / (n - 1) - .5) * length
        out += np.roll(a, (int(round(t * dy)), int(round(t * dx))), (0, 1))
    return out / n


def fold(a, y, slope, strength, rng, width=1.6):
    """One fold line from edge to edge: a thin dark line, a pale line where ink rubbed off, and a soft shadow on one side."""
    h, w = a.shape[:2]
    xs = np.arange(w)
    wander = np.interp(xs, np.linspace(0, w, 24), rng.normal(0, 1.1, 24))
    line = y + slope * (xs - w / 2) + wander
    y0, y1 = max(0, int(line.min()) - 40), min(h, int(line.max()) + 40)
    d = np.arange(y0, y1)[:, None] - line[None, :]
    dark = strength * np.exp(-(d / width) ** 2) * np.interp(xs, np.linspace(0, w, 60), rng.uniform(.55, 1, 60))
    shade = strength * .16 * np.exp(-np.clip(d, 0, None) / 14) * (d > 0)
    pale = strength * .22 * np.exp(-((d + width * 2.2) / 1.5) ** 2)
    f = 1 - dark - shade
    seg = a[y0:y1]
    if a.ndim == 3:
        f, pale = f[..., None], pale[..., None]
    a[y0:y1] = seg * f + (245 - seg) * pale
    return a


def age(pid, kind, boxes):
    cid = pid.split('p')[0]
    fr = np.random.default_rng(zlib.crc32(cid.encode()))  # same for the whole file
    r = np.random.default_rng(zlib.crc32(pid.encode()))
    mode = PAGE_MODE.get(pid, FILE_MODE[cid])
    im = Image.open(RAW / f'{pid}.png').convert('RGB')
    W, H0 = im.size
    did = []
    dpi = int(fr.choice([170, 180, 190]))
    violet = None
    if pid in FOLD_ON:  # a grey copy, with the office stamp put on afterwards in violet ink
        b = [int(v * SRC) for v in next(x for x in boxes if x['f'] == 'x_stamp')['box']]
        c = np.asarray(im, np.float32)
        m = np.zeros((H0, W), np.float32)
        q = c[b[1] - 12:b[3] + 12, b[0] - 12:b[2] + 12]
        m[b[1] - 12:b[3] + 12, b[0] - 12:b[2] + 12] = np.clip((q[..., 2] - q[..., 1] - 16) / 22, 0, 1)
        violet = m
    if mode in ('grey', 'photocopy'):
        im = im.convert('L')
    soft = float(r.uniform(.45, .75)) if mode != 'phone' else .7
    im = im.filter(ImageFilter.GaussianBlur(soft))
    a = np.asarray(im, np.float32).copy()
    ch = (lambda m: m[..., None]) if a.ndim == 3 else (lambda m: m)

    if mode == 'photocopy':
        # copier: greys pushed apart, toner a little thin in patches
        a = 255 * np.clip((a / 255 - .13) / .80, 0, 1) ** 1.12
        thin = np.clip(cloud(r, H0, W, 9), 0, 1) * .22
        a = a + (255 - a) * ch(thin) * (a < 170)
        did.append('photocopy look: grey, more contrast, toner thinner in patches (up to 22%)')
    elif mode == 'grey':
        did.append('scanned in grey')
    elif mode == 'colour':
        did.append('scanned in colour')

    if pid in FOLD_ON:
        a = np.repeat(a[..., None], 3, 2)
        a = a * (1 - violet[..., None] * (1 - np.array([.77, .69, .95], np.float32)))
        ch = lambda m: m[..., None]
        did.append('round violet stamp, BRANCH COPY, partly over the name and address')
        b = next(x for x in boxes if x['f'] == FOLD_ON[pid])['box']
        y = (b[1] * .42 + b[3] * .58) * SRC
        a = fold(a, y, .006, .62, r, 1.9)
        did.append('one dark fold line drawn right across the account number line, edge to edge')
    if pid in SOFT_FOLDS:
        for k in (1, 2):
            a = fold(a, H0 * k / 3 + r.uniform(-25, 25), r.uniform(-.004, .004), float(r.uniform(.2, .28)), r, 1.5)
        did.append('two faint fold lines, as if folded in three')

    if mode == 'phone':
        out = phone(pid, a, boxes, r, did)
        return out + (did, mode, 200)

    # paper colour, uneven light
    tone = np.array(fr.choice([[250, 248, 241], [247, 246, 243], [252, 250, 244]]) if mode == 'colour' else [float(fr.uniform(241, 250))], np.float32)
    if a.ndim == 3 and tone.size == 1:
        tone = np.repeat(tone, 3)
    a = a * (tone / 255 if a.ndim == 3 else tone[0] / 255)
    gx, gy = r.uniform(-1, 1), r.uniform(-1, 1)
    s = float(r.uniform(.03, .085))
    yy, xx = np.mgrid[0:H0, 0:W].astype(np.float32)
    light = 1 - s * (.5 + .5 * (gx * (xx / W * 2 - 1) + gy * (yy / H0 * 2 - 1)) / (abs(gx) + abs(gy) + .01)) + .012 * cloud(r, H0, W, 5)
    side = r.choice(['left', 'right', 'none', 'top'])
    if side != 'none':
        dd = {'left': xx, 'right': W - xx, 'top': yy}[side]
        light = light - .30 * np.exp(-dd / r.uniform(9, 20))
        did.append(f'dark shadow along the {side} edge')
    a = a * ch(light)
    did.append(f'uneven light, up to {s * 100:.0f}% darker across the page')
    if fr.random() < .55:  # punched for the file
        for cy in (.36, .64):
            cx0, cy0 = 40 + r.uniform(-4, 4), H0 * cy + r.uniform(-6, 6)
            dist = np.hypot(xx - cx0, yy - cy0)
            k = np.clip((23 - dist) / 2, 0, 1)
            a = a * ch(1 - k) + ch(k) * (70 if mode != 'photocopy' else 28)
        did.append('two punch holes in the left margin')
    for _ in range(int(r.integers(0, 3)) if mode != 'colour' else 0):
        x = int(r.uniform(.05, .95) * W)
        a[:, x:x + 2] *= float(r.uniform(.86, .94))
        if 'faint copier streaks from top to bottom' not in did:
            did.append('faint copier streaks from top to bottom')
    n = int(r.integers(60, 260) * (1.7 if mode == 'photocopy' else .6))
    for x, y, q in zip(r.integers(4, W - 4, n), r.integers(4, H0 - 4, n), r.random(n)):
        a[y:y + 1 + int(q * 2.4), x:x + 1 + int(q * 1.9)] *= .45 + q * .3
    did.append(f'{n} dust specks')
    # slight turn on the glass, and down to the final size
    tilt = float(r.uniform(.25, 1.15) * r.choice([-1, 1]))
    k = dpi / 200
    ow, oh = round(W * k), round(H0 * k)
    t = np.radians(tilt)
    c, sn = np.cos(t) * k, np.sin(t) * k
    sx, sy = r.uniform(-5, 5), r.uniform(-4, 3)
    Hm = np.array([[c, -sn, ow / 2 - c * W / 2 + sn * H0 / 2 + sx], [sn, c, oh / 2 - sn * W / 2 - c * H0 / 2 + sy], [0, 0, 1]])
    lid = 236 if mode == 'colour' else 60 if mode == 'photocopy' else 214
    pic = warp(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), Hm, (ow, oh), (lid,) * 3 if a.ndim == 3 else lid)
    did.append(f'turned {abs(tilt):.1f} degrees {"right" if tilt > 0 else "left"}')
    a = np.asarray(pic, np.float32)
    sig = float(fr.uniform(2.2, 3.6) if mode != 'photocopy' else fr.uniform(4.2, 6.2))
    g = r.normal(0, sig, a.shape[:2]).astype(np.float32)
    a = a + ch(g)
    did.append(f'grey noise, strength {sig:.1f} of 255')
    pic = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if pid in SIDEWAYS:
        pic = pic.transpose(Image.ROTATE_90)
        Hm = np.array([[0, 1, 0], [-1, 0, ow], [0, 0, 1]], float) @ Hm  # keeps the boxes on their values
        did.append('scanned sideways: the whole page is turned a quarter turn to the left')
    q = int(fr.integers(52, 66))
    did.append(f'saved as JPEG, quality {q}, {dpi} dots an inch')
    return pic, Hm, q, did, mode, dpi


def phone(pid, a, boxes, r, did):
    """A page photographed on a table."""
    H0, W = a.shape[:2]
    did.append('phone photo of the page on a table')
    if pid in BLUR_BANDS:
        src = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        bx = [next(x for x in boxes if x['f'] == f)['box'] for f in BLUR_BANDS[pid]]
        y0, y1 = min(b[1] for b in bx) * SRC, max(b[3] for b in bx) * SRC
        ys = np.arange(H0)
        # The whole page is smeared. It is worst at the lines with the numbers and grows slowly towards them from both sides.
        mid = (y0 + y1) / 2
        near = np.exp(-((ys - mid) / np.where(ys < mid, 230, 88)) ** 2)
        steps = [(9, 1.2), (20, 2.2), (34, 3.4), (50, 4.8)]
        lay = []
        for n, g in steps:
            im = Image.fromarray(np.clip(smear(src, n, 8), 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(g))
            lay.append(np.asarray(im, np.float32))
        pos = near * (len(steps) - 1)
        a = sum(L * np.clip(1 - np.abs(pos - i), 0, 1).astype(np.float32)[:, None, None] for i, L in enumerate(lay))
        a[-70:] = np.asarray(src, np.float32)[-70:]  # the made-up-page line stays sharp
        did.append('blurred as if the phone moved while the picture was taken: the whole picture is smeared, by 9 dots at the edges, growing slowly to 50 dots plus a soft blur at the lines with the IFSC and the account number. The made-up-page line at the bottom was kept sharp')
    ow, oh = 1500, 2060
    j = lambda s: r.uniform(-s, s)
    mx, my = 62, 58
    dst = [(mx + 26 + j(16), my + j(14)), (ow - mx - 26 + j(16), my + 6 + j(14)), (ow - mx + 14 + j(12), oh - my + j(10)), (mx - 14 + j(12), oh - my + j(10))]
    Hm = homography([(0, 0), (W, 0), (W, H0), (0, H0)], dst)
    paper = np.array([250, 246, 234], np.float32) / 255
    a = a * paper
    sheet = warp(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), Hm, (ow, oh), (0, 0, 0))
    mask = warp(Image.new('L', (W, H0), 255), Hm, (ow, oh), 0)
    # table: streaky brown board
    base = np.array([[118, 86, 60], [92, 94, 98], [134, 104, 74]][int(r.integers(0, 3))], np.float32)
    grain = np.asarray(Image.fromarray(r.uniform(0, 255, (220, 7)).astype(np.uint8)).resize((ow, oh), Image.BICUBIC), np.float32) / 255 - .5
    fine = np.asarray(Image.fromarray(r.uniform(0, 255, (oh // 3, 24)).astype(np.uint8)).resize((ow, oh), Image.BILINEAR), np.float32) / 255 - .5
    table = base[None, None] * (1 + .30 * grain + .16 * fine)[..., None]
    sh = np.asarray(mask.filter(ImageFilter.GaussianBlur(16)), np.float32) / 255
    table = table * (1 - .55 * np.roll(sh, (12, 10), (0, 1)))[..., None]
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(.8)), np.float32)[..., None] / 255
    p = np.asarray(sheet, np.float32) * m + table * (1 - m)
    if pid in BLUR_BANDS:  # the table and the edge of the paper shake too, down to just above the made-up-page line
        shaken = smear(Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)), 9, 8)
        k = np.clip((oh * .925 - np.arange(oh)) / 60, 0, 1).astype(np.float32)[:, None, None]
        p = shaken * k + p * (1 - k)
    yy, xx = np.mgrid[0:oh, 0:ow].astype(np.float32)
    # lamp on one side, the shadow of a hand and phone on the other
    lx = r.choice([.15, .85]) * ow
    lamp = 1.04 - .26 * np.hypot((xx - lx) / ow, (yy - .25 * oh) / oh)
    sx, sy = ow - lx, oh * .92
    hand = 1 - .20 * np.clip(1 - np.hypot((xx - sx) / (ow * .62), (yy - sy) / (oh * .42)), 0, 1) ** .7
    p = p * (lamp * hand)[..., None] * np.array([1.0, .972, .915], np.float32)
    did += ['slight slant, as the phone was not held square', 'warm lamp light on one side, up to 25% darker on the other', 'soft shadow of a hand near one lower corner']
    p = p + r.normal(0, 3.4, (oh, ow, 1)) + r.normal(0, 1.4, (oh, ow, 3))
    did += ['camera noise', 'saved as JPEG, quality 64, 1500 x 2060 dots']
    return Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)), Hm, 64


def write_pdf(path, pages):
    """A bare PDF: one JPEG a page, A4 wide, no title and no other note about the file."""
    objs, kids = [], []
    add = lambda b: (objs.append(b), len(objs))[1]
    root, tree = add(b''), add(b'')
    for jpg, (w, h), grey in pages:
        pw, ph = 595.28, 595.28 * h / w
        img = add(b'<</Type/XObject/Subtype/Image/Width %d/Height %d/ColorSpace/%s/BitsPerComponent 8/Filter/DCTDecode/Length %d>>\nstream\n' % (w, h, b'DeviceGray' if grey else b'DeviceRGB', len(jpg)) + jpg + b'\nendstream')
        s = b'q %.2f 0 0 %.2f 0 0 cm /I Do Q' % (pw, ph)
        con = add(b'<</Length %d>>\nstream\n' % len(s) + s + b'\nendstream')
        kids.append(add(b'<</Type/Page/Parent %d 0 R/MediaBox[0 0 %.2f %.2f]/Resources<</XObject<</I %d 0 R>>>>/Contents %d 0 R>>' % (tree, pw, ph, img, con)))
    objs[root - 1] = b'<</Type/Catalog/Pages %d 0 R>>' % tree
    objs[tree - 1] = b'<</Type/Pages/Count %d/Kids[%s]>>' % (len(kids), b' '.join(b'%d 0 R' % k for k in kids))
    out, off = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'), []
    for i, o in enumerate(objs, 1):
        off.append(len(out))
        out += b'%d 0 obj\n' % i + o + b'\nendobj\n'
    x = len(out)
    out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objs) + 1) + b''.join(b'%010d 00000 n \n' % o for o in off)
    out += b'trailer\n<</Size %d/Root %d 0 R>>\nstartxref\n%d\n%%%%EOF\n' % (len(objs) + 1, root, x)
    path.write_bytes(out)
    return hashlib.sha256(out).hexdigest(), len(out)


def main():
    data = json.loads((CASES / 'cases.json').read_text('utf-8'))
    drawn = json.loads((RAW / 'pages.json').read_text('utf-8'))
    tf = CASES / 'truth.json'
    old = json.loads(tf.read_text('utf-8'))['files'] if tf.exists() else {}
    (RAW.parent / 'scan').mkdir(exist_ok=True)
    for c in data['cases'] + data['trials']:
        cid = c['id']
        if ONLY and cid not in ONLY:
            continue
        folder = CASES / ('trial' if cid.startswith('T') else 'files')
        folder.mkdir(exist_ok=True)
        jpgs, pages = [], []
        for pg in c['pages']:
            pid = f"{cid}p{pg['page']}"
            d = drawn[pid]
            pic, Hm, q, did, mode, dpi = age(pid, pg['truth']['kind'], d['fields'])
            b = io.BytesIO()
            pic.save(b, 'JPEG', quality=q, optimize=True)
            (RAW.parent / 'scan' / f'{pid}.jpg').write_bytes(b.getvalue())
            jpgs.append((b.getvalue(), pic.size, pic.mode == 'L'))
            printed = [dict(field=f['f'], value=f['t'], font=f['font'], box=[round(v) for v in move(Hm, f['box'])]) for f in d['fields']]
            pages.append(dict(page=pg['page'], paper=pg['paper'], truth=pg['truth'], printed=printed, look=mode, size=list(pic.size), done_to_page=did,
                              changed_from_print_note=d['notes']))
        name = c.get('file') or f'{cid.lower()}.pdf'
        sha, n = write_pdf(folder / name, jpgs)
        old[cid] = dict(file=f'{folder.name}/{name}', sha256=sha, bytes=n, pages=pages)
        print(cid, len(jpgs), 'pages', round(n / 1e6, 2), 'MB', flush=True)
    order = [c['id'] for c in data['cases'] + data['trials']]
    about = ('What is really on every page. "truth" is copied from cases.json. "printed" lists every value drawn on the page and its box in the page picture, in dots '
             '(left, top, right, bottom). Fields that start with x_ are extra office detail and are not in cases.json. "done_to_page" is exactly what was done to make it look scanned. '
             '"changed_from_print_note" says where the page differs from the "print" note in cases.json, and why. All people, places, offices, banks and numbers are made up.')
    tf.write_text(json.dumps(dict(about=about, files={k: old[k] for k in order if k in old}), ensure_ascii=False, indent=1), 'utf-8')


main()
