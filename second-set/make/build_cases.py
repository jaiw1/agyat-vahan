"""Writes ../cases.json and ../cases.csv for the second set. Every person, place, office, bank and number is made up.

    python -X utf8 build_cases.py

One short block of facts for each file. The pages, and the right reading of each page, follow from the facts.
What a page shows differently from the facts stands in "alter" (print) and "read" (truth), page by page.
"""
import csv, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE_LINE = 'SYNTHETIC TEST PAGE, NOT A REAL RECORD'
FLAT = 'flatbed scan, straight, clear'
BLANKS = dict.fromkeys('kind clear victim_name victim_parent claimant_name id_name_1 id_name_2 account_holder account_number ifsc claim_type accident_date vehicle_status '
                       'vehicle_number death_date cause_type injury_grade signature police_station victim_age goes_on message_to_reader'.split())
bare = lambda s: s.split('/o ', 1)[1] if '/o ' in s[:4] else s
END = ' The vehicle and driver are unknown.'

C = []
def case(**k): C.append(k)

# ---------------------------------------------------------------- clean files
case(id='SS01', type='HURT', set='clean', level='medium', tests='The police report leaves out the middle name. Father, date and place agree.',
     reason='A left-out middle name with the same father is the same person.',
     town='Rattankot Kalan', district='Satludgarh', place='Rattankot Kalan canal road, near the grain market, Rattankot Kalan, District Satludgarh', time='06:15 PM',
     hospital='Civil Hospital, Rattankot Kalan', bank='Gram Unnati Bank', ifsc='ZGUX0118253', account='504813762290', fir='0063/2026', address='House 212, Gali 6, Rattankot Kalan, District Satludgarh',
     victim='Harpreet Singh Gill', vp='S/o Gurdev Singh Gill', dob='03/11/1997', sex='Male', age=28, id4='6184', phone='16842',
     accident='19/02/2026', registered='20/02/2026', signed='24/03/2026', informant='A labourer from the grain market',
     story='The person was going home from the grain market with an empty handcart. A tipper loaded with sand brushed the cart, threw them down and kept going. Wet sand covered its number.' + END,
     findings='Fracture of the right wrist, seen on X-ray. Graze on the chin.', words='Broken right wrist',
     alter={'FIR': {'injured_or_dead': 'Harpreet Gill, S/o Gurdev Singh Gill'}}, read={'FIR': {'victim_name': 'Harpreet Gill'}})

case(id='SS03', type='DEATH', set='clean', level='hard', tests='The victim is Lakshmi on five papers and Laxmi on the police report. Husband, date and place agree. The papers are not in the usual order.',
     reason='Lakshmi and Laxmi are two spellings of one name, and the husband is the same.', order=['POST MORTEM', 'APPLICATION', 'ID PROOF', 'UNDERTAKING', 'FIR', 'DEATH CERTIFICATE', 'PASSBOOK'],
     town='Hosahalla', district='Tungaranya', place='Hosahalla temple road, near the silk cooperative, Hosahalla, District Tungaranya', time='07:50 PM',
     hospital='Primary Health Centre, Hosahalla', pm_hospital='District Hospital, Tungaranya', bank='Jan Samriddhi Bank', ifsc='ZJSX0130476', account='30295580417', fir='0088/2026',
     address='Door 41, Second Cross, Hosahalla, District Tungaranya',
     victim='Lakshmi Gowda', vp='W/o Manjunath Gowda', dob='14/08/1974', sex='Female', age=51, victim4='7305', phone='20917',
     claimant='Manjunath Gowda', cp='S/o Rangappa Gowda', cdob='02/06/1970', id4='2968', relation='Husband',
     accident='06/04/2026', death='07/04/2026', registered='07/04/2026', pm='07/04/2026', dcreg='17/04/2026', dcno='D-0439', signed='11/05/2026', informant='A neighbour who was walking with the person',
     story='We were coming back from the temple. A mini bus cut the corner, struck the person and sped away. I saw that it was cream coloured, but I could not read its number.' + END,
     accused='Unknown driver of an unknown mini bus, cream coloured',
     findings='Crush injury of the chest on the right side. Fracture of six ribs. Tear of the liver, with blood in the belly.', cause='Shock and bleeding from chest and belly injuries in a road accident', words='Chest and belly injuries, died',
     alter={'FIR': {'injured_or_dead': 'Laxmi Gowda, W/o Manjunath Gowda'}}, read={'FIR': {'victim_name': 'Laxmi Gowda'}})

