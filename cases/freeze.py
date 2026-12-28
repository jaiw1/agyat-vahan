"""Adds a dated note to FROZEN.txt with the SHA-256 of every test file, answer file and workflow file.

    python freeze.py "why this note was written"
    python freeze.py --second "why this note was written"      with the second set and its scorer, too

It never changes an older note. score.py uses the latest hash of each file and says so if a file no longer matches.
"""
import hashlib, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
second = "--second" in sys.argv
why = " ".join(a for a in sys.argv[1:] if a != "--second").strip()
if not why:
    sys.exit(__doc__)
names = ["cases/cases.json", "cases/cases.csv", "cases/truth.json", *sorted(p.relative_to(ROOT).as_posix() for d in ("files", "trial", "sheets") for p in (ROOT / "cases" / d).glob("*.pdf")),
         "workflow/agyat-vahan.json", "workflow/first-version.json", "workflow/agyat-vahan-short.json", "workflow/baseline.json", "score.py",
         "workflow/agyat-vahan-2.json"]
if second:
    names += ["second-set/cases.json", "second-set/cases.csv", "second-set/truth.json", "second-set/score_second.py", *sorted(p.relative_to(ROOT).as_posix() for d in ("files", "sheets") for p in (ROOT / "second-set" / d).glob("*.pdf"))]
note = ROOT / "cases/FROZEN.txt"
old = note.read_text(encoding="utf-8").rstrip() + "\n"
now = datetime.now(timezone(timedelta(hours=5, minutes=30)))
lines = [f"{hashlib.sha256((ROOT / n).read_bytes()).hexdigest()}  {n}" for n in names]
note.write_text(old + "\n" + "-" * 60 + f"\nNote {old.count('-' * 60) + 2}, {now:%d %B %Y, %H:%M:%S} IST\n\n{why}\n\nSHA-256 of each file:\n" + "\n".join(lines) + "\n", encoding="utf-8", newline="\n")
print(f"{len(names)} files listed in {note}")
