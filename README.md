# Agyat Vahan: checking a hit-and-run claim file before it is sent

A workflow for the [BharatGen Playground](https://playground.bharatgen.com/vision), made for Patram Innovision, Track 1. "Agyat Vahan" is Hindi for "unknown vehicle".

When a vehicle hits someone and cannot be identified, a central fund pays Rs 2,00,000 for a death or Rs 50,000 for grievous hurt. The claim is a file of about six or seven pages. A clerk in the Claims Enquiry Officer's office checks it by hand. This workflow reads the scan with Patram 1.5, compares the papers with fixed checks, and ends in one of three ways:

| Ending | Meaning | What the Playground shows |
|---|---|---|
| READY | Every check passed. It can go to the officer | Passes every check |
| SEND BACK | The family or the police station must fix something. It says what | Does not pass |
| LOOK | The papers or the reading cannot settle it. A person decides | Marked for human review |

"Does not pass" is the site's wording. It does not mean the claim is refused. Only an officer can refuse a claim, with written reasons.

![How a claim file moves through the workflow](docs/flow.svg)

**Look through the 24 files yourself, without a sign-in: [agyat-vahan.vercel.app](https://agyat-vahan.vercel.app).** Decide like a clerk, then see what Patram read and what the workflow said.

**Where it stands.** Version 1 read 24 files on 27 December 2026. It stopped all 15 files with a fault, but also 7 of the 9 correct ones, for a person to look at. Version 2, with better checks, then read 15 fresh files on 28 December: 8 of 8 with a fault stopped, 3 of 7 correct ones let through. One correct file would have gone back to the family, because Patram lost a digit of an account number. We ran all 39 files twice: the same 39 endings, the same values.

|  | Version 1, 24 files | One question, 12 files | **Version 2, 15 fresh files** | One question, 15 files |
|---|---|---|---|---|
| Files with a fault, stopped | 15 of 15 | 7 of 7 | 8 of 8 | 8 of 8 |
| ... and the planned fault named | 15 of 15 | 1 of 7 | 7 of 8 | 2 of 8 |
| Correct files wrongly stopped | 7 of 9 | 5 of 5 | 4 of 7 | 7 of 7 |
| ... of these, back to the family | 0 | - | 1 | - |
| Right ending of the three | 15 of 24 | - | 10 of 15 | - |
| ... and nothing false raised | 8 of 24 | - | 9 of 15 | - |
| Printed values read right | 911 of 993 (91.7%) | - | 567 of 615 (92.2%) | - |

"One question" is the comparison: Patram gets the whole file and is asked if it is in order. It said no to every file, also to the correct ones. "The planned fault named" means that it was among the points raised, or in the answer to the one question. (Named with nothing false beside it, and with the right ending: 6 of 15 and 6 of 8.) Every file and every misread value: [first test](results/RESULTS.md), [second test](second-set/results/RESULTS.md). The two-page write-up: [WRITEUP.pdf](WRITEUP.pdf). The film (under 3 minutes) is linked in our entry on HackerEarth.

## Try it
1. Sign in to the Playground and open the [workflow builder](https://playground.bharatgen.com/vision/studio/build).
2. Press Import and choose **`workflow/agyat-vahan-2.json`**, version 2. It is the newest. Version 1, `workflow/agyat-vahan.json`, is there to repeat the first test.
3. In the first block press "Add files" and add PDFs from `second-set/files/` or `cases/files/`. **One PDF is one claim**, up to 10 pages, in any order. In a longer file the pages after the tenth are not read, and the file ends in LOOK. Files run as a batch.
4. Run. It costs 5 credits a page. The Playground wants 50 credits free for each file before it starts.
5. Press "Download JSON".

To use your own test files, make one PDF for each claim, with synthetic papers only. The papers it knows: Form I (March 2026 version), Form IV, ID proof, passbook or bank statement, police report, post mortem or injury report, death certificate. It is built for English pages and pages that mix Hindi and English.

## The two versions, and the two sets of files

| | Workflow | Files | Frozen |
|---|---|---|---|
| Six trials, for mending | `workflow/first-version.json` | `cases/trial/`, 6 files | 27 December, 23:04 |
| **First test** | Version 1, `workflow/agyat-vahan.json` | `cases/files/`, 24 files, 155 pages | Files and answers: 25 December, 16:33. Workflow: 27 December, 23:37 |
| **Second test** | Version 2, `workflow/agyat-vahan-2.json` | `second-set/files/`, 15 fresh files, 96 pages | 28 December 2026, 01:13 |

Version 2 asks Patram the same 25 questions about each page as version 1. Only the 85 checks are better. We wrote them after we had seen where version 1 stopped correct files, so what version 2 says about the first 24 files is no test. That is why there is a second set. (It stops the same 15 faulty files and two of the nine correct ones: `results/version-2-on-seen-files/`.)

`cases/FROZEN.txt` has the SHA-256 and the time of every step, and says what changed and why. The downloads carry the Playground's own times (`startedAt`). Patram read the first of the 24 files on 27 December at 23:38:36, and the first of the 15 fresh files on 28 December at 17:50:08.

**The second freeze can be checked by anybody:** version 2, the 15 files and their answers have been public in this repository since 28 December, 17:41 (commit `39de9a0`), nine minutes before Patram read the first of them. The first freeze stands only in our own notes.

## Repeat the test
We ran all 39 files a second time, the first 24 of them on the day after the first run. The 39 endings, the raised checks and all 1,941 scored values came out the same. So you should get our table.

1. **Second test.** Run the 15 files in `second-set/files/` with version 2, at most 8 at a time. That is 96 pages, 480 credits, about a minute for each batch. Put your JSON downloads in a new folder, for example `mine-2`, and run `python second-set/score_second.py mine-2`.
2. **First test.** The 24 files in `cases/files/` with version 1, 155 pages, 775 credits. Put your downloads in another new folder, for example `mine-1`, and run `python score.py mine-1`.
3. **The comparison with one plain question.** `workflow/baseline.json`, 5 credits a file. Patram takes at most four pages in a question, so use the files in `cases/sheets/` and `second-set/sheets/`, which have two pages on every sheet. (`python cases/make/sheets.py` made them. Sheets made again look the same, but have another SHA-256.)
4. When all files of a test are in, its scorer writes your tables over ours, in `results/` or `second-set/results/`. `git checkout results second-set/results` brings ours back. Our own downloads are in `results/downloads/` and `second-set/downloads/`. Leave yours out of there: the first run of a file counts, so yours would only be counted as a repeat.
5. If a scorer warns about `FROZEN.txt`, PDFs are missing (the small zip in our entry leaves some out), or Git has changed the line ends in your copy. Then clone again with `git clone -c core.autocrlf=false https://github.com/jaiw1/agyat-vahan`, or use Download ZIP.

The scorers need Python 3.8 or later and nothing else. They print the results table and write it to `results/`: faulty files stopped, correct files wrongly stopped, files that slipped through as READY, right ending, right reason, and every value read against what is printed on the page. If a file was run twice, the first run counts. Some of our figures are not in the scorers' tables: in how many faulty files the planned fault was among the points raised (a row we added after the first run), the repeats, and both tests together. `python bench/extra_counts.py` counts them.

For the comparison somebody marks, in `baseline-marks.csv`, whether the answer named the real fault. The AI agent marked all fifteen answers. Jai Wadhwa read and confirmed the seven of the first test on 28 December 2026.

## What is in each folder

| Where | What |
|---|---|
| `workflow/` | Version 2 and version 1, the version of the trials, the one plain question, the sentences for the letter, and `build2.py` and `build.py`, which make them |
| `cases/files/`, `cases/trial/` | The 24 test files (9 correct, 15 with one planned fault), and the 6 trial files with other people and other faults |
| `cases/sheets/` | 12 of the 24 files with two pages on every sheet, for the one plain question |
| `cases/cases.csv`, `cases.json`, `truth.json` | What each file tests, the expected ending and reason, and what is really printed on every page |
| `cases/FROZEN.txt` | The SHA-256 of answers, files and workflows, with the time of each freeze. `freeze.py` writes the notes |
| `cases/make/` | The scripts and fonts that draw the pages |
| `second-set/` | The 15 fresh files, their answers, their scorer, every download and the results. `clerk.md` is what a second AI agent wrote when it read the pages as a clerk. `sheets/` has the 15 files with two pages on every sheet |
| `results/` | Every download of the first test from the Playground, also the repeats and the refused runs, and the scores. `numbers.json` counts account numbers and names only where they are printed (46 and 286). The table in `RESULTS.md` also counts pages where "not there" was the right answer (48 and 310). `version-2-on-seen-files/` has version 2 on the same 24 files, which is no test |
| `bench/` | The rules tested without the model: `rule-test-results-2.txt` for version 2, `rule-test-results-1.txt` for version 1. `replay-version-2.txt` is what the checks of version 2 said about the saved readings of the first 24 files, before version 2 ran on Patram. The real run gave the same endings. `extra_counts.py` counts the figures that the scorers' tables do not show, and can be run. The other scripts are here to be read, not run: they need saved copies of the site's own scripts, which we do not share |
| `demo/` | The page on which you can look through the 24 files. `build.py` makes its data from the frozen answers and the downloads, and stops if the sums are not those in `results/RESULTS.md` |
| `docs/` | `DESIGN.md` (how and why), `RULES.md` (the scheme, with sources), `flow.svg` |
| `WRITEUP.pdf` | The two-page write-up |

## What the test bench says, and does not say
We typed in right readings and then made-up reading mistakes and other faults, and ran only the checks. This tests the rules, not Patram.

| What we tried, with no model | Version 1 | Version 2 |
|---|---|---|
| All 24 files, read correctly: the expected ending | 24 of 24 | 24 of 24 |
| The paper of a brother or sister with a similar first name and the same father: stopped | 387 of 1,360 | 1,360 of 1,360 |
| Other faults that look like Patram's own reading mistakes: stopped | 303 of 306 | 306 of 306 |
| Two usual spellings of one name in a clean file: READY | 204 of 300 | 288 of 300 |
| The unknown vehicle in other words, such as "number not noted": READY | 27 of 81 | 81 of 81 |
| One wrong value anywhere in a file with a fault: still ended READY | 5 of 4,083 | 5 of 4,083 |
| One wrong value anywhere in a clean file: sent back to the family | 723 of 2,643 | 711 of 2,643 |

- The checks were written with the 24 files in view, so the first line is no result.
- The last two lines count every value the same. Most of the files that would go back to the family have one digit of an account number wrong. The checks cannot tell a misread digit from a really wrong one. Patram read all 46 account numbers printed in the first test right, and 29 of the 30 in the second. The one it misread would have sent a correct file back.
- If the mistake falls on the very value that carries the fault, 5 of 145 got through in both versions.

## Limits
- It checks that papers agree with each other. It does not check any register, bank or Aadhaar record, and it cannot see a second claim for the same person.
- It does not compare the exact place of the accident, gender, hospital, relationship, bank name, address or ID digits.
- Letters and digits that look alike in handwriting (Z and 2, S and 5, O and 0, I and 1, B and 8, G and 6) count as the same when the bank code on the form is compared with the printed one in the passbook.
- If Form I has the names of the person and of the father the other way round, and another paper settles it, the file is not stopped.
- A name in another spelling passes only if the difference is one of a few known kinds and the father, mother, husband or wife is the same. All others go to a person.
- When two pages of the same kind do not agree, a person must look. It does not say which page is right.
- The scheme does not list the comparisons a clerk should make. Most of ours are good sense, not law. `docs/RULES.md` says which is which. No office has looked at them.
- We ask if the form is handwritten. In the first test Patram said yes to 24 of 25 forms, also to 6 of the 7 typed ones. So a bank code that differs nearly always goes to a person and not back to the family.
- Short forms of a name still stop a correct file: "K. Murugesan" in SS05, and "Nirmal Ch. Das" in SS07, which the misread digit would have stopped anyway.
- The check for a joint account looks only for "&", "/" or a comma. In SS15 Patram wrote "and", and only the check of the names stopped the file.
- Most real claims are for deaths. 25 of our 39 are for injuries, because those files are shorter and cost fewer credits.

## Test papers
Every person, address, police station, hospital, bank, account number and phone number is made up. A name may match a real one by chance. Every page says "SYNTHETIC TEST PAGE, NOT A REAL RECORD". Our bank codes begin with Z so that no real bank is hit. Forms I and IV follow the published text. The other papers are drawn from general knowledge, not from real samples. Row 6A on our police report, for the injured or dead person, is our addition.

## Sources
- [The 2022 scheme](https://cdnbbsr.s3waas.gov.in/s3250413d2982f1f83aa62a3a323cd2a87/uploads/2025/07/20250729299473794.pdf), G.S.R. 163(E), and [its change of 2 March 2026](https://egazette.gov.in/WriteReadData/2026/270658.pdf), G.S.R. 153(E)
- [Motor Vehicles (Amendment) Act, 2019](https://egazette.gov.in/WriteReadData/2019/210413.pdf), sections 145, 161 and 163 as replaced, and the [Act of 2026](https://egazette.gov.in/WriteReadData/2026/271642.pdf) that changed section 163 again on 15 August 2026
- [Rajya Sabha question 415](https://sansad.in/getFile/annex/272/AU415_QlLTFp.pdf?source=pqars), answered 23 December 2026, for the claim numbers
- [General Insurance Council forms](https://www.gicouncil.in/Hit-Run/hit-and-run-forms-english-1.docx)
- The rest, with what each one supports, is in `docs/RULES.md`

## Licences
- Fonts in `cases/make/fonts/`: SIL Open Font Licence 1.1 and Apache 2.0, listed in `LICENCES.txt` there. Arial, Times New Roman and Nirmala UI were used from Windows and are not included.
- Our scripts, workflow and test papers: MIT for the scripts and the workflows, CC0 for the test papers. See `LICENCE.txt`.

## How it was made
Jai Wadhwa made this with an AI agent, Claude Code. The agent wrote the workflow, the scripts, the test papers and this text, and it also worked in the Playground, in Jai's account. The organisers allowed that when they phoned Jai on 27 December 2026.