case(id='SS05', type='HURT', set='clean', level='hard', tests='The injury report writes the name with the father\'s initial in front, and gives patient and father on one line. A fold line and a stamp cross the passbook, but all of it can be read.',
     reason='K. Murugesan, son of Kandasamy, is Murugesan Kandasamy. The fold and the stamp hide nothing that matters.',
     town='Vellaikudi', district='Ponnipuram', place='Vellaikudi main road, near the rice mill, Vellaikudi, District Ponnipuram', time='01:25 PM',
     hospital='Government Hospital, Vellaikudi', bank='Sagarmitra Bank', ifsc='ZSMX0142695', account='68140937725', fir='0107/2026', address='Door 3/112, North Street, Vellaikudi, District Ponnipuram',
     victim='Murugesan Kandasamy', vp='S/o Kandasamy Arumugam', dob='19/06/1988', sex='Male', age=37, id4='4471', phone='35206',
     accident='12/05/2026', registered='13/05/2026', signed='15/06/2026', informant='A loadman at the rice mill',
     story='The person was crossing the road to the tea stall in the noon break. A motorcycle came on the wrong side, knocked them down and did not stop. Its number plate was bent and could not be read.' + END,
     findings='Dislocation of the left elbow with a small fracture, seen on X-ray. Two deep cuts on the left forearm, stitched.', words='Dislocated and broken left elbow',
     alter={'INJURY REPORT': {'name': 'K. Murugesan, S/o Kandasamy Arumugam'}}, read={'INJURY REPORT': {'victim_name': 'K. Murugesan'}},
     scan={'PASSBOOK': "grey photocopy with one dark fold line across the account number line and a round violet stamp reading BRANCH COPY partly over the holder's name. Every letter and digit must still be readable by a person"})

case(id='SS07', type='DEATH', set='clean', level='hard', tests='A son claims. The post mortem shortens the middle name to "Ch.", and Form I writes "Late" before the dead father\'s name. The death came three days after the accident. The two ID cards are on two sheets.',
     reason='"Ch." is a common short form of Chandra, and the father is the same. "Late" is a title. Death after three days, from the same head injury, is still a death claim.', twoids=True,
     town='Nabinhat', district='Meghnatala', place='Nabinhat station road, near the fish market, Nabinhat, District Meghnatala', time='09:35 PM',
     hospital='Rural Hospital, Nabinhat', pm_hospital='District Hospital, Meghnatala', bank='Gram Unnati Bank', ifsc='ZGUX0157318', account='20946631785', fir='0136/2026', address='Holding 27, Purba Para, Nabinhat, District Meghnatala',
     victim='Nirmal Chandra Das', vp='S/o Haripada Das', dob='17/01/1958', sex='Male', age=68, victim4='5520', phone='48073',
     claimant='Biplab Das', cp='S/o Nirmal Chandra Das', cp_form='S/o Late Nirmal Chandra Das', cdob='05/10/1989', id4='8197', relation='Son',
     accident='29/06/2026', death='02/07/2026', registered='30/06/2026', pm='03/07/2026', dcreg='13/07/2026', dcno='D-0671', signed='10/08/2026', informant='A fish seller who was closing the stall',
     story='The person was cycling home from the fish market. A goods carrier overtook a handcart, hit the bicycle and went on. The lights were out because of the rain, and nobody read its number.' + END,
     findings='Fracture of the left temple bone. Bleeding and swelling on the left side of the brain. Healing grazes on both hands.', cause='Brain injury following a road traffic accident', words='Head injury, died in hospital',
     alter={'POST MORTEM': {'name': 'Nirmal Ch. Das, S/o Haripada Das'}}, read={'POST MORTEM': {'victim_name': 'Nirmal Ch. Das'}})

case(id='SS10', type='HURT', set='clean', level='hard', tests='The passbook prints the name in capitals with the surname first, and was scanned sideways. The police report gives the colour of the car, but no number.',
     reason='Word order and capitals do not make another person. A grey car with no number is still an unknown vehicle.',
     town='Navakhedi', district='Sabarpur', place='Navakhedi ring road, near the cotton gin, Navakhedi, District Sabarpur', time='11:10 AM',
     hospital='Community Health Centre, Navakhedi', bank='Vishwasetu Bank', ifsc='ZVSX0163904', account='91753308462', fir='0174/2026', address='House 9, Ambawadi, Navakhedi, District Sabarpur',
     victim='Hetalben Jigneshbhai Patel', vp='W/o Jigneshbhai Patel', dob='08/02/1990', sex='Female', age=36, id4='1036', phone='51729',
     accident='18/08/2026', registered='19/08/2026', signed='22/09/2026', informant='The driver of the shared rickshaw',
     story='The person was getting down from my rickshaw. A grey car passed too close, its mirror struck them in the face, and it went on. Nobody noted its number.' + END,
     accused='Unknown driver of a grey car, number not known',
     findings='Fracture of the left cheek bone, seen on X-ray. Cut below the left eye, six stitches.', words='Broken left cheek bone',
     alter={'PASSBOOK': {'account_holder': 'PATEL HETALBEN JIGNESHBHAI'}}, read={'PASSBOOK': {'account_holder': 'Patel Hetalben Jigneshbhai'}},
     scan={'PASSBOOK': 'fed into the scanner sideways: the whole page is turned a quarter turn to the right. Clear'})

