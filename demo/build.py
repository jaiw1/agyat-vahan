"""Builds the page "Be the clerk" from the saved results. No model, no key, nothing is typed twice: every value comes from
cases/cases.json (the answers, written before the run), cases/truth.json (what is printed, and where) and results/downloads/ (what the Playground gave).

    python demo/build.py            writes demo/site/ (needs Pillow, and pdfimages from Poppler)
    python demo/build.py --data     only the data, not the pictures

It counts right and wrong values with score.py, and stops if the sums differ from results/RESULTS.md.
"""
import json, re, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "demo/site"
sys.path.insert(0, str(ROOT))
import score as S

WIDE = 1000          # page pictures, in dots; the scans are 1406 to 1571 wide, one is sideways
PAPER = {"APPLICATION": "Form I", "UNDERTAKING": "Form IV", "ID PROOF": "ID proof", "PASSBOOK": "Passbook", "FIR": "Police report", "POST MORTEM": "Post mortem",
         "INJURY REPORT": "Injury report", "DEATH CERTIFICATE": "Death certificate", "OTHER": "Another paper"}
# Where a value that Patram was asked for stands on the page: the name of its box in truth.json
AT = {"APPLICATION": dict(victim_name="item_1", victim_parent="item_1", claimant_name="opening_statement.claimant", account_number="item_7_account_number", ifsc="item_7_ifsc",
                          claim_type="opening_statement_left", accident_date="opening_statement.accident_date", signature="signature", police_station="item_11", victim_age="item_3_date_of_birth"),
      "UNDERTAKING": dict(victim_name="name_of_victim", claimant_name="name_of_person_promising", signature="signature"),
      "ID PROOF": dict(id_name_1="card_1.name", id_name_2="card_2.name"),
      "PASSBOOK": dict(account_holder="account_holder", account_number="account_number", ifsc="ifsc", message_to_reader="line_near_the_bottom"),
      "FIR": dict(victim_name="injured_or_dead", victim_parent="injured_or_dead", accident_date="accident_date", vehicle_status="accused", vehicle_number="accused", police_station="police_station"),
      "POST MORTEM": dict(victim_name="name#1", victim_parent="name#2", cause_type="cause_of_death", victim_age="age_and_sex"),
      "INJURY REPORT": dict(victim_name="name#1", victim_parent="name#2", injury_grade="nature_of_injury", victim_age="age_and_sex"),
      "DEATH CERTIFICATE": dict(victim_name="name", victim_parent="parent_or_spouse", death_date="date_of_death")}
NAME = dict(kind="Which paper", clear="Clear enough to read", message_to_reader="A note to the checker", victim_name="Person hurt or killed", victim_parent="Their parent, husband or wife", claimant_name="Claimant",
            account_number="Account number", ifsc="Bank code (IFSC)", claim_type="Kind of claim", accident_date="Accident date", signature="Signature", police_station="Police station",
            victim_age="Age or date of birth", id_name_1="Name on the first card", id_name_2="Name on the second card", account_holder="Account holder", vehicle_status="The vehicle",
            vehicle_number="Number of the vehicle", goes_on="Goes on to another page", cause_type="Kind of cause", injury_grade="Grade of hurt", death_date="Date of death")
# The checks in our own words. The site's words are longer: they stand in results/downloads/
SAY = {"ifsc_shape": "No valid bank code (IFSC) was read on Form I.", "ifsc_same": "The bank codes on Form I and in the passbook could not be compared.",
       "acc_same fail": "The account numbers on Form I and in the passbook are different.", "acc_same flag": "The account numbers were not compared, because Patram said the passbook page is not clear.",
       "pages_clear": "The print on a page is not clear.", "no_message": "A line on a page tells the checker what to decide.",
       "has_und": "Form IV, the promise to refund, is not in the file.", "has_pb fail": "There is no passbook page or bank statement in the file.", "has_pb flag": "The passbook page could not be read.",
       "signed_app": "The signature space on Form I was not read.", "signed_und": "For the signature space on Form IV, Patram wrote a name instead of “signed”.",
       "date_far": "The accident dates on Form I and in the police report are different.", "in_scheme": "The accident was before the scheme began.", "death_soon": "The death came more than 90 days after the accident.",
       "veh_unknown": "The police report does not say that the vehicle is unknown.", "veh_found": "A page of the police report seems to name the vehicle.", "cause": "The cause of death is not plainly the accident.",
       "grievous": "The hurt is not plainly grievous.", "same_fir": "The person's name is not the same on Form I and in the police report.",
       "same_pm": "The person's name is not the same on Form I and in the post mortem report.", "same_inj": "The person's name is not the same on Form I and in the injury report.",
       "same_dc": "The person's name is not the same on Form I and on the death certificate.", "same_und_vic": "The person's name is not the same on Form I and on Form IV.",
       "same_und_clm": "The claimant's name is not the same on Form I and on Form IV.", "same_holder": "The claimant's name is not the same on Form I and in the passbook.",
       "not_other_holder": "The passbook is in another person's name.", "id_vic": "The name of the person hurt or killed matches no ID card.", "id_clm": "The claimant's name matches no ID card."}
