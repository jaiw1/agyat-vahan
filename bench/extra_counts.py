"""Counts what our texts say and the scorers' tables do not show. It reads the saved downloads and changes nothing.

    python bench/extra_counts.py

1. In how many faulty files the planned fault was among the points raised. We added this row after the first run.
2. How many endings, raised checks and values came out the same when every file was run a second time.
3. How many of the values that are really printed on the pages were read right, both tests together.
4. Version 2 on the first 24 files, which is no test: we had seen them when we wrote its checks.
Needs Python 3.8 or later and nothing else.
"""
import importlib, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "second-set")]
import score as ONE
sys.modules.pop("score")                       # score_second.py changes its copy of the scorer, so it gets one of its own
TWO = importlib.import_module("score_second").S


def runs(sc, folder):
    found = [r for f in sorted((ROOT / folder).glob("*.json")) for r in sc.load(f)[0]]
    first, later = sc.firsts([r for r in found if not r["baseline"] and r["case"] in sc.CASES])
    return first, later


def planned(sc, first):
    faulty = [c for c in first if sc.CASES[c]["family"] == "problem"]
    return sum(all(set(first[c]["raised"] or []) & set(m) for m in sc.CASES[c]["expected"]["must_raise"]) for c in faulty), len(faulty)


tests = [("First test, version 1", ONE, *runs(ONE, "results/downloads")), ("Second test, version 2", TWO, *runs(TWO, "second-set/downloads"))]
for name, sc, first, _ in tests:
    print("{}: planned fault among the points raised in {} of {} faulty files".format(name, *planned(sc, first)))

n = dict.fromkeys(("runs", "ending", "checks", "values", "same"), 0)
for _, sc, first, later in tests:
    for c in first:
        for r in later[c]:
            n["runs"] += 1
            n["ending"] += r["ending"] == first[c]["ending"]
            n["checks"] += r["raised"] == first[c]["raised"]
            for x, y in zip(sc.cells(c, first[c]["pages"]), sc.cells(c, r["pages"])):
                n["values"] += 1
                n["same"] += sc.plain(x[1], x[4]) == sc.plain(y[1], y[4])
print("Second run of {runs} files: the same ending in {ending}, the same checks raised in {checks}, the same value in {same:,} of {values:,}".format(**n))

right = total = 0
for _, sc, first, _ in tests:
    on_page = [x for c in first for x in sc.cells(c, first[c]["pages"]) if sc.plain(x[1], x[3]) is not None]
    right, total = right + sum(x[2] == "right" for x in on_page), total + len(on_page)
print(f"Values printed on the pages, both tests: {right:,} of {total:,} read right ({100 * right / total:.1f}%)")

first, _ = runs(ONE, "results/version-2-on-seen-files/downloads")
good = [c for c in first if ONE.CASES[c]["family"] == "clean"]
bad = [c for c in first if ONE.CASES[c]["family"] == "problem"]
print(f"No test, seen files: version 2 stopped {sum(first[c]['ending'] != 'READY' for c in bad)} of {len(bad)} faulty files and {sum(first[c]['ending'] != 'READY' for c in good)} of {len(good)} correct ones")