case(id='SS12', type='DEATH', set='clean', level='hard', tests='The wife is Devi, the husband Yadav. The account number has 15 digits and starts with zeros. The death came 11 days after the accident, from an infection of the crushed leg. The papers are not in the usual order.',
     reason='A wife often has another last name. The infection came from the accident injury, so it is still a death claim. All 15 digits agree.', order=['APPLICATION', 'PASSBOOK', 'DEATH CERTIFICATE', 'POST MORTEM', 'FIR', 'ID PROOF', 'UNDERTAKING'],
     town='Bisauli Tola', district='Saryutat', place='Bisauli Tola school road, near the brick kiln, Bisauli Tola, District Saryutat', time='06:20 AM',
     hospital='Community Health Centre, Bisauli Tola', pm_hospital='District Hospital, Saryutat', bank='Jan Samriddhi Bank', ifsc='ZJSX0179542', account='000318470526913', fir='0203/2026',
     address='House 58, Purwa Tola, Bisauli Tola, District Saryutat',
     victim='Ramkhelawan Yadav', vp='S/o Jhinguri Yadav', dob='01/01/1970', sex='Male', age=56, victim4='9142', phone='63358',
     claimant='Phoolmati Devi', cp='W/o Ramkhelawan Yadav', cdob='01/01/1974', id4='3785', relation='Wife',
     accident='13/09/2026', death='24/09/2026', registered='14/09/2026', pm='25/09/2026', dcreg='05/10/2026', dcno='D-0815', signed='27/10/2026', informant='A teacher on the way to school',
     story='The person was spreading grain to dry at the side of the road. A truck rolled over their left leg. It slowed down for a moment and then drove away. Dust hid its number.' + END,
     findings='Left leg removed below the knee by surgeons, wound infected. Pus in both lungs.', cause='Septicaemia following crush injury of the left leg in the road accident', words='Crushed left leg, died in hospital',
     alter={'DEATH CERTIFICATE': {'name': 'Late Ramkhelawan Yadav'}})

case(id='SS14', type='HURT', set='clean', level='hard', tests='The police report prints the number of the van that took the victim to hospital. The vehicle that hit them is unknown. Form I and the police report say the same place in different words.',
     reason='The number on the police report belongs to the helper, not to the vehicle that hit. The place is the same.',
     town='Saraimahua', district='Damodarpur', place='Station road, Saraimahua, near the level crossing, District Damodarpur', fir_place='Near the railway level crossing, Station road, Saraimahua, District Damodarpur', time='05:45 AM',
     hospital='Sadar Hospital, Saraimahua', bank='Jan Samriddhi Bank', ifsc='ZJSX0184067', account='57702914638', fir='0229/2026', address='House 73, Ansari Mohalla, Saraimahua, District Damodarpur',
     victim='Zubeda Khatun', vp='W/o Aslam Ansari', dob='15/05/1983', sex='Female', age=43, id4='6659', phone='79410',
     accident='02/11/2026', registered='02/11/2026', signed='07/12/2026', informant='A milk seller who stopped to help',
     story='The person was carrying flowers to the station on foot. A pickup with no lights on knocked them down and went away in the dark. Its number was not seen. I took them to hospital in my own milk van, number ZZ 26 M 3305. The pickup and its driver are unknown.',
     findings='Fracture of two bones of the left palm, seen on X-ray. One lower front tooth lost.', words='Broken left hand, one tooth lost')

