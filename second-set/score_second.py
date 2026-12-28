"""Scores the 15 files of the second set. It uses the scorer of the first set, score.py in the folder above, without any change to it.

    python second-set/score_second.py                    reads everything in second-set/downloads
    python second-set/score_second.py <file or folder>   reads these instead

If a file was run more than once, the FIRST run counts. Later runs only show whether the ending repeats.
It writes second-set/results/RESULTS.md, results.csv and numbers.json when all 15 files are in.
"""
import hashlib, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
import score as S

book = json.loads((HERE / "cases.json").read_text(encoding="utf-8"))
S.CASES = {c["id"]: c for c in book["cases"]}
S.TRIALS = {}
S.SHORT = sorted(S.CASES)                       # the plain question is asked about all 15
S.FIELDS = book["scored_fields_by_paper"]
S.truth = json.loads((HERE / "truth.json").read_text(encoding="utf-8"))["files"]
S.OUT = HERE / "results"


def case_id(name):
    m = re.search(r"(?<![a-z0-9])(ss\d\d)(?!\d)", str(name).lower())
    return m.group(1).upper() if m and m.group(1).upper() in S.CASES else None


def frozen():
    listed = {name: sha for sha, name in re.findall(r"^(\w{64})  (\S+)$", (ROOT / "cases/FROZEN.txt").read_text(encoding="utf-8"), re.M)}
    mine = [n for n in listed if n.startswith("second-set/") or n in ("workflow/agyat-vahan-2.json", "score.py")]
    off = [n for n in mine if not (ROOT / n).is_file() or hashlib.sha256((ROOT / n).read_bytes()).hexdigest() != listed[n]]
    need = [f"second-set/files/{c.lower()}.pdf" for c in S.CASES] + ["second-set/cases.json", "second-set/truth.json", "workflow/agyat-vahan-2.json"]
    if off or any(n not in listed for n in need):
        return f"WARNING: not the same as in FROZEN.txt: {', '.join(off) or 'something is not listed'}. Do not use these numbers."
    return "The second set, its expected answers and version 2 of the workflow are the ones frozen before any file of the second set was run."


S.case_id = case_id
S.frozen = frozen

if __name__ == "__main__":
    if len(sys.argv) == 1:
        sys.argv.append(str(HERE / "downloads"))
    S.main()