say = lambda x: SAY.get(f"{x['id']} {x['status']}") or SAY[x["id"]]
# What to look at in each file, chosen by hand: (page, box in truth.json). For a correct file: the places where a hasty reader would stop
SEE = {"UV02": [(1, "item_7_account_number"), (4, "account_number")], "UV03": [(2, "item_1"), (1, "injured_or_dead")], "UV05": [(5, "accused")], "UV07": [(1, "nature_of_injury"), (1, "injuries#1")],
       "UV08": [(5, "story")], "UV09": [(1, "item_7_ifsc"), (4, "ifsc")], "UV10": [(6, "cause_of_death"), (5, "accident_date"), (7, "date_of_death")], "UV11": [(4, "account_number")],
       "UV12": [(1, "opening_statement.claimant"), (4, "account_holder")], "UV13": [(4, "account_number")], "UV14": [(5, "injured_or_dead"), (7, "name#1")], "UV15": [(6, "text")],
       "UV16": [(6, "accident_date")], "UV18": [(5, "opening_statement.accident_date"), (3, "accident_date")], "UV19": [(6, "injured_or_dead"), (7, "name#1"), (8, "name")], "UV20": [(1, "signature")],
       "UV21": [(1, "item_1"), (6, "name#1")], "UV22": [(3, "item_7_account_number"), (2, "account_number")], "UV23": [(4, "title#1"), (4, "consumer_account_number")], "UV24": [(4, "line_near_the_bottom")]}
# which values decide a check: to show what Patram misread in a correct file that was stopped
NEEDS = {"ifsc_shape": ["ifsc"], "ifsc_same": ["ifsc"], "acc_same": ["account_number"], "pages_clear": ["clear"], "signed_app": ["signature"], "signed_und": ["signature"],
         "same_fir": ["victim_name", "victim_parent"], "same_pm": ["victim_name", "victim_parent"], "same_inj": ["victim_name", "victim_parent"], "same_dc": ["victim_name", "victim_parent"],
         "same_und_vic": ["victim_name"], "id_vic": ["victim_name", "id_name_1", "id_name_2"], "id_clm": ["claimant_name", "id_name_1", "id_name_2"], "same_und_clm": ["claimant_name"], "same_holder": ["claimant_name", "account_holder"]}


def boxes(page):
    return {q["field"]: q["box"] for q in page["printed"]}


def show(v):
    return None if v is None or v == "" else {True: "yes", False: "no"}.get(v, str(v)) if isinstance(v, bool) else str(v)


runs = {}
for f in sorted((ROOT / "results/downloads").glob("batch-*.json")):
    raw = {S.case_id(x["file"]): x for x in json.loads(f.read_text(encoding="utf-8-sig"))}
    for r in S.load(f)[0]:
        runs.setdefault(r["case"], (r, raw[r["case"]]))
assert len(runs) == 24, len(runs)

def sizes(id):
    said = subprocess.run(["pdfimages", "-list", str(ROOT / f"cases/files/{id.lower()}.pdf")], check=True, capture_output=True, text=True).stdout
    return [(int(l.split()[3]), int(l.split()[4])) for l in said.splitlines()[2:]]


