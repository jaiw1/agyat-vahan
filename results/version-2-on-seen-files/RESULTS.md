# Version 2 on the first 24 files

This is no test: we wrote the checks of version 2 after we had seen these files. The test of version 2 is in `second-set/results/`.

Made by score.py on 28 December 2026, 18:11 from: batch-1-uv01-uv08.json, batch-2-uv09-uv16.json, batch-3-uv17-uv24.json.

## The main workflow

| Measure                                        | Result          | Which files                                                                                                            |
|------------------------------------------------|-----------------|------------------------------------------------------------------------------------------------------------------------|
| Problem files stopped                          | 15 of 15 (100%) |                                                                                                                        |
| Problem files that slipped through as READY    | 0 of 15 (0%)    | none                                                                                                                   |
| Clean files wrongly stopped                    | 2 of 9 (22%)    | UV06 LOOK, UV19 LOOK                                                                                                   |
|   of those, wrongly SENT BACK                  | 0 of 9 (0%)     | none                                                                                                                   |
| Right ending                                   | 20 of 24 (83%)  |                                                                                                                        |
| Right ending and right reason                  | 19 of 24 (79%)  |                                                                                                                        |
| Runs that failed or stopped (counted as wrong) | 0 of 24 (0%)    | none                                                                                                                   |
| Right ending with at least one misread value   | 20 of 20 (100%) | UV01, UV02, UV03, UV04, UV05, UV07, UV08, UV10, UV11, UV12, UV13, UV14, UV15, UV16, UV17, UV18, UV21, UV22, UV23, UV24 |

Reading, against what is printed on each page:

| Values                                           | Right                | Wrong | Not read | Made up |
|--------------------------------------------------|----------------------|-------|----------|---------|
| Name of the paper                                | 154 of 155 (99.4%)   | 1     | 0        | 0       |
| Clear or not                                     | 131 of 155 (84.5%)   | 1     | 23       | 0       |
| Account numbers                                  | 48 of 48 (100%)      | 0     | 0        | 0       |
| IFSC                                             | 41 of 48 (85%)       | 7     | 0        | 0       |
| Names of people                                  | 290 of 310 (93.5%)   | 19    | 1        | 0       |
| Dates                                            | 59 of 59 (100%)      | 0     | 0        | 0       |
| Police station, age, next page                   | 124 of 126 (98.4%)   | 2     | 0        | 0       |
| Vehicle, cause, injury, kind of claim, signature | 120 of 149 (80.5%)   | 3     | 25       | 1       |
| Notes to the checker                             | 155 of 155 (100%)    | 0     | 0        | 0       |
| All values                                       | 1122 of 1205 (93.1%) | 33    | 49       | 1       |

Of 1205 values, 993 are on the page: 911 of 993 (91.7%) right. 212 are not on the page: 1 of 212 (0.5%) made up.
Second look: an account number, IFSC or accident date was misread the first time in 0 place(s). The second look had it right in 0.

Case by case:

