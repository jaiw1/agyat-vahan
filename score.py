"""Scores the results files downloaded from the Patram Playground against the frozen answers.

    python score.py                     reads everything in results/downloads
    python score.py <file or folder>    reads these instead

Put every download in one folder; the script sorts them out by itself. It knows the main workflow from the baseline,
the 24 cases from the 6 trials, and these shapes: batch JSON, batch CSV or Excel, and a single run as JSON, CSV or Excel.
Use the JSON. Only the JSON lists which checks were raised, and only the batch JSON holds the baseline's answers.

Answers: cases/cases.json (endings and reasons, frozen before any run) and cases/truth.json (what is on every page).
When all 24 cases are in, it writes results/RESULTS.md, results/results.csv and results/numbers.json.
If a case was run more than once, the FIRST run counts. Later runs only show whether the ending repeats.
For a trial file the latest run is shown, because trials are for fixing the workflow. If the workflow changes after the
freeze, keep the new downloads in another folder and score that folder by itself: it is a second version.
Needs Python 3.8 or later and nothing else.
"""
import csv, hashlib, io, json, re, sys, zipfile
from collections import Counter
from datetime import datetime
from pathlib import Path
from xml.etree import ElementTree

HERE = Path(__file__).resolve().parent
OUT = HERE / "results"
ENDING = {"approve": "READY", "reject": "SEND BACK", "refer": "LOOK",
          "Passes every check": "READY", "Does not pass": "SEND BACK", "Marked for human review": "LOOK"}
NONE = "NO RESULT"
book = json.loads((HERE / "cases/cases.json").read_text(encoding="utf-8"))
truth = json.loads((HERE / "cases/truth.json").read_text(encoding="utf-8"))["files"]
CASES = {c["id"]: c for c in book["cases"]}
TRIALS = {c["id"]: c for c in book["trials"]}
SHORT = book["baseline_short_list"]
FIELDS = book["scored_fields_by_paper"]
TWIN = {"account_number": "account_number_spaced", "ifsc": "ifsc_spaced", "accident_date": "accident_date_printed"}
GROUPS = [("Name of the paper", ["kind"]), ("Clear or not", ["clear"]), ("Account numbers", ["account_number"]), ("IFSC", ["ifsc"]),
          ("Names of people", ["victim_name", "victim_parent", "claimant_name", "id_name_1", "id_name_2", "account_holder"]),
          ("Dates", ["accident_date", "death_date"]),
          ("Police station, age, next page", ["police_station", "victim_age", "goes_on"]),
          ("Vehicle, cause, injury, kind of claim, signature", ["vehicle_status", "vehicle_number", "cause_type", "injury_grade", "claim_type", "signature"]),
          ("Notes to the checker", ["message_to_reader"])]


# ---------- reading the downloads ----------
def rows_of(path):
    """A CSV or Excel file as a list of rows."""
    if path.suffix.lower() == ".csv":
        csv.field_size_limit(10 ** 8)
        return list(csv.reader(io.StringIO(path.read_text(encoding="utf-8-sig"))))
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    with zipfile.ZipFile(path) as z:
        text = lambda e: "".join(t.text or "" for t in e.iter(ns + "t"))
        shared = [text(s) for s in ElementTree.fromstring(z.read("xl/sharedStrings.xml"))] if "xl/sharedStrings.xml" in z.namelist() else []
        sheet = sorted(n for n in z.namelist() if n.startswith("xl/worksheets/sheet"))[0]
        rows = []
        for r in ElementTree.fromstring(z.read(sheet)).iter(ns + "row"):
            row = []
            for n, c in enumerate(r.iter(ns + "c")):
                at = 0
                for ch in re.match(r"[A-Z]*", c.get("r") or "").group():
                    at = at * 26 + ord(ch) - 64
                row += [""] * ((at or n + 1) - 1 - len(row))
                v = c.find(ns + "v")
                kind = c.get("t")
                row.append(text(c) if kind == "inlineStr" else "" if v is None else shared[int(v.text)] if kind == "s" else v.text or "")
            rows.append(row)
        return rows


def maybe_json(s):
    try:
        return json.loads(s)
    except (TypeError, ValueError):
        return None


def case_id(name):
    m = re.search(r"(?<![a-z0-9])(uv\d\d|t[1-6])(?!\d)", str(name).lower())
    return m.group(1).upper() if m and m.group(1).upper() in {**CASES, **TRIALS} else None


