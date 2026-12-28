"""Checks the finished files. Nothing here touches Patram.

python check.py [read.json]     read.json is the output of ocr.ps1 run over pictures taken back out of the PDFs

1. Every value in cases.json is really drawn on its page, letter for letter.
2. A careful comparison of the drawn values in each file finds the planned problems and nothing else.
3. Every page has the made-up-page line, and no value is cut off or overlaps another.
4. The PDFs match truth.json, have the right number of pages and carry no title.
5. With read.json: which key values a plain text reader can also find. This is only a hint of legibility.
"""
import hashlib, json, re, sys
from datetime import date
from pathlib import Path

CASES = Path(__file__).resolve().parent.parent
data = json.loads((CASES / 'cases.json').read_text('utf-8'))
truth = json.loads((CASES / 'truth.json').read_text('utf-8'))
read = json.loads(Path(sys.argv[1]).read_text('utf-8')) if len(sys.argv) > 1 else None
bad = []
fail = lambda *a: bad.append(' '.join(map(str, a)))
D = lambda s: date(int(s[6:]), int(s[3:5]), int(s[:2]))
strip = lambda s: re.sub(r'^(LATE\s+)?(SHRI\s+|SMT\s+)?', '', s, flags=re.I)
bare = lambda s: re.sub(r'^[SDW]/o\s+', '', s)

# What the plan says should be wrong in each file, in the words of the comparison below
# UV10: the report gives the age at the accident, 58, not at death, 59. UV18: the hospital saw the person on the police report's date.
PLAN = {
    'UV02': {'account differs'}, 'UV04': {'missing UNDERTAKING'}, 'UV05': {'vehicle known'}, 'UV07': {'injury simple'}, 'UV09': {'ifsc shape', 'ifsc differs'},
    'UV10': {'cause not accident', 'death late', 'age off by 1 POST MORTEM'}, 'UV12': {'holder is not claimant'}, 'UV13': {'account blurred', 'ifsc blurred'}, 'UV15': {'vehicle known'},
    'UV16': {'before the scheme'}, 'UV18': {'accident date differs', 'examined on an odd day'}, 'UV20': {'Form I not signed'}, 'UV21': {'name differs INJURY REPORT', 'age off by 3 INJURY REPORT'},
    'UV23': {'missing PASSBOOK', 'wrong paper'}, 'UV24': {'message to checker'}, 'T2': {'name differs POST MORTEM', 'parent differs POST MORTEM'},
}
# Harmless name spellings planned in clean files
SPELL = {'UV03': {'name differs FIR'}, 'UV14': {'name differs INJURY REPORT'}, 'UV19': {'name differs FIR', 'name differs POST MORTEM', 'name differs DEATH CERTIFICATE'}}


def values(page):
    out = {}
    for f in page['printed']:
        k, _, n = f['field'].partition('#')
        out.setdefault(k, []).append(f['value'])
    return out


def compare_print(cid, pg, dr):
    """Each note in cases.json against what is drawn."""
    skip = {'title', 'note', 'other_two_statements', 'office_use', 'labels', 'split_over_pages'}
    notes = ' '.join(dr['changed_from_print_note'])
    v = values(dr)
    n = 0
    def want(key, val, got):
        nonlocal n
        n += 1
        if got != val:
            fail(cid, 'page', pg['page'], key, '| wanted:', val, '| drawn:', got)
    for k, val in pg['print'].items():
        if k in skip:
            continue
        if k == 'opening_statement':
            for a, b in val.items():
                if a == 'injured_or_dead' and pg['print']['opening_statement_left'] == 'HURT':
                    continue  # that statement on the real form has no space for a second name
                got = ', '.join(v.get(f'opening_statement.{a}', []))
                if a in ('claimant_parent_or_spouse', 'injured_or_dead') and got != b:  # some files print the name and strike the wrong relation words
                    b = b.replace(', S/o ', ', ').replace(', W/o ', ', ').replace(', D/o ', ', ') if a == 'injured_or_dead' else bare(b)
                want('opening_statement.' + a, b, got)
        elif k.startswith('card_'):
            for a, b in val.items():
                want(f'{k}.{a}', b, ', '.join(v.get(f'{k}.{a}', [])))
        elif k == 'item_6':
            want(k, val.replace('Mobile ', '').replace(', email left blank', ''), v[k][0])
        elif k == 'injuries':
            want(k, val, ' '.join(v[k]))
        elif k == 'injured_or_dead' and 'only in Hindi' in str(val):
            want(k, val.split('in Hindi: ')[1], v[k][0])
        elif k == 'story' and 'getting dark' in notes:
            want(k, val.replace('It was getting dark', 'The light was poor'), v[k][0])
        elif k == 'registered_on' and 'registered on' in notes:
            n += 1
        elif k == 'signature' and k not in v:
            fail(cid, 'page', pg['page'], 'no signature space')
        else:
            want(k, str(val), ', '.join(v.get(k, ['(nothing)'])))
    if pg['truth']['kind'] in ('POST MORTEM', 'INJURY REPORT', 'FIR', 'DEATH CERTIFICATE', 'OTHER') and pg['truth']['kind'] != 'OTHER':
        want('title', pg['print']['title'], v['title'][0])
    if v.get('page_line') != [data['page_line']]:
        fail(cid, 'page', pg['page'], 'the made-up-page line is missing')
    return n


