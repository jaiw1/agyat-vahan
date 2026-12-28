"""Scores version 2 of the workflow on the first 24 files. This is no test: we wrote its checks after we had seen these files.

    python results/version-2-on-seen-files/score_seen.py        reads downloads/, writes RESULTS.md, results.csv and numbers.json here
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent))
import score as S

S.OUT = HERE
sys.argv = [sys.argv[0], str(HERE / "downloads")]
S.main()
f = HERE / "RESULTS.md"
f.write_text(f.read_text(encoding="utf-8").replace("# Results\n", "# Version 2 on the first 24 files\n\nThis is no test: we wrote the checks of version 2 after we had seen these files. The test of version 2 is in `second-set/results/`.\n", 1), encoding="utf-8")