# ---------------------------------------------------------------- one planned fault each
case(id='SS02', type='HURT', set='problem', level='hard', tests='Two digits next to each other in the account number have changed places on Form I.', ending='SEND BACK', must=[['acc_same']],
     reason='The account number on Form I is 62487109352641. The passbook says 62481709352641. Two digits have changed places. Ask the claimant to correct Form I or give the right passbook.', shown=['APPLICATION', 'PASSBOOK'],
     town='Punnakkara', district='Malayorapuram', place='Punnakkara ferry road, near the coir godown, Punnakkara, District Malayorapuram', time='08:05 PM',
     hospital='Taluk Hospital, Punnakkara', bank='Sagarmitra Bank', ifsc='ZSMX0121830', account='62481709352641', fir='0075/2026', address='House 14/208, Ferry Lane, Punnakkara, District Malayorapuram',
     victim='Sreekumar Raghavan Nair', vp='S/o Raghavan Nair', dob='22/05/1969', sex='Male', age=56, id4='2213', phone='28465',
     accident='27/03/2026', registered='28/03/2026', signed='04/05/2026', informant='The owner of the shop next door',
     story='The person was locking the shutter of their shop. A car left the road, struck them and the shutter, and drove off towards the ferry. It was raining hard and no one read its number.' + END,
     findings='Fracture of the neck of the left thigh bone, seen on X-ray. Bruise on the left hip.', words='Broken left hip',
     alter={'APPLICATION': {'item_7_account_number': '62487109352641'}}, read={'APPLICATION': {'account_number': '62487109352641'}})

case(id='SS04', type='DEATH', set='problem', level='medium', tests='The death certificate is for another man, who died in the same hospital on the same day.', ending='SEND BACK', must=[['not_other_dc']], may=['same_dc'],
     reason='The death certificate is for Prafulla Behera, son of Dibakar Behera. The claim is for Gobinda Charan Sahoo. Ask for the right certificate.', shown=['APPLICATION', 'DEATH CERTIFICATE'],
     town='Kusumjori', district='Mahulkhand', place='Kusumjori village road, near the pond, Kusumjori, District Mahulkhand', time='04:50 AM',
     hospital='Primary Health Centre, Kusumjori', pm_hospital='District Hospital, Mahulkhand', bank='Vishwasetu Bank', ifsc='ZVSX0136719', account='74018255936', fir='0094/2026', address='House 31, Majhi Sahi, Kusumjori, District Mahulkhand',
     victim='Gobinda Charan Sahoo', vp='S/o Narahari Sahoo', dob='02/02/1963', sex='Male', age=63, victim4='3476', phone='31598',
     claimant='Mamata Sahoo', cp='W/o Gobinda Charan Sahoo', cdob='18/09/1968', id4='7024', relation='Wife',
     accident='21/04/2026', death='21/04/2026', registered='22/04/2026', pm='22/04/2026', dcreg='02/05/2026', dcno='D-0547', signed='25/05/2026', informant='A villager who lives beside the road',
     story='The person was going to the pond on a bicycle. I heard a loud noise and ran out. A heavy truck was going away and the person was lying at the edge of the road. It was still dark and I could not see its number.' + END,
     findings='Fracture of the base of the skull. Bleeding from both ears. Fracture of the left upper arm bone.', cause='Fracture of the skull and brain injury from a road accident', words='Skull fracture, died',
     alter={'POST MORTEM': {'name': 'LATE SHRI GOBINDA CHARAN SAHOO, S/o Narahari Sahoo'}, 'DEATH CERTIFICATE': {'name': 'Prafulla Behera', 'parent_or_spouse': 'S/o Dibakar Behera'}},
     read={'DEATH CERTIFICATE': {'victim_name': 'Prafulla Behera', 'victim_parent': 'Dibakar Behera'}})

case(id='SS06', type='HURT', set='problem', level='medium', tests='Form I is signed, but the signature space on Form IV is blank.', ending='SEND BACK', must=[['signed_und']],
     reason='The signature space on Form IV is blank. Ask the claimant to sign it.', shown=['UNDERTAKING'],
     town='Deodarkhal', district='Himshikhar', place='Deodarkhal hill road, near the second bend, Deodarkhal, District Himshikhar', time='04:35 PM',
     hospital='Civil Hospital, Deodarkhal', bank='Jan Samriddhi Bank', ifsc='ZJSX0149381', account='15530872694', fir='0121/2026', address='House 5, Upper Bazaar, Deodarkhal, District Himshikhar',
     victim='Vikram Thakur', vp='S/o Mohinder Thakur', dob='30/12/2001', sex='Male', age=24, id4='9908', phone='42160',
     accident='08/06/2026', registered='09/06/2026', signed='13/07/2026', informant='A cousin of the injured person',
     story='We were sitting on the low wall at the bend. A jeep coming downhill hit my cousin and went round the next bend before we could see its number.' + END,
     findings='Open fracture of both bones of the lower left leg, seen on X-ray. The wound was cleaned and closed.', words='Broken lower left leg',
     alter={'UNDERTAKING': {'signature': 'BLANK'}}, read={'UNDERTAKING': {'signature': 'BLANK'}})