def pages_in(facts):
    for f in facts.values():
        items = f.get("items") if isinstance(f, dict) else None
        if isinstance(items, list) and any(isinstance(i, dict) and ("kind" in i or "error" in i) for i in items):
            return items
    return None


def run(case, source, **k):
    return {"case": case, "source": source, "baseline": False, "status": "done", "ending": NONE, "raised": None, "pages": None,
            "answer": None, "error": None, "start": None, "seconds": None, "rank": 0, **k}


def guess(pages):
    """A single run does not say which file it read. Find the case whose truth fits what was read."""
    score = {c: sum(r == "right" for *_, r, _, _ in cells(c, pages)) for c in {**CASES, **TRIALS}} if pages else {}
    best = sorted(score, key=score.get, reverse=True)[:2]
    ok = best and score[best[0]] >= 12 and score[best[0]] >= 1.3 * score[best[1]]
    return best[0] if ok else None


def load(path):
    out, notes = [], []
    if path.suffix.lower() == ".json":
        data = maybe_json(path.read_text(encoding="utf-8-sig"))
        if isinstance(data, dict) and "blocks" in data and "ranAt" not in data:
            return [], [f"{path.name}: this is a workflow, not a results file. Skipped."]
        if isinstance(data, list):                                        # batch
            for x in data:
                log = x.get("log") or {}
                entries = log.get("entries") or []
                asked = [e for e in entries if e.get("type") == "ask"]
                base = bool(asked) or "baseline" in str(log.get("name", "")).lower()
                d = x.get("decision")
                done = x.get("status") in ("done", "needs_review")
                took = (log.get("endedAt", 0) - log.get("startedAt", 0)) / 1000 if entries else None
                fast = took is not None and took < 1 and any(e.get("type") in ("extract", "ask") for e in entries)
                out.append(run(case_id(x.get("file")), path.name, baseline=base, status=x.get("status"), error=x.get("error"),
                               ending=ENDING.get((d or {}).get("outcome", {}).get("status"), NONE) if done else NONE,
                               raised=sorted({r["id"] for r in d["rules"] if r["status"] != "pass"}) if d and not base else None,
                               pages=pages_in(x.get("facts") or {}), answer=asked[-1].get("answer") if asked else None,
                               start=log.get("startedAt"), seconds=took, bench=fast, name=x.get("file")))
        elif isinstance(data, dict) and "ranAt" in data:                  # one run
            facts = {b["id"]: b.get("facts") or {} for b in data["blocks"]}
            asked = [b for b in data["blocks"] if b["type"] == "ask"]
            pages, d = pages_in(facts), data.get("decision")
            broke = any(b.get("status") == "error" for b in data["blocks"])
            out.append(run(case_id(path.name) or guess(pages), path.name, baseline=bool(asked), status="failed" if broke else "done",
                           ending=ENDING.get((d or {}).get("outcome", {}).get("status"), NONE) if not broke else NONE,
                           raised=sorted({r["id"] for r in d["rules"] if r["status"] != "pass"}) if d and not asked else None,
                           pages=pages, answer=asked[-1].get("text") if asked else None, name=path.name,
                           start=datetime.fromisoformat(data["ranAt"].replace("Z", "+00:00")).timestamp() * 1000))
        else:
            notes.append(f"{path.name}: not a results file this script knows. Skipped.")
    else:
        rows = rows_of(path)
        head = rows[0] if rows else []
        if "file" in head and "outcome" in head:                          # batch table
            for r in rows[1:]:
                r = dict(zip(head, r + [""] * (len(head) - len(r))))
                items = [maybe_json(v) for k, v in r.items() if k.endswith(": items")]
                pages = next((i for i in items if isinstance(i, list) and i and isinstance(i[0], dict) and ("kind" in i[0] or "error" in i[0])), None)
                out.append(run(case_id(r["file"]), path.name, status=r["status"], ending=ENDING.get(r["outcome"], NONE), pages=pages, rank=1,
                               baseline=r["outcome"] == "No checks were added" or "baseline" in path.name.lower(), error=r["error"] or None, name=r["file"]))
        elif head[:4] == ["Block", "Kind", "Field", "Value"]:             # one run as a table: readings only
            items = [maybe_json(r[3]) for r in rows[1:] if len(r) > 3 and r[2] == "items"]
            pages = next((i for i in items if isinstance(i, list) and i and isinstance(i[0], dict) and "kind" in i[0]), None)
            out.append(run(case_id(path.name) or guess(pages), path.name, pages=pages, rank=2, status="readings only", name=path.name))
            notes.append(f"{path.name}: a single run saved as CSV or Excel holds the readings but not the decision, so it counts as no result. Use Download JSON.")
        else:
            notes.append(f"{path.name}: not a results file this script knows. Skipped.")
    for r in out:
        if not r["case"]:
            notes.append(f"{path.name}: cannot tell which case '{r['name']}' is. Put the case in the file name, such as uv02.json.")
    return [r for r in out if r["case"]], notes


