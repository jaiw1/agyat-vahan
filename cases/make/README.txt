How the test papers are made. Everything on them is made up. Every page says so at the bottom.

  pages.mjs     draws each kind of paper. Form I follows G.S.R. 153(E) of 2 March 2026, Form IV the 2022 scheme.
  profiles.mjs  pen, typewriter or computer, and which design, for each file
  render.mjs    draws clean pages in Chrome and notes every value and its place
  scan.py       makes them look scanned, and binds the PDFs. Writes ../truth.json
  ocr.ps1       reads the pages with the text reader built into Windows, on this laptop
  check.py      compares the pages with ../cases.json and looks for problems nobody planned

Make them all again (needs Windows with Chrome in its usual folder, Node 22, Python with Pillow and numpy):
  node render.mjs <work>/raw
  python scan.py <work>/raw
  python check.py

The same input gives the same picture each time, apart from small changes between versions of Chrome and Pillow.