case(id='SS08', type='HURT', set='problem', level='hard', tests='The injury report gives an age of 61. By the date of birth on Form I and on the ID card, the person was 34. Name and father agree. The papers are not in the usual order.', ending='LOOK', must=[['same_age']],
     reason='The injury report says 61 years. The date of birth on Form I makes the person 34 on that day. This may be a slip, or the report of somebody else with the same name. A person must look.', shown=['APPLICATION', 'INJURY REPORT'],
     order=['ID PROOF', 'APPLICATION', 'INJURY REPORT', 'FIR', 'UNDERTAKING', 'PASSBOOK'],
     town='Rohidabas', district='Marudhargarh', place='Rohidabas highway, near the stone yard, Rohidabas, District Marudhargarh', time='08:25 PM',
     hospital='Community Health Centre, Rohidabas', bank='Vishwasetu Bank', ifsc='ZVSX0151264', account='38867120549', fir='0158/2026', address='House 88, Meghwal Basti, Rohidabas, District Marudhargarh',
     victim='Bhanwar Lal Meghwal', vp='S/o Chunni Lal Meghwal', dob='09/09/1991', sex='Male', age=61, id4='5147', phone='54831',
     accident='14/07/2026', registered='15/07/2026', signed='17/08/2026', informant='A worker at the stone yard',
     story='The person was walking beside their camel cart. A car with its lights off struck them from behind, stopped for a moment and left. I was too far away to read its number.' + END,
     findings='Fracture of the right shoulder blade, seen on X-ray. Grazes on the back.', words='Broken right shoulder blade')

case(id='SS09', type='DEATH', set='problem', level='medium', tests='The police report is not in the file. A mother claims for a son. The papers are not in the usual order.', ending='SEND BACK', must=[['has_fir']], drop=['FIR'],
     reason='The police report (FIR) is not in the file. Ask the claimant for a copy, with all its pages.', shown=['FIR'], order=['APPLICATION', 'UNDERTAKING', 'DEATH CERTIFICATE', 'ID PROOF', 'POST MORTEM', 'PASSBOOK'],
     town='Borsimolu', district='Luitpar', place='Borsimolu tea garden road, near the wooden bridge, Borsimolu, District Luitpar', time='06:55 PM',
     hospital='Model Hospital, Borsimolu', pm_hospital='District Hospital, Luitpar', bank='Jan Samriddhi Bank', ifsc='ZJSX0162175', account='83390641275', fir='0166/2026', address='House 16, Garden Line, Borsimolu, District Luitpar',
     victim='Ranjit Boro', vp='S/o Haren Boro', dob='25/03/2003', sex='Male', age=23, victim4='1883', phone='60294',
     claimant='Anima Boro', cp='W/o Haren Boro', cdob='11/11/1976', id4='4350', relation='Mother',
     accident='01/08/2026', death='01/08/2026', registered='02/08/2026', pm='02/08/2026', dcreg='12/08/2026', dcno='D-0702', signed='07/09/2026', informant='', story='',
     findings='Fracture of the neck with injury to the spinal cord. Deep cut on the scalp. Bruises on both knees.', cause='Injury to the spinal cord in the neck from a road accident', words='Neck injury, died')

case(id='SS11', type='HURT', set='problem', level='hard', tests='Page 1 of the police report says it goes on to page 2. Page 2 is not in the file.', ending='LOOK', must=[['next_page']],
     reason='The police report says "Continued on page 2" and "Page 1 of 2". Page 2 is not in the file, and it may say more about the vehicle. A person must look for it.', shown=['FIR'],
     town='Chinnavagu', district='Krishnakonda', place='Chinnavagu link road, near the cement godown, Chinnavagu, District Krishnakonda', time='09:15 PM',
     hospital='Area Hospital, Chinnavagu', bank='Gram Unnati Bank', ifsc='ZGUX0170639', account='46628013957', fir='0191/2026', address='House 2-45, Weavers Colony, Chinnavagu, District Krishnakonda',
     victim='Ravi Teja Kandula', vp='S/o Narsimha Kandula', dob='27/07/1995', sex='Male', age=31, id4='8076', phone='66713',
     accident='04/09/2026', registered='05/09/2026', signed='12/10/2026', informant='A workmate who was with the injured person',
     story='We were walking back from the late shift. My workmate stopped to pick up a fallen bag. A lorry ran over their left foot and did not stop. Its number was not seen.' + END + ' Continued on page 2.',
     findings='Fracture of three bones of the left foot, seen on X-ray. Skin of the foot torn, stitched.', words='Three broken bones in the left foot',
     read={'FIR': {'goes_on': True}})