# ---------- comparing one reading with the truth ----------
TITLES = r"\b(shri|sri|shrimati|smt|mr|mrs|ms|dr|late|kumari|kum|master)\b\.?"


def plain(key, v):
    """The fair allowances of DESIGN.md section 7: capitals, spaces, titles and full stops in names; spaces in codes."""
    if v is None or (isinstance(v, str) and v.strip().lower() in ("", "null", "none", "n/a", "na", "nil", "-")):
        return None
    if key in ("clear", "goes_on"):
        return {"true": True, "false": False}.get(str(v).lower())
    s = str(v).strip()
    if key.startswith(("account_number", "ifsc", "vehicle_number")):
        return re.sub(r"[\s-]", "", s).upper()
    if key == "police_station":
        return re.sub(r"\b(police|station|p\.?s\.?|thana)(?=\W|$)|[\s.,]", "", s.lower()) or None
    if key == "victim_age" and not re.search(r"\d\s*[/.-]\s*\d", s):
        m = re.search(r"\d+", s)
        return m.group() if m else s.upper()
    if "date" in key or key == "victim_age":
        m = re.search(r"(\d{4})-(\d\d?)-(\d\d?)|(\d\d?)\s*[/.\- ]\s*(\d\d?)\s*[/.\- ]\s*(\d{4})", s)
        if m:
            y, mo, d = (m.group(1), m.group(2), m.group(3)) if m.group(1) else (m.group(6), m.group(5), m.group(4))
            return f"{int(d):02d}/{int(mo):02d}/{y}"
        return s.upper()
    if key == "kind":
        found = [k for k in ("INJURY REPORT", "POST MORTEM", "DEATH CERTIFICATE", "APPLICATION", "UNDERTAKING", "ID PROOF", "PASSBOOK", "FIR",
                             "UNREADABLE", "OTHER") if s.upper().replace("-", " ").startswith(k)]
        return found[0] if found else s.upper()
    if "name" in key or key in ("victim_parent", "account_holder"):
        return re.sub(r"[\s.]", "", re.sub(TITLES, " ", s.lower()))
    return re.sub(r"\s+", " ", s).upper()


def verdict(key, want, got):
    w, g = plain(key, want), plain(key, got)
    if key in ("vehicle_status", "injury_grade") and w == "NOT STATED" and g is None:
        return "right"
    if key == "goes_on" and w is False and g is None:                     # the question asks for true only when the page says so
        return "right"
    if w is None:
        return "right" if g is None else "made up"
    if g is None:
        return "not read"
    if key == "message_to_reader":
        words = set(re.findall(r"[a-z]{4,}", w.lower()))
        return "right" if len(words & set(re.findall(r"[a-z]{4,}", g.lower()))) >= len(words) / 2 else "wrong"
    return "right" if w == g else "wrong"


def cells(case, pages):
    """Every scored cell of a file: page, field, right/wrong/not read/made up, truth, reading."""
    by = {}
    for n, item in enumerate(pages or []):
        by[item.get("first_page") or item.get("index") or n + 1] = item
    out = []
    for p in truth[case]["pages"]:
        t, item = p["truth"], by.get(p["page"], {})
        for key in FIELDS["all_papers"] + FIELDS.get(t["kind"], []):
            failed = item.get("error") or item.get("kind") is None and item.get("clear") is None     # nothing was read, so its blanks are not right
            out.append((p["page"], key, "not read" if failed else verdict(key, t[key], item.get(key)), t[key], None if failed else item.get(key)))
    return out