| Case | Kind    | Level  | Expected  | Got       | Ending right | Reason right | Checks raised                 | Values right |
|------|---------|--------|-----------|-----------|--------------|--------------|-------------------------------|--------------|
| UV01 | clean   | easy   | READY     | READY     | yes          | yes          | -                             | 49 of 53     |
| UV02 | problem | medium | SEND BACK | SEND BACK | yes          | yes          | acc_same                      | 45 of 47     |
| UV03 | clean   | hard   | READY     | READY     | yes          | yes          | -                             | 51 of 53     |
| UV04 | problem | easy   | SEND BACK | SEND BACK | yes          | yes          | has_und                       | 37 of 41     |
| UV05 | problem | medium | LOOK      | LOOK      | yes          | yes          | veh_found, veh_unknown        | 51 of 53     |
| UV06 | clean   | easy   | READY     | LOOK      | NO           | NO           | ifsc_same, ifsc_shape         | 42 of 47     |
| UV07 | problem | medium | LOOK      | LOOK      | yes          | yes          | grievous                      | 45 of 47     |
| UV08 | clean   | hard   | READY     | READY     | yes          | yes          | -                             | 43 of 47     |
| UV09 | problem | easy   | SEND BACK | LOOK      | NO           | NO           | ifsc_same, ifsc_shape         | 45 of 47     |
| UV10 | problem | hard   | LOOK      | LOOK      | yes          | yes          | cause, death_soon             | 49 of 53     |
| UV11 | clean   | medium | READY     | READY     | yes          | yes          | -                             | 44 of 47     |
| UV12 | problem | medium | SEND BACK | SEND BACK | yes          | yes          | not_other_holder, same_holder | 49 of 53     |
| UV13 | problem | medium | LOOK      | LOOK      | yes          | NO           | has_pb, pages_clear           | 41 of 47     |
| UV14 | clean   | hard   | READY     | READY     | yes          | yes          | -                             | 54 of 57     |
| UV15 | problem | hard   | LOOK      | LOOK      | yes          | yes          | veh_found                     | 54 of 57     |
| UV16 | problem | easy   | LOOK      | LOOK      | yes          | yes          | in_scheme                     | 45 of 47     |
| UV17 | clean   | medium | READY     | READY     | yes          | yes          | -                             | 56 of 60     |
| UV18 | problem | medium | SEND BACK | SEND BACK | yes          | yes          | date_far                      | 44 of 47     |
| UV19 | clean   | medium | READY     | LOOK      | NO           | NO           | same_pm                       | 55 of 58     |
| UV20 | problem | medium | SEND BACK | LOOK      | NO           | NO           | signed_app                    | 47 of 53     |
| UV21 | problem | hard   | LOOK      | LOOK      | yes          | yes          | same_inj                      | 45 of 47     |
| UV22 | clean   | hard   | READY     | READY     | yes          | yes          | -                             | 48 of 53     |
| UV23 | problem | medium | SEND BACK | SEND BACK | yes          | yes          | has_pb                        | 41 of 44     |
| UV24 | problem | hard   | LOOK      | LOOK      | yes          | yes          | no_message                    | 42 of 47     |

