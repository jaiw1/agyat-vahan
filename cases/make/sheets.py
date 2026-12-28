"""Puts two pages of a claim file side by side on one sheet, for the baseline.

    python sheets.py                  the 12 files of the first set that were chosen for it
    python sheets.py second-set       all files of the second set

Patram takes at most 4 pages in one question, and our claim files have 5 to 8. So for the one-question baseline
every file is laid out again: page 1 and 2 on the first sheet, 3 and 4 on the second, and so on.
The pages themselves are the same pictures as in cases/files, at the same size. Needs Pillow.
"""
import io, json, re, sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
if sys.argv[1:] == ["second-set"]:
    HERE = HERE.parent / "second-set"
OUT = HERE / "sheets"
OUT.mkdir(exist_ok=True)
book = json.loads((HERE / "cases.json").read_text(encoding="utf-8"))
pages_of = {c["id"]: len(c["pages"]) for c in book["cases"]}

for case in book["baseline_short_list"] or sorted(pages_of):
    raw = (HERE / "files" / f"{case.lower()}.pdf").read_bytes()
    pages = []
    for m in re.finditer(rb"<<(?:(?!>>).)*?/Subtype\s*/Image(?:(?!stream).)*?stream\r?\n", raw, re.S):
        assert b"/DCTDecode" in m.group(0)
        pages.append(Image.open(io.BytesIO(raw[m.end():raw.find(b"endstream", m.end())])).convert("RGB"))
    assert len(pages) == pages_of[case], (case, len(pages), pages_of[case])
    sheets = []
    for i in range(0, len(pages), 2):
        w, h = pages[0].size
        sheet = Image.new("RGB", (2 * w, h), "white")
        for k, p in enumerate(pages[i:i + 2]):
            sheet.paste(p if p.size == (w, h) else p.resize((w, h), Image.LANCZOS), (k * w, 0))
        sheets.append(sheet)
    assert len(sheets) <= 4
    to = OUT / f"{case.lower()}-sheets.pdf"
    sheets[0].save(to, save_all=True, append_images=sheets[1:], resolution=2 * pages[0].size[0] / 16.54, quality=90)
    print(to.name, len(pages), "pages on", len(sheets), "sheets", f"{to.stat().st_size / 1e6:.1f} MB")