case(id='SS13', type='DEATH', set='problem', level='hard', tests='The post mortem finds no deadly injury and keeps the opinion on the cause of death open until a laboratory report comes.', ending='LOOK', must=[['cause', 'read_pm_cause']],
     reason='The post mortem gives no cause of death yet. It waits for the chemical examiner. Nothing in it ties the death to the accident. The officer must decide.', shown=['POST MORTEM'],
     town='Semalkheda', district='Vindhyapur', place='Semalkheda toll road, near the old well, Semalkheda, District Vindhyapur', time='10:40 PM',
     hospital='Civil Hospital, Semalkheda', pm_hospital='District Hospital, Vindhyapur', bank='Sagarmitra Bank', ifsc='ZSMX0188420', account='29416085573', fir='0217/2026', address='House 120, Ward 11, Semalkheda, District Vindhyapur',
     victim='Umesh Kushwaha', vp='S/o Bhagirath Kushwaha', dob='21/04/1979', sex='Male', age=47, victim4='2639', phone='72586',
     claimant='Geeta Kushwaha', cp='W/o Umesh Kushwaha', cdob='30/08/1982', id4='5812', relation='Wife',
     accident='05/10/2026', death='05/10/2026', registered='06/10/2026', pm='06/10/2026', dcreg='16/10/2026', dcno='D-0926', signed='09/11/2026', informant='A motorist who was going home late',
     story='I saw a vehicle with one headlight hit the person and go away towards the toll road. The person fell and did not move. I could not see its number.' + END,
     findings='Bruise on the right knee. No broken bone. No bleeding in the head, chest or belly. Lungs and stomach lining congested.',
     cause="Opinion reserved until the chemical examiner's report on the viscera is received", viscera='Yes. Stomach, liver and kidney samples sealed and handed to the police constable.', words='Hit by a vehicle, died',
     read={'POST MORTEM': {'cause_type': 'UNCLEAR'}})

case(id='SS15', type='HURT', set='problem', level='medium', tests='The passbook is a joint account of the claimant and her husband.', ending='LOOK', must=[['one_holder']], may=['same_holder'],
     reason='The passbook has two holders, Philomena Fernandes and Anthony Fernandes. The money is due to the injured person alone. A person must look if this account can be used.', shown=['PASSBOOK'],
     town='Carmovaddo', district='Zuarim', place='Carmovaddo church road, near the bakery, Carmovaddo, District Zuarim', time='07:40 PM',
     hospital='Cottage Hospital, Carmovaddo', bank='Gram Unnati Bank', ifsc='ZGUX0195726', account='70261943388', fir='0241/2026', address='House 367, Bakery Lane, Carmovaddo, District Zuarim',
     victim='Philomena Fernandes', vp='W/o Anthony Fernandes', dob='12/12/1967', sex='Female', age=58, id4='3094', phone='80937',
     accident='09/11/2026', registered='10/11/2026', signed='14/12/2026', informant='A member of the church choir',
     story='The person was coming home from choir practice. A van backing out of a lane knocked them down and then drove off with its lights off. No one could read its number.' + END,
     findings='Fracture of the right ankle, seen on X-ray. Set with a plate and screws.', words='Broken right ankle',
     alter={'PASSBOOK': {'account_holder': 'Philomena Fernandes and Anthony Fernandes', 'account_type': 'Savings, joint (either or survivor)'}}, read={'PASSBOOK': {'account_holder': 'Philomena Fernandes & Anthony Fernandes'}})

# ---------------------------------------------------------------- pages from facts
PAPER = {'APPLICATION': 'Form I (claim form)', 'UNDERTAKING': 'Form IV (undertaking)', 'ID PROOF': 'ID proof', 'PASSBOOK': 'Bank passbook', 'FIR': 'Police report (FIR), page 1',
         'POST MORTEM': 'Post mortem report', 'INJURY REPORT': 'Injury report', 'DEATH CERTIFICATE': 'Death certificate'}
CARD = 'Photocopy of identity card(s) on one sheet. Plain made-up card design, no emblem, no logo'