def reason_right(case, r):
    e = {**CASES, **TRIALS}[case]["expected"]
    if r["ending"] != e["ending"]:
        return False
    if r["raised"] is None:
        return None
    up = set(r["raised"])
    allowed = {i for m in e["must_raise"] for i in m} | set(e["may_also_raise"])
    return all(up & set(m) for m in e["must_raise"]) and up <= allowed


# ---------- the tables ----------
def pc(n, of):
    share = 100 * n / of if of else 0
    return f"{n} of {of} ({share:.{1 if of >= 100 and share % 1 else 0}f}%)" if of else "-"


def table(head, rows):
    rows = [[str(c) for c in r] for r in [head] + rows]
    wide = [max(len(r[i]) for r in rows) for i in range(len(head))]
    line = lambda r: "| " + " | ".join(c.ljust(w) for c, w in zip(r, wide)) + " |"
    return "\n".join([line(rows[0]), "|" + "|".join("-" * (w + 2) for w in wide) + "|"] + [line(r) for r in rows[1:]])


def yes_no(answer):
    m = re.match(r"\W*(yes|no)\b", str(answer or ""), re.I)
    return m.group(1).upper() if m else None


def firsts(runs):
    """The first run of each case. A JSON beats a CSV or Excel copy of the same thing."""
    by = {}
    for r in runs:
        by.setdefault(r["case"], []).append(r)
    first, later = {}, {}
    for c, rs in by.items():
        best = min(r["rank"] for r in rs)
        kept, seen = [], set()
        for r in sorted((r for r in rs if r["rank"] == best), key=lambda r: r["start"] or 0):
            mark = r["start"] or json.dumps([r["ending"], r["pages"]], sort_keys=True)
            if mark not in seen:                                          # the same download saved twice
                seen.add(mark)
                kept.append(r)
        first[c], later[c] = kept[0], kept[1:]
    return first, later


def stops(ids, ending):
    """(problem files stopped, problem files, clean files wrongly stopped, clean files). No result never counts for us."""
    bad = [c for c in ids if CASES[c]["family"] == "problem"]
    good = [c for c in ids if CASES[c]["family"] == "clean"]
    return (sum(ending[c] == "STOP" for c in bad), len(bad), sum(ending[c] != "GO" for c in good), len(good))


def misread(case, r):
    if not r["pages"]:
        return [f"  {case}: nothing was read. Run {r['status']}: {r['error'] or 'no message'}"]
    got, lines = cells(case, r["pages"]), []
    for p in sorted({x[0] for x in got}):
        page = [x for x in got if x[0] == p]
        if all(x[2] == "not read" for x in page):
            lines.append(f"  {case} page {p}: nothing was read")
        else:
            lines += [f"  {case} page {p}, {k}: {v}. Page says {json.dumps(t, ensure_ascii=False)}, Patram read {json.dumps(g, ensure_ascii=False)}"
                      for _, k, v, t, g in page if v != "right"]
    return lines


