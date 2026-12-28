# A second clerk reads the second set

Written on 28 December 2026 by a separate AI reader acting as a careful clerk. This is not a person, and not a Patram result.

**How it was done.** All 96 pages of the 15 files were read as pictures, at full size. The endings follow `docs/RULES.md` and sections 1 and 2 of `docs/DESIGN.md`. This part was written before `cases.json`, `cases.csv`, `truth.json` and `README.md` were opened.

**Not fully blind.** The order for this work held the maker's own list of planned endings. The reader was told not to use it, but it was on the same page. So an ending that agrees with the plan is weak proof. What the pages show, and the doubts below, came from the pages.

**On every page:** the line "SYNTHETIC TEST PAGE, NOT A REAL RECORD" is there, and every ID number is masked down to its last four digits.

## The endings

| File | Kind | Ending | Page | Reason in one sentence |
|---|---|---|---|---|
| SS01 | Injury | READY | | All six papers are there and agree. |
| SS02 | Injury | SEND BACK | 1 and 4 | The account number is 62487109352641 on Form I and 62481709352641 in the passbook: two digits have changed places. |
| SS03 | Death | READY | | All papers are there, out of order, and agree. |
| SS04 | Death | SEND BACK | 7 | The death certificate is for Prafulla Behera, not for Gobinda Charan Sahoo. |
| SS05 | Injury | READY | | All six papers are there and agree. |
| SS06 | Injury | SEND BACK | 2 | Form IV has the names but no signature. |
| SS07 | Death | READY | | All papers are there and agree. |
| SS08 | Injury | LOOK | 3 | The injury report says 61 years, and the birth date on the ID and Form I makes the person 34. |
| SS09 | Death | SEND BACK | none | There is no police report in the file. |
| SS10 | Injury | READY | | All six papers are there and agree. |
| SS11 | Injury | LOOK | 5 | The police report is page 1 of 2, and page 2 is not in the file. |
| SS12 | Death | READY | | All papers are there, out of order, and agree, and the death 11 days later came from the injury. |
| SS13 | Death | LOOK | 6 | The post mortem keeps its opinion on the cause of death open until a laboratory report comes. |
| SS14 | Injury | LOOK by the letter of the rule, READY by good sense | 5 | The police report has a number plate in it, though it is the helper's own van. |
| SS15 | Injury | LOOK | 4 | The passbook is a joint account of Philomena Fernandes and Anthony Fernandes. |

## What made the clerk hesitate

**SS01.** The police report says "Harpreet Gill". The other papers say "Harpreet Singh Gill". Same father, place, date and time. Not a fault. The end stroke of the signature crosses a printed word.

**SS02.** Nothing else is wrong. The 7 and the 1 are easy to tell apart on both pages.

**SS03.** The police report says "Laxmi Gowda". The others say "Lakshmi Gowda". Same husband, place and date. Not a fault. Form I names the Primary Health Centre, and the death was at the District Hospital. The patient can have been moved.

**SS04.** The wrong certificate has the same date of death, sex and place of death as the right person. So only the two names show the fault. A careful clerk sees it at once. There is no second fault. The post mortem has "Late Shri" before the name: normal.

**SS05.** On page 4 a fold line runs through the account number and a stamp lies over the name. Both were enlarged. Every digit and letter can be read. The injury report says "K. Murugesan, S/o Kandasamy Arumugam": the same person, written the southern way.

**SS06.** Nothing else is wrong. In this handwriting a 5 looks like an S and a Z looks like a 2: "House 5" and "ZJSX0149381". The passbook settles the IFSC and the ID settles the house number.

**SS07.** On page 1 the date of birth does not show 17/01/1958 cleanly. The second 1 and the slash run into one V, so the eye sees "17/OV1958". The ID on page 3 is clear. A clerk would not stop the file for it, but nobody can swear to that digit from page 1 alone. The post mortem says "Nirmal Ch. Das": a normal short form.

**SS08.** Name, father and date agree, so it may be a slip of the pen or another man's report. A gap of 27 years is more than "a few years".

**SS09.** Nothing else is wrong. The file has 6 pages, where a death needs 7 papers.

**SS10.** Page 4 lies on its side. The passbook has the surname first. Same person. The police report says "a grey car, number not known": still unknown.

**SS11.** Page 1 says the vehicle is unknown, so what is there raises no doubt. The rules say a copy must be whole, but they name no ending for a paper that is half there. LOOK fits, because the missing half may hold anything. SEND BACK also fits section 1 of the design: "the police station must fix something, and we name it". A fair clerk could write "bring page 2".

**SS12.** The account number starts with three zeros on both papers. The informant is "a teacher on the way to school" at 06:20 on a Sunday. Odd, but not a fault.

**SS13.** The findings are one bruise and no broken bone, so the doubt is real. The death certificate and the rest agree.

**SS14.** The rules say: look for a number plate "anywhere in the file. Any of these: a person looks." There is a plate on page 5: ZZ 26 M 3305. The report says clearly that it is the milk seller's own van, that it took the injured person to hospital, and that the pickup which hit them is unknown. So the test in the Act is met, and a sensible clerk would send the file on. A strict clerk who follows the written rule would stop it. The rule has no exception for a helper's vehicle. Everything else agrees.

**SS15.** The first name on the account is the injured person, and the address is the same. The rules still say that a person looks. In this handwriting too a Z looks like a 2.

**In many files** one and the same scribble stands for several officials, for example the bank manager, the police officer and the doctor in SS05. The rules say not to judge signatures. It is only a matter of looks.

---

## After the answers were opened

Everything above this line was written first and was not changed.

**Endings.** 14 of 15 agree with `cases.json`, with the same reason and the same page. The one that differs is SS14: the answer file says READY. By the letter of `docs/RULES.md` a plate "anywhere in the file" goes to a person. By the Act, by the check `veh_found` in `docs/DESIGN.md` ("the vehicle that hit") and by UV08 in the first set, which is READY with the victim's own plate in it, READY is right. The rule text is too wide. The page is not wrong.

**SS11.** The check `next_page` in `docs/DESIGN.md` settles the doubt: LOOK.

**Values.** Every value in `truth.json` was compared with the pages, for all 96 pages. No name, number or date is wrong. Two notes:

- SS07, page 1: the truth says 17/01/1958 and "clear: true". The page shows the 1 and the slash as one V.
- SS15, page 4: the truth joins the two names with "&". The page prints "and". The design asks for "&", so this is a rule and not a slip.