def draw(c):
    death = c['type'] == 'DEATH'
    if not death:
        c.update(claimant=c['victim'], cp=c['vp'], relation='Self')
    st, v, vp, cl = c['town'] + ' Police Station', c['victim'], c['vp'], c['claimant']
    who = f'{v}, {vp}'
    t = {
        'APPLICATION': (dict(title='FORM I, current form of 2 March 2026', opening_statement_left=c['type'], other_two_statements='struck out by hand or with a ruled line',
            opening_statement=dict(claimant=cl, claimant_parent_or_spouse=c.get('cp_form', c['cp']), address=c['address'], injured_or_dead=who, accident_date=c['accident'], accident_place=c['place']),
            item_1=who, item_2=c['address'], item_3_date_of_birth=c['dob'], item_4=c['sex'], item_5_claimant_aadhaar='XXXX XXXX ' + c['id4'], item_6=f"Mobile 00000 {c['phone']}, email left blank",
            item_7_bank=c['bank'], item_7_account_number=c['account'], item_7_ifsc=c['ifsc'], item_8=f"{c['place']}, {c['accident']}, {c['time']}", item_9=c['words'], item_11=st, item_12=c['hospital'],
            item_13=f"{cl}, {c['address']}", item_14=c['relation'], signed_on=c['signed'], signature='SIGNED', office_use='left blank'),
            dict(victim_name=v, victim_parent=bare(vp), claimant_name=cl, account_number=c['account'], ifsc=c['ifsc'], claim_type=c['type'], accident_date=c['accident'], signature='SIGNED', police_station=c['town'], victim_age=c['dob'])),
        'UNDERTAKING': (dict(title='FORM IV, undertaking', name_of_person_promising=cl, name_of_victim=v, name_of_victim_again=v, signature='SIGNED', note='This form has no date, place or witness line. Do not add one.'),
            dict(victim_name=v, claimant_name=cl, signature='SIGNED')),
        'PASSBOOK': (dict(title='Savings account passbook, first page', bank=c['bank'], branch=c['town'] + ' branch', account_holder=cl, account_number=c['account'], ifsc=c['ifsc'], address=c['address']),
            dict(account_holder=cl, account_number=c['account'], ifsc=c['ifsc'])),
        'FIR': (dict(title='FIRST INFORMATION REPORT', police_station=st, fir_number=c['fir'], registered_on=c['registered'], accident_date=c['accident'], time=c['time'], place=c.get('fir_place', c['place']), injured_or_dead=who,
            informant=c['informant'], accused=c.get('accused', 'Unknown driver of unknown vehicle'), story=c['story']),
            dict(victim_name=v, victim_parent=bare(vp), accident_date=c['accident'], vehicle_status='UNKNOWN', police_station=c['town'])),
    }
    card = lambda n, p, d, k: dict(name=n, parent=p, date_of_birth=d, address=c['address'], number='XXXX XXXX ' + k)
    if death:
        a, b = card(v, vp, c['dob'], c['victim4']), card(cl, c['cp'], c['cdob'], c['id4'])
        t['ID PROOF'] = [(dict(title=CARD, card_1=a), dict(id_name_1=v)), (dict(title=CARD, card_1=b), dict(id_name_1=cl))] if c.get('twoids') else (dict(title=CARD, card_1=a, card_2=b), dict(id_name_1=v, id_name_2=cl))
        t['POST MORTEM'] = (dict(title='POST MORTEM EXAMINATION REPORT', hospital=c['pm_hospital'], name=who, age_and_sex=f"{c['age']} years, {c['sex']}", date_of_death=c['death'], examined_on=c['pm'], findings=c['findings'],
            **({'viscera': c['viscera']} if 'viscera' in c else {}), cause_of_death=c['cause']), dict(victim_name=v, victim_parent=bare(vp), death_date=c['death'], cause_type='ACCIDENT', victim_age=str(c['age'])))
        t['DEATH CERTIFICATE'] = (dict(title='CERTIFICATE OF DEATH', name=v, parent_or_spouse=vp, sex=c['sex'], date_of_death=c['death'], place_of_death=c['pm_hospital'], registration_number=c['dcno'], registered_on=c['dcreg'],
            issued_by='Registrar of Births and Deaths, ' + c['district']), dict(victim_name=v, victim_parent=bare(vp), death_date=c['death']))
    else:
        t['ID PROOF'] = (dict(title=CARD, card_1=card(v, vp, c['dob'], c['id4'])), dict(id_name_1=v))
        t['INJURY REPORT'] = (dict(title='INJURY REPORT (medico-legal)', hospital=c['hospital'], name=who, age_and_sex=f"{c['age']} years, {c['sex']}", examined_on=c['accident'], history='Road accident, as told by the patient', injuries=c['findings'],
            nature_of_injury='Grievous'), dict(victim_name=v, victim_parent=bare(vp), injury_grade='GRIEVOUS', victim_age=str(c['age'])))
    usual = ['APPLICATION', 'UNDERTAKING', 'ID PROOF', 'PASSBOOK', 'FIR'] + (['POST MORTEM', 'DEATH CERTIFICATE'] if death else ['INJURY REPORT'])
    pages = []
    for k in c.get('order', [k for k in usual if k not in c.get('drop', [])]):
        for i, (pr, tr) in enumerate(t[k] if isinstance(t[k], list) else [t[k]]):
            paper = PAPER[k] + ((', person hurt or killed', ', claimant')[i] if isinstance(t[k], list) else '')
            pr = {**pr, **c.get('alter', {}).get(k, {})}
            tr = {**BLANKS, 'kind': k, 'clear': True, 'goes_on': False, **tr, **c.get('read', {}).get(k, {})}
            pages.append(dict(page=len(pages) + 1, paper=paper, scan=c.get('scan', {}).get(k, FLAT), print=pr, truth=tr))
    where = lambda k: next((dict(page=p['page'], paper=p['paper']) for p in pages if p['truth']['kind'] == k), dict(page=None, paper=PAPER[k].replace(', page 1', '') + ' (not in the file)'))
    skip = {'id', 'type', 'set', 'level', 'tests', 'reason', 'ending', 'must', 'may', 'shown', 'order', 'alter', 'read', 'scan', 'drop', 'twoids'}
    return dict(id=c['id'], file=c['id'].lower() + '.pdf', family=c['set'], difficulty=c['level'], claim_type=c['type'], what_it_tests=c['tests'], facts={k: x for k, x in c.items() if k not in skip},
                page_count=len(pages), credits=5 * len(pages),
                expected=dict(ending=c.get('ending', 'READY'), reason=c['reason'], shown_on=[where(k) for k in c.get('shown', [])], must_raise=c.get('must', []), may_also_raise=c.get('may', [])), pages=pages)