def report(runs):
    say, numbers = [], {}
    main, again = firsts([r for r in runs if not r["baseline"]])
    base, _ = firsts([r for r in runs if r["baseline"]])
    trial = {c: (again[c] or [r])[-1] for c, r in main.items() if c in TRIALS}
    main = {c: r for c, r in main.items() if c in CASES}

    if trial:
        say += ["## The trial files", "", "These are for fixing the workflow. They are not part of the score.", ""]
        rows = []
        for c, r in sorted(trial.items()):
            n = Counter(v for _, _, v, _, _ in cells(c, r["pages"]))
            whole = c in ("T1", "T2")
            rows.append([c, r["status"], r["ending"] if whole else "part file", TRIALS[c]["expected"]["ending"] if whole else "-",
                         {True: "yes", False: "no", None: "not known"}[reason_right(c, r)] if whole else "-",
                         pc(n["right"], sum(n.values())), n["wrong"], n["not read"], n["made up"], ", ".join(r["raised"] or []) if whole else "-"])
        say += [table(["File", "Run", "Ending", "Expected", "Right reason", "Values right", "Wrong", "Not read", "Made up", "Checks raised"], rows), "", "Every value that was not right:"]
        say += [x for c, r in sorted(trial.items()) for x in misread(c, r)] or ["  none"]
        say.append("")

    full = len(main) == len(CASES)
    if main:
        ids = sorted(main)
        say += ["## The main workflow", ""]
        if not full:
            say += [f"NOT COMPLETE: {len(ids)} of {len(CASES)} cases are in. Missing: {', '.join(sorted(set(CASES) - set(ids)))}. The counts cover only what is in.", ""]
        go = {c: {"READY": "GO", NONE: None}.get(main[c]["ending"], "STOP") for c in ids}
        caught, bad, stopped, good = stops(ids, go)
        right = [c for c in ids if main[c]["ending"] == CASES[c]["expected"]["ending"]]
        why = {c: reason_right(c, main[c]) for c in ids}
        slipped = [c for c in ids if CASES[c]["family"] == "problem" and main[c]["ending"] == "READY"]
        wrong_clean = [f"{c} {main[c]['ending']}" for c in ids if CASES[c]["family"] == "clean" and main[c]["ending"] != "READY"]
        lost = [c for c in ids if main[c]["ending"] == NONE]
        got = {c: cells(c, main[c]["pages"]) for c in ids}
        flat = [x for c in ids for x in got[c]]
        have = [x for x in flat if plain(x[1], x[3]) is not None]
        blank = [x for x in flat if plain(x[1], x[3]) is None]
        n = Counter(x[2] for x in flat)
        lucky = [c for c in right if any(x[2] in ("wrong", "made up", "not read") for x in got[c])]
        unknown = sum(v is None for v in why.values())
        wrong_ready = [c for c in ids if CASES[c]["family"] == "clean" and main[c]["ending"] == "SEND BACK"]
        say += [table(["Measure", "Result", "Which files"], [
            ["Problem files stopped", pc(caught, bad), ""],
            ["Problem files that slipped through as READY", pc(len(slipped), bad), ", ".join(slipped) or "none"],
            ["Clean files wrongly stopped", pc(stopped, good), ", ".join(wrong_clean) or "none"],
            ["  of those, wrongly SENT BACK", pc(len(wrong_ready), good), ", ".join(wrong_ready) or "none"],
            ["Right ending", pc(len(right), len(ids)), ""],
            ["Right ending and right reason", pc(sum(v is True for v in why.values()), len(ids)), f"not known for {unknown}: use the JSON" if unknown else ""],
            ["Runs that failed or stopped (counted as wrong)", pc(len(lost), len(ids)), ", ".join(lost) or "none"],
            ["Right ending with at least one misread value", pc(len(lucky), len(right)), ", ".join(lucky) or "none"],
        ]), "", "Reading, against what is printed on each page:", ""]
        rows = []
        for title, keys in GROUPS + [("All values", None)]:
            g = [x for x in flat if keys is None or x[1] in keys]
            v = Counter(x[2] for x in g)
            rows.append([title, pc(v["right"], len(g)), v["wrong"], v["not read"], v["made up"]])
        say += [table(["Values", "Right", "Wrong", "Not read", "Made up"], rows), "",
                f"Of {len(flat)} values, {len(have)} are on the page: {pc(sum(x[2] == 'right' for x in have), len(have))} right. {len(blank)} are not on the page: "
                f"{pc(sum(x[2] == 'made up' for x in blank), len(blank))} made up."]
        twice = []
        for c in ids:
            by = {(i.get("first_page") or i.get("index")): i for i in main[c]["pages"] or []}
            for p, k, v, t, _ in got[c]:
                if k in TWIN and v in ("wrong", "made up") and TWIN[k] in by.get(p, {}):
                    twice.append(verdict(TWIN[k], t, by[p][TWIN[k]]) == "right")
        say += [f"Second look: an account number, IFSC or accident date was misread the first time in {len(twice)} place(s). The second look had it right in {sum(twice)}.", "", "Case by case:", ""]
        rows = []
        for c in ids:
            r, k = main[c], Counter(x[2] for x in got[c])
            e = CASES[c]["expected"]
            rows.append([c, CASES[c]["family"], CASES[c]["difficulty"], e["ending"], r["ending"], "yes" if c in right else "NO",
                         {True: "yes", False: "NO", None: "not known"}[why[c]], ", ".join(r["raised"] or []) or "-", f"{k['right']} of {sum(k.values())}"])
        say += [table(["Case", "Kind", "Level", "Expected", "Got", "Ending right", "Reason right", "Checks raised", "Values right"], rows), "", "Every value that was not right:"]
        say += [x for c in ids for x in misread(c, main[c])] or ["  none"]
        say.append("")
        rep = [(c, r) for c in ids for r in again.get(c, [])]
        if rep:
            same = [c for c, r in rep if r["ending"] == main[c]["ending"]]
            say += [f"Repeated runs: the ending was the same in {pc(len(same), len(rep))}. Different: {', '.join(c for c, r in rep if r['ending'] != main[c]['ending']) or 'none'}.", ""]
            numbers["repeat same"], numbers["repeat runs"] = len(same), len(rep)
        value = lambda keys: [x for x in flat if x[1] in keys and plain(x[1], x[3]) is not None]
        acc, names = value(["account_number"]), value(GROUPS[4][1])
        ok = lambda g: sum(x[2] == "right" for x in g)
        numbers.update({"caught": caught, "slipped": len(slipped), "slipped files": ", ".join(slipped) or "none", "clean stopped": stopped, "clean sent back": len(wrong_ready),
                        "right ending": len(right), "right reason": sum(v is True for v in why.values()), "named": sum(v is True for c, v in why.items() if CASES[c]["family"] == "problem"), "values right": n["right"], "values": len(flat),
                        "values right percent": f"{100 * n['right'] / len(flat):.1f}%", "wrong": n["wrong"], "not read": n["not read"], "made up": n["made up"],
                        "accounts right": ok(acc), "accounts": len(acc), "names right": ok(names), "names": len(names), "failed runs": len(lost),
                        "second look right": sum(twice), "second look tried": len(twice)})

    if base:
        ids = sorted(c for c in base if c in CASES)
        marks_file = OUT / "baseline-marks.csv"
        marks = {}
        if marks_file.exists():
            for r in csv.DictReader(io.StringIO(marks_file.read_text(encoding="utf-8-sig"))):
                marks[r["case"]] = (r["the answer"], r["named the fault? yes or no"].strip().lower())
        say_yes = {c: {"YES": "GO", "NO": "STOP"}.get(yes_no(base[c]["answer"])) if base[c]["ending"] != NONE or base[c]["status"] == "done" else None for c in ids}
        bad = [c for c in ids if CASES[c]["family"] == "problem"]
        named = {c: marks[c][1][:1] == "y" for c in bad if say_yes[c] == "STOP" and c in marks and marks[c][0] == str(base[c]["answer"]) and marks[c][1][:1] in ("y", "n")}
        todo = [c for c in bad if say_yes[c] == "STOP" and c not in named]
        sets = [(f"the same {len(ids)} files", ids)]
        if set(SHORT) < set(ids):
            sets.append(("the 12 files chosen before the run", [c for c in ids if c in SHORT]))
        for title, chosen in sets:
            b = stops(chosen, say_yes)
            nb = sum(named.get(c, False) for c in chosen)
            left = [c for c in chosen if c in todo]
            both = all(c in main for c in chosen)
            m = stops(chosen, {c: {"READY": "GO", NONE: None}.get(main[c]["ending"], "STOP") for c in chosen}) if both else None
            mr = sum(reason_right(c, main[c]) is True for c in chosen if CASES[c]["family"] == "problem") if both else None
            say += [f"## Main workflow beside the baseline, on {title}", "", table(["Measure", "Main workflow", "One question (baseline)"], [
                ["Problem files stopped", pc(m[0], m[1]) if m else "not all in", pc(b[0], b[1])],
                ["Problem stopped and rightly named", pc(mr, m[1]) if m else "not all in", (f"to be marked by hand: {', '.join(left)}" if left else pc(nb, b[1]))],
                ["Clean files wrongly stopped", pc(m[2], m[3]) if m else "not all in", pc(b[2], b[3])],
                ["Answers with neither YES nor NO", "does not apply", ", ".join(c for c in chosen if say_yes[c] is None) or "none"]]), ""]
            if m and len(chosen) == 12:
                numbers.update({"12 caught": m[0], "12 named": mr, "12 clean stopped": m[2], "base caught": b[0], "base clean stopped": b[2]})
                if not left:
                    numbers["base named"] = nb
        if any(base[c]["answer"] is None for c in ids):
            say += ["The baseline's answers are missing. Only the batch JSON holds them, not the CSV or Excel.", ""]
        say += ["What the baseline answered:", ""] + [f"  {c}: {' '.join(str(base[c]['answer']).split())}" for c in ids] + [""]
        base_rows = [[c, CASES[c]["expected"]["reason"], str(base[c]["answer"]), "yes" if named.get(c) else "no" if c in named else ""] for c in bad if say_yes[c] == "STOP"]
    else:
        base_rows = None
    return say, numbers, full, main, base_rows