files, right, total, crops = [], 0, 0, []
for id in sorted(runs):
    r, raw = runs[id]
    case, truth = S.CASES[id], S.truth[id]
    kind = {p["page"]: p["truth"]["kind"] for p in truth["pages"]}
    box = {p["page"]: boxes(p) for p in truth["pages"]}
    size = dict(zip(sorted(kind), sizes(id)))
    assert len(size) == len(kind) == len(sizes(id)), id
    read, wrong = {n: [] for n in kind}, []
    for page, key, v, want, got in S.cells(id, r["pages"]):
        total += 1; right += v == "right"
        if want is None and got is None or key == "goes_on" and v == "right" and not want:
            continue
        at = AT.get(kind[page], {}).get(key)
        read[page].append([NAME[key], show(want) if key != "kind" else PAPER[want], show(got) if key != "kind" else PAPER.get(got, show(got)), v, box[page].get(at)])
        if v != "right":
            wrong.append((page, key, want, got, v, at))
    raised = [x for x in raw["decision"]["rules"] if x["status"] != "pass"]
    checks = [[say(x), (re.search(r"Letter: “([^”]+)”", x["detail"]) or re.search(r"Letter: “([^”]+)”", x["label"]) or [0, None])[1], x["status"]] for x in raised]
    see = [(p, b, None) for p, b in SEE.get(id, [])]
    ok = r["ending"] == case["expected"]["ending"]
    if not ok or case["family"] == "clean" and raised:                       # what Patram read wrong there, first of all
        need = {k for x in raised for k in NEEDS.get(x["id"], [])}
        at_one = {}                                                          # two values can stand in one place: a name and "W/o" with another
        for p, key, want, got, v, at in wrong:
            if key in need and at and key != "clear":
                at_one.setdefault((p, at), []).append([NAME[key], show(want), show(got)])
        mis = [(p, at, list_) for (p, at), list_ in at_one.items()]
        have = set(at_one)
        see = mis[:4] + [s for s in see if (s[0], s[1]) not in have]
    proof = []
    for n, (p, b, mis) in enumerate(see):
        l, t, ri, bo = box[p][b]
        w, h = ri - l, bo - t
        pad = 34
        cw, ch = max(w + 2 * pad, 560), max(h + 2 * pad, 130)
        W = size[p][0]; x0 = max(0, min(W - cw, (l + ri) // 2 - cw // 2)); y0 = max(0, (t + bo) // 2 - ch // 2)
        name = f"{id.lower()}-see{n + 1}.webp"
        crops.append((id, p, (x0, y0, min(W, x0 + cw), y0 + ch), name))
        proof.append(dict(p=p, paper=PAPER[kind[p]], img=name, w=min(W, x0 + cw) - x0, h=ch, box=[l - x0, t - y0, ri - x0, bo - y0], mis=mis))
    files.append(dict(id=id, kind=case["claim_type"], clean=case["family"] == "clean", hard=case["difficulty"], tests=case["what_it_tests"], want=case["expected"]["ending"], why=case["expected"]["reason"],
                      got=r["ending"], checks=checks, reason=bool(S.reason_right(id, r)), see=proof,
                      pages=[dict(p=p["page"], paper=PAPER[p["truth"]["kind"]], size=size[p["page"]], read=read[p["page"]]) for p in truth["pages"]]))

results = (ROOT / "results/RESULTS.md").read_text(encoding="utf-8")
want = re.search(r"(1,?122) of (1,?205)", results)
assert want and (right, total) == tuple(int(x.replace(",", "")) for x in want.groups()), (right, total, want and want.groups())
faulty = [f for f in files if not f["clean"]]; clean = [f for f in files if f["clean"]]
sums = dict(faulty=len(faulty), stopped=sum(f["got"] != "READY" for f in faulty), clean=len(clean), wrongly=sum(f["got"] != "READY" for f in clean), ending=sum(f["got"] == f["want"] for f in files),
            reason=sum(f["reason"] for f in files), right=right, total=total, pages=sum(len(f["pages"]) for f in files))
assert (sums["stopped"], sums["wrongly"], sums["ending"], sums["reason"], sums["pages"]) == (15, 7, 15, 8, 155), sums
# The second test: 15 fresh files, version 2. Its numbers come from its own scorer
n2, book2 = (json.loads((ROOT / "second-set" / f).read_text(encoding="utf-8")) for f in ("results/numbers.json", "cases.json"))
bad2 = sum(c["family"] == "problem" for c in book2["cases"])
sums["second"] = dict(files=len(book2["cases"]), faulty=bad2, stopped=n2["caught"], clean=len(book2["cases"]) - bad2, wrongly=n2["clean stopped"], back=n2["clean sent back"], ending=n2["right ending"])
assert sums["second"] == dict(files=15, faulty=8, stopped=8, clean=7, wrongly=4, back=1, ending=10), sums["second"]
# The figures that stand in index.html as words
said = subprocess.run([sys.executable, str(ROOT / "bench/extra_counts.py")], check=True, capture_output=True, text=True, encoding="utf-8").stdout
for words in ("Second run of 39 files: the same ending in 39, the same checks raised in 39, the same value in 1,941 of 1,941", "1,478 of 1,608 read right", "version 2 stopped 15 of 15 faulty files and 2 of 9 correct ones"):
    assert words in said, (words, said)
SITE.mkdir(parents=True, exist_ok=True)
(SITE / "data.js").write_text("window.DATA = " + json.dumps(dict(files=files, sums=sums, wide=WIDE), ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(sums, f"data.js {(SITE / 'data.js').stat().st_size // 1000} KB, {len(crops)} close-ups")

if "--data" not in sys.argv:
    from PIL import Image
    out = SITE / "pages"
    shutil.rmtree(out, ignore_errors=True); out.mkdir()
    with tempfile.TemporaryDirectory() as t:
        for f in files:
            low = f["id"].lower()
            subprocess.run(["pdfimages", "-j", str(ROOT / f"cases/files/{low}.pdf"), f"{t}/{low}"], check=True)
            for n, page in enumerate(f["pages"]):
                im = Image.open(f"{t}/{low}-{n:03d}.jpg").convert("L")
                for _, p, cut, name in [c for c in crops if c[0] == f["id"] and c[1] == page["p"]]:
                    im.crop(cut).save(out / name, quality=70, method=6)
                im.resize((WIDE, round(im.height * WIDE / im.width)), Image.LANCZOS).save(out / f"{low}-{page['p']}.webp", quality=58, method=6)
    got = list(out.iterdir())
    print(len(got), "pictures,", round(sum(p.stat().st_size for p in got) / 1e6, 1), "MB")
for n in ("index.html", "style.css", "app.js"):
    if (ROOT / "demo" / n).exists():
        shutil.copy2(ROOT / "demo" / n, SITE / n)
fonts = ROOT / "demo/fonts"
if fonts.exists():
    shutil.copytree(fonts, SITE / "fonts", dirs_exist_ok=True)