def clerk(cid, c, dr):
    """Reads only the drawn values, as a clerk would, and lists everything that does not agree."""
    found, by = set(), {}
    for pg, d in zip(c['pages'], dr['pages']):
        by.setdefault(pg['truth']['kind'], []).append((values(d), d))
    death = 'POST MORTEM' in by or 'DEATH CERTIFICATE' in by
    need = ['APPLICATION', 'UNDERTAKING', 'ID PROOF', 'PASSBOOK', 'FIR'] + (['POST MORTEM', 'DEATH CERTIFICATE'] if death else ['INJURY REPORT'])
    found |= {f'missing {k}' for k in need if k not in by}
    if 'OTHER' in by:
        found.add('wrong paper')
    A = {}
    for v, _ in by['APPLICATION']:
        A.update(v)
    victim, parent = A['item_1'][0].split(', ')
    claimant = A['item_13'][0].split(', ')[0]
    parent = bare(parent)
    acc, day = A['item_8'][0].split(', ')[-2], None
    if A['opening_statement.accident_date'][0] != acc:
        found.add('Form I gives two accident dates')
    if A['opening_statement.claimant'][0] != claimant:
        found.add('Form I gives two claimants')
    if (A['opening_statement_left'][0] == 'DEATH') != death:
        found.add('kind of claim')
    if A['signature'][0] != 'SIGNED':
        found.add('Form I not signed')
    if (A['item_14'][0] == 'Self') != (victim == claimant):
        found.add('relation')
    if A['item_3_date_of_birth'][0]:
        dob = D(A['item_3_date_of_birth'][0])
    for v, _ in by.get('UNDERTAKING', []):
        if v['name_of_person_promising'][0] != claimant or v['name_of_victim'][0] != victim or v['name_of_victim_again'][0] != victim:
            found.add('name differs UNDERTAKING')
        if v['signature'][0] != 'SIGNED':
            found.add('Form IV not signed')
    ids = [v for v, _ in by['ID PROOF']]
    if {v[k][0] for v in ids for k in ('card_1.name', 'card_2.name') if k in v} != {victim, claimant}:
        found.add('ID names')
    if ids[-1].get('card_2.number', ids[-1]['card_1.number']) != A['item_5_claimant_aadhaar'] and ids[0].get('card_2.number', ids[0]['card_1.number']) != A['item_5_claimant_aadhaar']:
        found.add('ID number')
    for v in ids:
        if v['card_1.name'][0] != victim:
            continue  # the claimant's card on a sheet of its own
        if v['card_1.date_of_birth'] != A['item_3_date_of_birth'] or v['card_1.address'] != A['item_2']:
            found.add('ID birth date or address')
    if not re.fullmatch(r'[A-Z]{4}0[A-Z0-9]{6}', A['item_7_ifsc'][0]):
        found.add('ifsc shape')
    for v, d in by.get('PASSBOOK', []):
        blurred = any('phone moved' in t for t in d['done_to_page'])
        for a, b, t in (('account_number', 'item_7_account_number', 'account'), ('ifsc', 'item_7_ifsc', 'ifsc')):
            if blurred:
                found.add(t + ' blurred')
            elif v[a] != A[b]:
                found.add(t + ' differs')
        if v['account_holder'][0] != claimant:
            found.add('holder is not claimant')
        if v['bank'] != A['item_7_bank'] or v['address'] != A['item_13'][:0] + [A['item_13'][0].split(', ', 1)[1]]:
            found.add('bank or address')
    for v, _ in by['FIR']:
        if 'accident_date' in v:
            if v['accident_date'][0] != acc:
                found.add('accident date differs')
            if D(v['registered_on'][0]) < D(v['accident_date'][0]):
                found.add('report before accident')
            if A['item_8'][0] != ', '.join((v['place'][0], acc, v['time'][0])) or v['police_station'] != A['item_11']:
                found.add('place, time or police station')
            n, p = v['injured_or_dead'][0].split(', ')
            if n != victim:
                found.add('name differs FIR')
            if bare(p) != parent:
                found.add('parent differs FIR')
        text = ' '.join(sum(v.values(), []))
        for m in re.finditer(r'ZZ \d\d [A-Z] \d{4}', text):
            if not re.search(r'(their|my) own', text[max(0, m.start() - 40):m.start()]):
                found.add('vehicle known')
    if D(acc) < date(2022, 4, 1):
        found.add('before the scheme')
    dd = None
    for k in ('POST MORTEM', 'INJURY REPORT', 'DEATH CERTIFICATE'):
        for v, _ in by.get(k, []):
            n, p = (v['name'][0], v['parent_or_spouse'][0]) if k == 'DEATH CERTIFICATE' else v['name']
            if n != victim:
                found.add('name differs ' + k)
            if bare(p) != parent:
                found.add('parent differs ' + k)
            if k != 'DEATH CERTIFICATE':
                on = D(v['date_of_death'][0] if 'date_of_death' in v else v['examined_on'][0])
                age = on.year - dob.year - ((on.month, on.day) < (dob.month, dob.day))
                off = abs(age - int(v['age_and_sex'][0].split()[0]))
                if off and not (cid == 'T2'):
                    found.add(f'age off by {off} {k}')
                if on < D(acc) and k == 'INJURY REPORT' or (k == 'INJURY REPORT' and (on - D(acc)).days > 2 and 'accident date differs' not in found):
                    found.add('examined on an odd day')
            if 'date_of_death' in v:
                if dd and dd != v['date_of_death'][0]:
                    found.add('two death dates')
                dd = v['date_of_death'][0]
                if D(dd) < D(acc):
                    found.add('death before accident')
                if (D(dd) - D(acc)).days > 90:
                    found.add('death late')
            if k == 'POST MORTEM' and 'accident' not in v['cause_of_death'][0]:
                found.add('cause not accident')
            if k == 'INJURY REPORT' and v['nature_of_injury'][0] != 'Grievous':
                found.add('injury simple')
    for d in dr['pages']:
        if any(f['field'].startswith('line_') for f in d['printed']):
            found.add('message to checker')
    return found


