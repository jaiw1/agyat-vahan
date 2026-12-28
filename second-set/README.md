# The second set: 15 made-up claim files

This is a second, fresh set of claim files for the test of the reader. There are 15 files with 96 pages.
Every person, place, bank, number and date is made up. The dates and the names of the forms follow the law of 2026.
Each page says at the bottom: SYNTHETIC TEST PAGE, NOT A REAL RECORD.

## Who made it

An AI agent made it on 27 and 28 December 2026. It was not told the results of the first set, and it did not open them.
It did know the rules for the claims, the list of checks and the first set of files.
It used the page programs of the first set, changed for new people, new banks and new styles of paper.
No name of a person or of a town was taken from the first set.

## What is in it

7 files are clean. 8 files have one planned fault each: 4 should be sent back, and 4 need a person to look.
9 claims are for a serious injury, and 6 are for a death.
10 claim forms are filled in handwriting, 3 on a typewriter and 2 on a computer.
The handwriting is made with computer fonts. It is not the hand of a real person.

| File | Claim | Pages | Right ending | What is special |
|---|---|---|---|---|
| SS01 | injury | 6 | READY | The police report leaves out the middle name |
| SS02 | injury | 6 | SEND BACK | Two digits of the account number are swapped on the claim form |
| SS03 | death | 7 | READY | Lakshmi is written Laxmi in the police report. The pages are out of order |
| SS04 | death | 7 | SEND BACK | The death certificate is for another person |
| SS05 | injury | 6 | READY | Name and father's name are on one line. The passbook has a fold and a stamp |
| SS06 | injury | 6 | SEND BACK | The undertaking is not signed |
| SS07 | death | 8 | READY | A son claims. The two identity cards are on two sheets. A middle name is shortened |
| SS08 | injury | 6 | LOOK | The age in the injury report does not fit the date of birth. The pages are out of order |
| SS09 | death | 6 | SEND BACK | The police report is missing. The pages are out of order |
| SS10 | injury | 6 | READY | The passbook is scanned sideways, with the surname first |
| SS11 | injury | 6 | LOOK | The police report goes on to a second page, and that page is missing |
| SS12 | death | 7 | READY | Death came 11 days later, from an infection of the injury. The pages are out of order |
| SS13 | death | 7 | LOOK | The doctor has not yet given an opinion on the cause of death |
| SS14 | injury | 6 | READY | The police report gives the number of the helper's own van, not of the vehicle that ran away |
| SS15 | injury | 6 | LOOK | The passbook belongs to two people |

## The files here

- `files/`: the 15 PDFs
- `cases.json`, `cases.csv`: the facts of each file, and its right ending
- `truth.json`: what is written on every page
- `make/`: the programs that drew and checked the pages
- `sheets/`: the same 15 files with two pages on every sheet, for the one plain question
- `downloads/`, `results/`: what the Playground gave on 28 December 2026, after everything here was frozen, and how it was scored

## How it was made

1. `make/build_cases.py` writes the facts.
2. `make/render.mjs` draws clean pages from them.
3. `make/scan.py` makes them look like scans or phone pictures, and binds the PDFs.
4. `make/check.py` compares every drawn value with the facts, and looks for a fault that was not planned.
5. The agent then looked at every page as a picture and compared it with `truth.json`.
6. A second AI agent read all 96 pages as a clerk (`clerk.md`). It had seen the list of planned endings in its order, so it was not fully blind. After its report one date was drawn again with more space: the date of birth on page 1 of SS07. No answer was changed.

## What it cannot show

It is a small set, and one maker planned both the faults and the right endings. These are not real scans, and no real clerk has judged them.
