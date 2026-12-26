# Data sources

AinBondhu uses three kinds of data: the law (official text), app configuration and made-up sample cases. It stores no user data.

## 1. The law: official text of 51 laws

**Source:** Laws of Bangladesh, the official website of the Legislative and Parliamentary Affairs Division, Government of Bangladesh: [bdlaws.minlaw.gov.bd](http://bdlaws.minlaw.gov.bd). The text is the official Bangla or English text as published there, including amendments incorporated by the site.

**Extracted:** 23 December 2026. Each file in `data/source/acts/` holds its own download time.

| Law | Sections loaded | Topics |
|---|---|---|
| [Premises Rent Control Act 1991](http://bdlaws.minlaw.gov.bd/act-details-748.html) | 36 | House rent dispute |
| [Consumer Rights Protection Act 2009](http://bdlaws.minlaw.gov.bd/act-details-1014.html) | 82 | Consumer complaint |
| [Bangladesh Labour Act 2006](http://bdlaws.minlaw.gov.bd/act-details-952.html) | 368 | Unpaid wages, Losing a job, Maternity leave and pay, Injury at work |
| [Rent Receipt Ordinance 1959](http://bdlaws.minlaw.gov.bd/act-details-292.html) | 2 | None: in the library only |
| [Food Safety Act 2013](http://bdlaws.minlaw.gov.bd/act-details-1127.html) | 90 | Consumer complaint |
| [Legal Aid Services Act 2000](http://bdlaws.minlaw.gov.bd/act-details-834.html) | 40 | Free legal aid and mediation |
| [Legal Aid Services (Amendment) Act 2026](http://bdlaws.minlaw.gov.bd/act-details-1674.html) | 2 | Free legal aid and mediation |
| [Divorce Act 1869](http://bdlaws.minlaw.gov.bd/act-details-20.html) | 63 | Marriage, divorce and maintenance |
| [Special Marriage Act 1872](http://bdlaws.minlaw.gov.bd/act-details-25.html) | 27 | Marriage, divorce and maintenance |
| [Christian Marriage Act 1872](http://bdlaws.minlaw.gov.bd/act-details-27.html) | 88 | Marriage, divorce and maintenance |
| [Guardians and Wards Act 1890](http://bdlaws.minlaw.gov.bd/act-details-64.html) | 55 | Marriage, divorce and maintenance |
| [Dissolution of Muslim Marriages Act 1939](http://bdlaws.minlaw.gov.bd/act-details-180.html) | 5 | Marriage, divorce and maintenance |
| [Muslim Family Laws Ordinance 1961](http://bdlaws.minlaw.gov.bd/act-details-305.html) | 14 | Marriage, divorce and maintenance, Inheritance |
| [Muslim Marriages and Divorces (Registration) Act 1974](http://bdlaws.minlaw.gov.bd/act-details-476.html) | 18 | Marriage, divorce and maintenance |
| [Women and Children Repression Prevention Act 2000](http://bdlaws.minlaw.gov.bd/act-details-835.html) | 43 | Dowry, Violence and abuse |
| [Acid Offences Prevention Act 2002](http://bdlaws.minlaw.gov.bd/act-details-883.html) | 30 | Violence and abuse |
| [Domestic Violence (Prevention and Protection) Act 2010](http://bdlaws.minlaw.gov.bd/act-details-1063.html) | 37 | Violence and abuse |
| [Hindu Marriage Registration Act 2012](http://bdlaws.minlaw.gov.bd/act-details-1105.html) | 15 | Marriage, divorce and maintenance |
| [Children Act 2013](http://bdlaws.minlaw.gov.bd/act-details-1119.html) | 100 | Violence and abuse |
| [Parents' Maintenance Act 2013](http://bdlaws.minlaw.gov.bd/act-details-1132.html) | 9 | Marriage, divorce and maintenance |
| [Child Marriage Restraint Act 2017](http://bdlaws.minlaw.gov.bd/act-details-1207.html) | 22 | Child marriage |
| [Dowry Prohibition Act 2018](http://bdlaws.minlaw.gov.bd/act-details-1256.html) | 11 | Dowry |
| [Family Courts Act 2023](http://bdlaws.minlaw.gov.bd/act-details-1444.html) | 31 | Marriage, divorce and maintenance |
| [Specific Relief Act 1877](http://bdlaws.minlaw.gov.bd/act-details-36.html) | 52 | Land taken or disputed, Buying or selling land or a flat |
| [Transfer of Property Act 1882](http://bdlaws.minlaw.gov.bd/act-details-48.html) | 154 | Buying or selling land or a flat |
| [Registration Act 1908](http://bdlaws.minlaw.gov.bd/act-details-90.html) | 115 | Buying or selling land or a flat |
| [Succession Act 1925](http://bdlaws.minlaw.gov.bd/act-details-138.html) | 393 | Inheritance |
| [Non-Agricultural Tenancy Act 1949](http://bdlaws.minlaw.gov.bd/act-details-232.html) | 58 | Land taken or disputed |
| [State Acquisition and Tenancy Act 1950](http://bdlaws.minlaw.gov.bd/act-details-241.html) | 205 | Land taken or disputed, Inheritance |
| [Real Estate Development and Management Act 2010](http://bdlaws.minlaw.gov.bd/act-details-1055.html) | 39 | Buying or selling land or a flat |
| [Acquisition and Requisition of Immovable Property Act 2017](http://bdlaws.minlaw.gov.bd/act-details-1220.html) | 51 | Land taken or disputed |
| [Land Crime Prevention and Remedy Act 2023](http://bdlaws.minlaw.gov.bd/act-details-1454.html) | 27 | Land taken or disputed |
| [Penal Code 1860](http://bdlaws.minlaw.gov.bd/act-details-11.html) | 559 | Reporting a crime |
| [Code of Criminal Procedure 1898](http://bdlaws.minlaw.gov.bd/act-details-75.html) | 511 | Arrest and rights of the accused, Reporting a crime |
| [Constitution of the People's Republic of Bangladesh 1972](http://bdlaws.minlaw.gov.bd/act-details-957.html) | 167 | Arrest and rights of the accused |
| [Narcotics Control Act 2018](http://bdlaws.minlaw.gov.bd/act-details-1276.html) | 78 | Arrest and rights of the accused |
| [Contract Act 1872](http://bdlaws.minlaw.gov.bd/act-details-26.html) | 195 | Money, cheques and contracts |
| [Negotiable Instruments Act 1881](http://bdlaws.minlaw.gov.bd/act-details-46.html) | 171 | Money, cheques and contracts |
| [Code of Civil Procedure 1908](http://bdlaws.minlaw.gov.bd/act-details-86.html) | 165 | Money, cheques and contracts |
| [Limitation Act 1908](http://bdlaws.minlaw.gov.bd/act-details-88.html) | 29 | Money, cheques and contracts |
| [Money Loan Court Act 2003](http://bdlaws.minlaw.gov.bd/act-details-901.html) | 60 | Money, cheques and contracts |
| [Pornography Control Act 2012](http://bdlaws.minlaw.gov.bd/act-details-1091.html) | 15 | Online abuse and blackmail |
| [Personal Data Protection Act 2026](http://bdlaws.minlaw.gov.bd/act-details-1692.html) | 45 | Personal data and privacy |
| [Cyber Protection Act 2026](http://bdlaws.minlaw.gov.bd/act-details-1710.html) | 51 | Online abuse and blackmail |
| [Births and Deaths Registration Act 2004](http://bdlaws.minlaw.gov.bd/act-details-921.html) | 26 | Birth and death registration |
| [Village Courts Act 2006](http://bdlaws.minlaw.gov.bd/act-details-938.html) | 26 | Village court |
| [Right to Information Act 2009](http://bdlaws.minlaw.gov.bd/act-details-1011.html) | 37 | Right to information |
| [Rights and Protection of Persons with Disabilities Act 2013](http://bdlaws.minlaw.gov.bd/act-details-1126.html) | 44 | Rights of people with disabilities |
| [Overseas Employment and Migrants Act 2013](http://bdlaws.minlaw.gov.bd/act-details-1131.html) | 53 | Working abroad |
| [Road Transport Act 2018](http://bdlaws.minlaw.gov.bd/act-details-1262.html) | 126 | Road accidents |
| [Prevention and Suppression of Human Trafficking and Migrant Smuggling Act 2026](http://bdlaws.minlaw.gov.bd/act-details-1684.html) | 66 | Human trafficking |

Total: **4706 sections** from 51 laws, for 26 topics. 0 have been checked by a person. Choices that a person must approve are in [review-queue.md](review-queue.md).

All sections of a law are loaded, but only a few are key sections that the AI always gets for a topic. Some parts are not on the official pages that were loaded, so they are not in the library: the schedules of the Labour Act, the Limitation Act (the list of time limits) and the Village Courts Act (the list of cases), and the Orders of the Code of Civil Procedure.

### How it was collected and processed

1. `scripts/fetch-bdlaws.js` saved each official page to `data/source/acts/<id>.json`. The earlier browser copy, `data/source/bdlaws-official-bangla.json`, is no longer read.
2. `scripts/import-bdlaws.js` turns those files into one file per law in `data/laws/`, plus an index. Anyone can re-run it and get the same result. It:
   - loads the sections listed above;
   - removes footnote reference numbers that the website places before amended text (for example `158[`), keeping the brackets that mark amendments;
   - corrects a fixed list of known font-conversion errors that appear on the website itself, for example `ৰ` written for `ক্ষ` (`ৰতি` for `ক্ষতি`), `বিরম্নদ্ধে` for `বিরুদ্ধে` and `দরখাসত্দ` for `দরখাস্ত`. Each section records how many corrections were made;
   - keeps any team verification already recorded when it is re-run.

### Downloading more laws

`scripts/fetch-bdlaws.js` downloads laws from the same website for later phases. Nothing it saves is used by the app until it is imported.

| File | Content |
|---|---|
| `data/source/laws-list.json` | Every law on the official index: id, title, year, whether it is marked repealed, whether it only amends another law |
| `data/source/topic-laws.json` | Which laws belong to each planned topic. Chosen by the team, not by the website |
| `data/source/acts/<id>.json` | One law as published: headings, chapters, text, address, download time, encoding, and the SHA-256 hash of the page |
| `data/source/download-log.json` | Laws that could not be downloaded, and why |
| [import-report.md](import-report.md) | What was downloaded, what failed, and gaps in section numbers for a person to check |

The website sends UTF-16 text and is slow. The tool waits at least 3 seconds between pages, allows 180 seconds for each, tries twice more after a failure, and stops completely if the site answers 403 or 429. A page is saved only if it is complete and its title matches the official list.

**Terms of use:** on 23 December 2026 the website had no robots.txt file, and its home page linked to no terms of use. It carries the notice "Copyright © 2019, Legislative and Parliamentary Affairs Division". Asking that office before downloading every law would be the careful choice.

### What each section record holds

| Field | Meaning |
|---|---|
| `id` | For example `prca-1991-s10` (Act code, year, section) |
| `act_name`, `act_name_bn`, `year`, `section`, `heading`, `chapter` | Identification |
| `text_bn` | The official Bangla text of the section |
| `text_en` | The official text when a law is published in English. Empty for the Bangla laws; the AI explains them in English |
| `lang`, `act_id` | The language of the official text (`bn` or `en`), and the law's number on the official website |
| `unit` | Only when the entry is not a section: `article`, `preamble` or `schedule` |
| `source_url`, `source_type`, `source_note` | Where it came from and what processing was applied |
| `verified_by`, `verified_on` | Filled in when a team member has checked the section against the official page |
| `issue_types`, `core` | Which topics it serves; the topics for which Retrieval always includes it |
| `time_limit_en`, `time_limit_bn` | A plain-language summary of a time limit in the section (40 sections) |
| `time_limit_checked` | `false` until a person has checked the summary; the app says so |
| `amended_by` | The law that changed something this section depends on, when the new text is not on the page |

### Time limits

These summaries were written for the app from the official text, and are marked `time_limit_is_summary`.

| Section | Time limit |
|---|---|
| Premises Rent Control Act, section 29 | Complaints about offences under sections 23, 25, 26 or 27 cannot be brought more than six months after the offence (section 29). |
| Consumer Rights Protection Act, section 60 | A complaint must be made to the Director General or an authorised officer within 30 days of the cause of action (section 60). |
| Bangladesh Labour Act, section 30 | All final dues must be paid within thirty working days after the job ends (section 30). |
| Bangladesh Labour Act, section 33 | A complaint about losing a job must be sent to the employer in writing within thirty days of learning of the cause. If the employer does not decide, or the worker disagrees, the complaint must go to the Labour Court within thirty days after that (section 33). |
| Bangladesh Labour Act, section 47 | If the employer was not told before the birth, notice must be given within seven days after it. Where payment depends on proof of the birth, the proof must be given within three months of the birth (section 47). |
| Bangladesh Labour Act, section 123 | Wages must be paid within seven working days after the end of the wage period, and within thirty working days after the job ends (section 123). |
| Bangladesh Labour Act, section 132 | An application to the Labour Court for unpaid or deducted wages must be made within twelve months of the date the wages were due or deducted, unless the court accepts a reason for the delay (section 132). |
| Bangladesh Labour Act, section 157 | Notice of a work accident must be given as soon as possible, and the claim must be made within two years of the accident or the death. The Labour Court can accept a late claim if there was a sufficient reason (section 157). |
| Food Safety Act, section 66 | A person who files a case in the Food Court must do so within 30 days of the cause of action (section 66). |
| Legal Aid Services Act, section 16 | If an application for legal aid is refused, an appeal to the Director General must be made within 60 days of the decision (section 16). |
| Muslim Marriages and Divorces (Registration) Act, section 5 | If someone other than the Nikah Registrar performed the marriage, the bridegroom must report it to the Registrar within thirty days (section 5). |
| Muslim Marriages and Divorces (Registration) Act, section 6 | If the Nikah Registrar refuses to register a divorce, an appeal to the Registrar can be made within thirty days of the refusal (section 6). |
| Child Marriage Restraint Act, section 18 | A complaint about a child marriage offence must be made within two years of the offence (section 18). |
| Registration Act, section 17A | A contract for the sale of land must be presented for registration within sixty days of signing (section 17A). |
| Registration Act, section 23 | Most documents must be presented for registration within three months of signing (section 23). Sections 24 to 26 have exceptions. |
| Registration Act, section 72 | An appeal to the Registrar against a refusal to register must be made within thirty days of the order (section 72). |
| Registration Act, section 77 | If the Registrar also refuses, a suit can be filed in the Civil Court within thirty days of that order (section 77). |
| State Acquisition and Tenancy Act, section 96 | A co-sharer who wants to buy a share sold to an outsider must apply to the Court within two months of the notice, or of learning about the sale if there was no notice (section 96). The section also has a final limit of three years. |
| Acquisition and Requisition of Immovable Property Act, section 5 | An objection to the acquisition must reach the Deputy Commissioner within 15 working days of the section 4 notice (section 5). |
| Acquisition and Requisition of Immovable Property Act, section 30 | Someone who does not accept the compensation award can apply to the Arbitrator within 45 working days of the notice of the award (section 30). |
| Code of Criminal Procedure, section 61 | Police cannot hold a person arrested without a warrant for more than twenty-four hours without a Magistrate's order. Travel time to the court is not counted (section 61). |
| Code of Criminal Procedure, section 173B | An investigation must be completed within sixty working days of the information about the offence. A Magistrate can extend this (section 173B). |
| Negotiable Instruments Act, section 138 | After the bank returns a cheque unpaid, written notice must be given to the person who wrote it within thirty days of the bank's information. That person then has thirty days from receiving the notice to pay (section 138). |
| Negotiable Instruments Act, section 141 | The complaint to the court must be made within one month of the date the time to pay ran out (section 141). |
| Money Loan Court Act, section 19 | A borrower can ask to set aside a decree made in their absence within 30 days of the decree or of learning about it (section 19). A deposit is also needed. |
| Money Loan Court Act, section 41 | An appeal must be made within 60 days to the High Court Division if the decree is above 50 lakh taka, or within 30 days to the District Judge if it is 50 lakh taka or less (section 41). |
| Personal Data Protection Act, section 23 | Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 23 has started. |
| Personal Data Protection Act, section 31 | Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 31 has started. |
| Personal Data Protection Act, section 32 | Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 32 has started. |
| Personal Data Protection Act, section 33 | Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 33 has started. |
| Personal Data Protection Act, section 34 | Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 34 has started. |
| Personal Data Protection Act, section 35 | Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 35 has started. |
| Births and Deaths Registration Act, section 8 | A birth or a death must be reported to the registrar within 45 days (section 8). Later registration is still possible under section 13. |
| Births and Deaths Registration Act, section 20 | An appeal against the registrar's order must be made within 30 days of the order (section 20). |
| Village Courts Act, section 6ক | Apply to the Union Parishad Chairman within 30 days of the offence for criminal matters, or within 60 days for civil matters. The 60 days do not apply to getting back possession of land (section 6A). |
| Village Courts Act, section 8 | If the decision was made by three votes to two, an appeal can be made within thirty days (section 8). |
| Right to Information Act, section 9 | The officer must give the information within 20 working days, or 30 working days if more than one office is involved (section 9). |
| Right to Information Act, section 24 | An appeal must be made within 30 days after the time to answer runs out, or after the decision (section 24). |
| Right to Information Act, section 25 | A complaint about an appeal goes to the Information Commission within 30 days of the decision or of the time for it running out (section 25). |
| Overseas Employment and Migrants Act, section 41 | After a complaint, the investigation must be finished within 30 working days. If the complaint is proved, it can be settled within 3 months after that (section 41). |

### Verification status

Every section currently shows **"Official text · team check pending"**. The text comes from the official source, but it was copied automatically and lightly corrected, so a team member still needs to compare each section with the official page and record their name and date.

### Use and licence

The Acts are laws of Bangladesh published by the Government on its official website. AinBondhu shows them with a link to the official page for each section. The app's code is released under the MIT licence (see `package.json`); that licence does not cover the text of the law.

## 2. App configuration

| File | Content | Source |
|---|---|---|
| `data/issue-types.json` | The 26 topics: English and Bangla labels, laws, core sections and evidence checklists. `draft_type` decides who the draft is addressed to, and `pre_case_mediation` lists the sections behind the mediation notice. `safety` marks the topics where helplines come first and nothing is saved automatically, `helplines` lists the numbers, and `personal_laws` lists the laws that depend on religion | Written by the team |
| `data/search-words/` (word lists) | English and Banglish words (for example "advance", "beton", "salami") and everyday Bangla words (for example বেতন, রসিদ) mapped to the terms used in the Acts (মজুরী, রশিদ) | Written by the team |

## 3. Sample cases

`data/samples.json` holds seven cases, one per topic. **All names, addresses, amounts and documents are made up.** Each sample includes a made-up document (for example a rental agreement or a termination letter), answers to the clarifying questions, and prepared outputs in English and Bangla for every AI agent, used in demo mode (see [simulation_engine.md](simulation_engine.md)).

The rent sample includes one deliberately false citation (a "section 50" that does not exist) to show the Verifier removing it. The prepared output is labelled to say so.

## 4. Impact dashboard

The numbers on the Impact page (128 cases, 4.3 out of 5 and so on) are **demo data**, labelled as such on the page. They will be replaced with real pilot numbers. The only real numbers on that page are the ratings given in the current browser session.

## 5. Photo on the first screen

The sign-in screen shows a photo of a small gold balance scale by [Elena Mozhvilo](https://unsplash.com/@miracleday), from [Unsplash](https://unsplash.com/photos/small-gold-balance-scale-on-colorful-wood-j06gLuKK0GM), free to use under the Unsplash License. It is loaded from Unsplash's image server and credited on the screen.

## 5a. National helplines

The Find help page and the answers for family, violence, land and police topics list four free national helplines, checked on 19 November 2026 against news and NGO sources (The Daily Star, BRAC's toolkit on violence against women and children):

| Number | Service |
|---|---|
| 999 | National emergency service: police, fire service and ambulance |
| 109 | National helpline for violence against women and children (Ministry of Women and Children Affairs) |
| 1098 | Child helpline |
| 16699 | Government free legal aid helpline (changed from 16430; checked 26 Dec 2026 on the official site, nlaso.gov.bd) |
| 16121 | Consumer complaints hotline "Bhokta Batayan" of the Directorate of National Consumer Rights Protection (checked 25 Dec 2026: DNCRP launch reported by The Daily Star; Bangla Tribune guide to the DNCRP complaint portal) |
| 16357 | Toll-free labour helpline of the Department of Inspection for Factories and Establishments (checked 25 Dec 2026 on DIFE's official district portal, dife.coxsbazar.gov.bd, which lists it for unpaid wages, accident compensation, maternity benefits and unlawful termination) |

These are the only phone numbers in the app. A test (`test/procedures.test.js`) fails if any other helpline-style number appears in the where-to-go steps. Other providers on the Find help page remain placeholders until verified.

## 5b. Where to go next (data/procedures.json)

For each of the 26 topics, the result page shows "Where to go next": 1 to 3 steps and the offices to contact. Each step names the section(s) of the statute library it comes from (for example, a wage claim goes to the Labour Court within 12 months, Labour Act section 132), and the page links each section to its official source. The rules:

- A step may only say what its cited section says. Time limits written in a step are checked by a test against the cited section's official text.
- Offices are named from the law (Labour Court, House Rent Controller, Family Court, Executive Magistrate and so on). Phone numbers and websites appear only for the six checked helplines above and for official .gov.bd websites.
- Steps never predict what an office or court will decide.
- The Memo agent receives the steps for the case's topic and is told to base its next steps on them, without adding offices, numbers or time limits that are not in them.
- Steps were written by Claude from the official law text on 25 Dec 2026 and are marked as such; like the law sections, they are waiting for a check by a lawyer or law student.

## 6. User data

- **Nothing is stored on the server.** There is no database. Signing in is optional and in demo mode (no SMS is sent); a signed-in user's saved cases and phone number stay in their own browser on their own device.
- A user's text and document are sent to the server only to produce their result and are not saved or logged by AinBondhu.
- In live mode the text and document are processed by the Google Gemini API. The About page tells users this, and asks them not to upload anything they are not comfortable sharing.
- The public demo should use only the made-up sample cases or other made-up or anonymised data.

## 7. AI models

Google Gemini, called from the server through Google's API. The order of models is `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.7-flash`, `gemini-3.6-flash` (configurable). No model was trained or fine-tuned. The models receive only the case and, at most, 7 retrieved sections of law per step.