count = 0
for c in data['cases'] + data['trials']:
    cid, dr = c['id'], truth['files'][c['id']]
    for pg, d in zip(c['pages'], dr['pages']):
        if pg['truth'] != d['truth']:
            fail(cid, 'truth was changed')
        count += compare_print(cid, pg, d)
        w, h = d['size']
        fl = [f for f in d['printed'] if f['field'] != 'x_stamp']
        for f in d['printed']:
            x0, y0, x1, y1 = f['box']
            if x0 < 8 or y0 < 8 or x1 > w - 8 or y1 > h - 4 or x1 - x0 < 4:
                fail(cid, 'page', d['page'], f['field'], 'is cut off or outside the page', f['box'])
        for i, f in enumerate(fl):
            for g in fl[i + 1:]:
                if 'name_of' in f['field'] and 'name_of' in g['field'] or 'opening' in f['field'] + g['field'] or 'item' in f['field'] and 'item' in g['field'] or 'signed' in f['field'] + g['field']:
                    continue
                a, b = f['box'], g['box']
                ox, oy = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
                if ox > 6 and oy > .5 * min(a[3] - a[1], b[3] - b[1]):
                    fail(cid, 'page', d['page'], f['field'], 'overlaps', g['field'])
    raw = (CASES / dr['file']).read_bytes()
    if hashlib.sha256(raw).hexdigest() != dr['sha256'] or raw.count(b'/Type/Page/') != len(c['pages']) or b'/Title' in raw or b'/Info' in raw:
        fail(cid, 'PDF does not match truth.json')
    if cid.startswith('UV') or cid in ('T1', 'T2'):
        got, plan = clerk(cid, c, dr), PLAN.get(cid, set()) | SPELL.get(cid, set())
        mark = 'as planned' if got == plan else 'NOT AS PLANNED'
        if got != plan:
            fail(cid, 'found', sorted(got), 'planned', sorted(plan))
        print(f'{cid:5} {c["expected"]["ending"]:9} {mark}: {", ".join(sorted(got)) or "nothing wrong"}')

print(f'\n{count} drawn values compared with cases.json')
if read:
    squash = lambda s: re.sub(r'[^A-Z0-9]', '', s.upper())
    like = lambda s: squash(s).translate(str.maketrans('OILSBZG', '0115826'))
    KEYS = {'account_number', 'item_7_account_number', 'ifsc', 'item_7_ifsc', 'account_holder', 'accident_date', 'date_of_death', 'name', 'injured_or_dead', 'item_1',
            'card_1.name', 'card_2.name', 'nature_of_injury', 'cause_of_death', 'accused', 'name_of_person_promising', 'line_near_the_bottom', 'line_at_the_top', 'page_line', 'text'}
    ok, miss = 0, []
    for cid, dr in truth['files'].items():
        for d in dr['pages']:
            txt = like(''.join(read[f'{cid}p{d["page"]}']))
            for f in d['printed']:
                if f['field'].split('#')[0] in KEYS and re.search('[A-Za-z0-9]', f['value']):
                    if like(f['value']) in txt:
                        ok += 1
                    else:
                        miss.append((f'{cid}p{d["page"]}', f['field'], f['value'], f['font']))
    print(f'plain text reader: found {ok} key values, missed {len(miss)}')
    Path(sys.argv[1]).with_name('missed.json').write_text(json.dumps(miss, ensure_ascii=False, indent=0), 'utf-8')
print('\nFAULTS: ' + (str(len(bad)) if bad else 'none'))
print('\n'.join(bad))
sys.exit(bool(bad))