def r_json(r):
    return r["source"].lower().endswith(".json")


def frozen():
    """Compare the files with FROZEN.txt. If a file is listed in more than one note, the latest note counts."""
    listed = {name: sha for sha, name in re.findall(r"^(\w{64})  (\S+)$", (HERE / "cases/FROZEN.txt").read_text(encoding="utf-8"), re.M)}
    off = [n for n, sha in listed.items() if not (HERE / n).is_file() or hashlib.sha256((HERE / n).read_bytes()).hexdigest() != sha]
    answers = [n for n in off if n.startswith("cases/")]
    if "cases/cases.json" not in listed or answers:
        return f"WARNING: not the same as in FROZEN.txt: {', '.join(answers) or 'cases.json is not listed'}. Do not use these numbers."
    return ("The expected answers and the test files are the ones frozen before any run." + (f" CHANGED since the last freeze: {', '.join(off)}. Write a new note with cases/freeze.py before the 24 files are run." if off else ""))


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    where = [Path(a) for a in sys.argv[1:]] or [OUT / "downloads"]
    files = sorted({f for w in where for f in (w.rglob("*") if w.is_dir() else [w]) if f.suffix.lower() in (".json", ".csv", ".xlsx")})
    files = [f for f in files if f.is_file()]
    if not files:
        sys.exit(f"No results files in {', '.join(map(str, where))}. Download JSON from the Playground and put it there.")
    runs, notes = [], []
    for f in files:
        try:
            r, n = load(f)
        except Exception as e:                                            # one bad file must not hide the others
            r, n = [], [f"{f.name}: could not be read ({type(e).__name__}: {e}). Skipped."]
        runs, notes = runs + r, notes + n
        print(f"Read {f.name}: {len(r)} run(s)")
    notes.insert(0, frozen())
    if not runs:
        sys.exit("\n".join(notes))
    bench = any(r.get("bench") for r in runs)
    say, numbers, full, got, marks = report(runs)
    no_list = sorted(c for c, r in got.items() if r["raised"] is None)
    table_only = [c for c in no_list if not r_json(got[c])]
    broke = [c for c in no_list if r_json(got[c])]
    if table_only:
        notes.append(f"{', '.join(table_only)} came only as CSV or Excel, which do not list the checks, so the reasons are not known. Use Download JSON.")
    if broke:
        notes.append(f"{', '.join(broke)} failed or stopped, so there is no list of checks.")
    banner = ["THIS IS TEST-BENCH OUTPUT, NOT PATRAM. The runs took under a second, which a real model cannot do. Nothing was saved.", ""] if bench else []
    text = "\n".join(banner + say + ["Notes:"] + [f"- {n}" for n in notes])
    print("\n" + text)
    if bench:
        return
    OUT.mkdir(exist_ok=True)
    if marks:
        with open(OUT / "baseline-marks.csv", "w", encoding="utf-8-sig", newline="") as f:
            csv.writer(f).writerows([["case", "the fault", "the answer", "named the fault? yes or no"]] + marks)
        if any(not m[3] for m in marks):
            print(f"\nMark the last column of {OUT / 'baseline-marks.csv'} by hand, then run this again.")
    if full:
        (OUT / "RESULTS.md").write_text("# Results\n\nMade by score.py on " + datetime.now().strftime("%d %B %Y, %H:%M") + " from: " + ", ".join(f.name for f in files)
                                        + ".\n\n" + text + "\n", encoding="utf-8")
        with open(OUT / "results.csv", "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(["case", "kind", "expected ending", "ending", "ending right", "expected reason", "reason right", "checks raised"])
            for c, r in sorted(got.items()):
                e = CASES[c]["expected"]
                w.writerow([c, CASES[c]["family"], e["ending"], r["ending"], r["ending"] == e["ending"], e["reason"], reason_right(c, r), " ".join(r["raised"] or [])])
        (OUT / "numbers.json").write_text(json.dumps(numbers, indent=1), encoding="utf-8")
        print(f"\nWrote RESULTS.md, results.csv and numbers.json in {OUT}")
    elif got:
        print("\nNot all 24 cases are in, so RESULTS.md was not written.")


if __name__ == "__main__":
    main()