Every value that was not right:
  UV01 page 1, clear: not read. Page says true, Patram read null
  UV01 page 1, ifsc: wrong. Page says "ZSGX0204729", Patram read "25GX0204729"
  UV01 page 1, victim_age: wrong. Page says "01/01/1979", Patram read "47"
  UV01 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV02 page 1, clear: not read. Page says true, Patram read null
  UV02 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV03 page 1, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV03 page 2, clear: not read. Page says true, Patram read null
  UV04 page 1, clear: not read. Page says true, Patram read null
  UV04 page 1, victim_parent: wrong. Page says "Tukaram Salve", Patram read "S/o Tukaram Salve"
  UV04 page 1, claimant_name: wrong. Page says "Prakash Tukaram Salve", Patram read "Prakash Salve"
  UV04 page 4, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV05 page 1, clear: not read. Page says true, Patram read null
  UV05 page 1, victim_parent: wrong. Page says "Eknath Jagtap", Patram read "S/o Eknath Jagtap"
  UV06 page 1, clear: not read. Page says true, Patram read null
  UV06 page 1, claimant_name: wrong. Page says "Rekha Dilip Gaikwad", Patram read "R. D. Gaikwad"
  UV06 page 1, ifsc: wrong. Page says "ZLSX0244324", Patram read "ZLSX02444324"
  UV06 page 1, police_station: wrong. Page says "Jamunjhir", Patram read "Jamunhir Police Station"
  UV06 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV07 page 2, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV07 page 3, clear: not read. Page says true, Patram read null
  UV08 page 1, clear: not read. Page says true, Patram read null
  UV08 page 1, ifsc: wrong. Page says "ZJBX0260162", Patram read "2JBX0260162"
  UV08 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV08 page 6, victim_parent: wrong. Page says "Vithal Mane", Patram read "S/o Vithal Mane"
  UV09 page 1, clear: not read. Page says true, Patram read null
  UV09 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV10 page 1, clear: not read. Page says true, Patram read null
  UV10 page 1, victim_name: wrong. Page says "Vasant Gopal Khade", Patram read "Gopal Khade"
  UV10 page 1, victim_parent: wrong. Page says "Gopal Khade", Patram read "Vasant Gopal Khade"
  UV10 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV11 page 1, clear: not read. Page says true, Patram read null
  UV11 page 4, clear: wrong. Page says true, Patram read false
  UV11 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV12 page 1, clear: not read. Page says true, Patram read null
  UV12 page 1, victim_parent: wrong. Page says "Pandit Wagh", Patram read "Kailas Wagh"
  UV12 page 2, signature: wrong. Page says "SIGNED", Patram read "S. K. Wagh"
  UV12 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV13 page 1, clear: not read. Page says true, Patram read null
  UV13 page 1, ifsc: wrong. Page says "ZSGX0299757", Patram read "2SGX0299757"
  UV13 page 4, kind: wrong. Page says "PASSBOOK", Patram read "ID PROOF"
  UV13 page 4, account_holder: not read. Page says "Yasmin Rafiq Pathan", Patram read null
  UV13 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV13 page 6, victim_parent: wrong. Page says "Rafiq Pathan", Patram read "W/o Rafiq Pathan"
  UV14 page 1, clear: not read. Page says true, Patram read null
  UV14 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV14 page 6, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV15 page 1, clear: not read. Page says true, Patram read null
  UV15 page 1, ifsc: wrong. Page says "ZNVX0315595", Patram read "2NVX031SS95"
  UV15 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV16 page 1, clear: not read. Page says true, Patram read null
  UV16 page 6, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV17 page 1, victim_parent: wrong. Page says "Ramdas Chavan", Patram read "W/o Ramdas Chavan"
  UV17 page 1, ifsc: wrong. Page says "ZSGX0331433", Patram read "25GX0331433"
  UV17 page 2, claim_type: made up. Page says null, Patram read "HURT"
  UV17 page 6, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV18 page 3, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV18 page 5, clear: not read. Page says true, Patram read null
  UV18 page 5, victim_name: wrong. Page says "Ismail Karim Attar", Patram read "Karim Attar"
  UV19 page 1, clear: not read. Page says true, Patram read null
  UV19 page 6, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV19 page 7, victim_name: wrong. Page says "Dattatray Bhimrao Pawar", Patram read "BHIMRAO PAWAR"
  UV20 page 1, clear: not read. Page says true, Patram read null
  UV20 page 1, victim_name: wrong. Page says "Rajaram Sopan Bhise", Patram read "Rajaram Sopan Bhis"
  UV20 page 1, victim_parent: wrong. Page says "Sopan Bhise", Patram read "S/o Sopan Bhis"
  UV20 page 1, claimant_name: wrong. Page says "Vimal Rajaram Bhise", Patram read "Vimal Rajaram Bhis"
  UV20 page 1, signature: not read. Page says "BLANK", Patram read null
  UV20 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV21 page 1, clear: not read. Page says true, Patram read null
  UV21 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV22 page 3, clear: not read. Page says true, Patram read null
  UV22 page 3, victim_name: wrong. Page says "Arjun Laxman Dhotre", Patram read "Laxman Dhotre"
  UV22 page 3, victim_parent: wrong. Page says "Laxman Dhotre", Patram read "Arjun Laxman Dhotre"
  UV22 page 6, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV22 page 7, signature: wrong. Page says "SIGNED", Patram read "S. A. Dhotre"
  UV23 page 1, clear: not read. Page says true, Patram read null
  UV23 page 1, ifsc: wrong. Page says "ZNVX0378947", Patram read "2NVX0378949"
  UV23 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null
  UV24 page 1, clear: not read. Page says true, Patram read null
  UV24 page 1, victim_name: wrong. Page says "Sachin Raghunath Ingale", Patram read "Raghunath Ingale"
  UV24 page 1, victim_parent: wrong. Page says "Raghunath Ingale", Patram read "Sachin"
  UV24 page 2, signature: wrong. Page says "SIGNED", Patram read "S.R. Ingale"
  UV24 page 5, vehicle_status: not read. Page says "UNKNOWN", Patram read null

Notes:
- The expected answers and the test files are the ones frozen before any run.