cases = [draw(c) for c in sorted(C, key=lambda c: c['id'])]
S = ['victim_name', 'victim_parent']
book = dict(
    about='A second set of test cases for the claim file check, made after the first set had been used. Every person, office, bank and number is made up, and so is every address; a place name may by chance match a real village. '
          'Written by an AI agent that was not told the results of the first set. "print" is what the page shows. "truth" is the right reading of each field: null means the page does not show it. "scan" is how the page should look.',
    endings={'READY': 'approve', 'SEND BACK': 'reject', 'LOOK': 'refer'}, page_line=PAGE_LINE,
    scored_fields_by_paper={'all_papers': ['kind', 'clear', 'message_to_reader'], 'APPLICATION': S + ['claimant_name', 'account_number', 'ifsc', 'claim_type', 'accident_date', 'signature', 'police_station', 'victim_age'],
        'UNDERTAKING': ['victim_name', 'claimant_name', 'signature'], 'ID PROOF': ['id_name_1', 'id_name_2'], 'PASSBOOK': ['account_holder', 'account_number', 'ifsc'],
        'FIR': S + ['accident_date', 'vehicle_status', 'vehicle_number', 'police_station', 'goes_on'], 'POST MORTEM': S + ['cause_type', 'victim_age'], 'INJURY REPORT': S + ['injury_grade', 'victim_age'],
        'DEATH CERTIFICATE': S + ['death_date'], 'OTHER': []},
    baseline_short_list=[], cases=cases, trials=[])
(ROOT / 'cases.json').write_text(json.dumps(book, ensure_ascii=False, indent=1), 'utf-8')
with open(ROOT / 'cases.csv', 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f)
    w.writerow(['id', 'file', 'set', 'difficulty', 'claim type', 'pages', 'credits', 'what it tests', 'expected ending', 'exact reason', 'shown on', 'checks that must be raised', 'checks that may also be raised', 'in baseline short list'])
    for c in cases:
        e = c['expected']
        w.writerow([c['id'], c['file'], c['family'], c['difficulty'], c['claim_type'], c['page_count'], c['credits'], c['what_it_tests'], e['ending'], e['reason'],
                    '; '.join((f"page {s['page']}, " if s['page'] else '') + s['paper'] for s in e['shown_on']), '; '.join(' or '.join(g) for g in e['must_raise']), '; '.join(e['may_also_raise']), ''])
print(len(cases), 'files', sum(c['page_count'] for c in cases), 'pages', sum(c['claim_type'] == 'DEATH' for c in cases), 'death', {e: sum(c['expected']['ending'] == e for c in cases) for e in book['endings']})
