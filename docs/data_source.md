# Data sources

AinBondhu uses three kinds of data: the law (official text), app configuration and made-up sample cases. It stores no user data.

## 1. The law: official text of seven laws

**Source:** Laws of Bangladesh, the official website of the Legislative and Parliamentary Affairs Division, Government of Bangladesh: [bdlaws.minlaw.gov.bd](http://bdlaws.minlaw.gov.bd). The text is the official Bangla text as published there, including amendments incorporated by the site.

**Extracted:** 23 December 2026. Each file in `data/source/acts/` holds its own download time.

| Law | Sections loaded | Topic |
|---|---|---|
| [Premises Rent Control Act 1991](http://bdlaws.minlaw.gov.bd/act-details-748.html) | 36 | House rent |
| [Rent Receipt Ordinance 1959](http://bdlaws.minlaw.gov.bd/act-details-292.html) | 2 | None: in the library only |
| [Bangladesh Labour Act 2006](http://bdlaws.minlaw.gov.bd/act-details-952.html) | 368 | Unpaid wages, losing a job, maternity, injury at work |
| [Consumer Rights Protection Act 2009](http://bdlaws.minlaw.gov.bd/act-details-1014.html) | 82 | Consumer |
| [Food Safety Act 2013](http://bdlaws.minlaw.gov.bd/act-details-1127.html) | 90 | Consumer |
| [Legal Aid Services Act 2000](http://bdlaws.minlaw.gov.bd/act-details-834.html) | 40 | Free legal aid |
| [Legal Aid Services (Amendment) Act 2026](http://bdlaws.minlaw.gov.bd/act-details-1674.html) | 2: sections 1 and 34 (commencement, mediation schedule) | Free legal aid; mediation notice for rent |

Total: **620 sections**. Choices that a person must approve are in [review-queue.md](review-queue.md).

All sections of a law are loaded, but only a few are key sections that the AI always gets for a topic. The schedules of the Labour Act are not on the official page, so they are not in the library.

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
| `time_limit_en`, `time_limit_bn` | A plain-language summary of a time limit in the section (10 sections) |
| `time_limit_checked` | `false` until a person has checked the summary; the app says so |
| `amended_by` | The law that changed something this section depends on, when the new text is not on the page |

### Time limits

These summaries were written for the app from the official text, and are marked `time_limit_is_summary`.

| Section | Time limit |
|---|---|
| Labour Act, section 123 | Wages within 7 working days after the wage period; within 30 working days after the job ends |
| Labour Act, section 30 | Final dues within 30 working days after the job ends |
| Labour Act, section 132 | Labour Court application within 12 months of the wages being due or deducted |
| Consumer Act, section 60 | Complaint within 30 days of the cause of action |
| Rent Act, section 29 | Complaints about offences under sections 23, 25, 26 or 27 within 6 months |
| Labour Act, section 33 | Complaint to the employer within 30 days of learning of the cause, then the Labour Court within 30 days |
| Labour Act, section 47 | Notice within 7 days after the birth; proof of the birth within 3 months |
| Labour Act, section 157 | Injury claim within 2 years |
| Food Safety Act, section 66 | Case in the Food Court within 30 days of the cause |
| Legal Aid Services Act, section 16 | Appeal against a refusal within 60 days |

### Verification status

Every section currently shows **"Official text · team check pending"**. The text comes from the official source, but it was copied automatically and lightly corrected, so a team member still needs to compare each section with the official page and record their name and date.

### Use and licence

The Acts are laws of Bangladesh published by the Government on its official website. AinBondhu shows them with a link to the official page for each section. The app's code is released under the MIT licence (see `package.json`); that licence does not cover the text of the law.

## 2. App configuration

| File | Content | Source |
|---|---|---|
| `data/issue-types.json` | The seven topics: English and Bangla labels, laws, core sections and evidence checklists. `draft_type` decides who the draft is addressed to, and `pre_case_mediation` lists the sections behind the mediation notice. `helplines` and `safety` are not used yet | Written by the team |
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
| 16430 | Government free legal aid helpline |

These are the only real contact details in the app. Other providers on the Find help page remain placeholders until verified.

## 6. User data

- **Nothing is stored on the server.** There is no database. Signing in is optional and in demo mode (no SMS is sent); a signed-in user's saved cases and phone number stay in their own browser on their own device.
- A user's text and document are sent to the server only to produce their result and are not saved or logged by AinBondhu.
- In live mode the text and document are processed by the Google Gemini API. The About page tells users this, and asks them not to upload anything they are not comfortable sharing.
- The public demo should use only the made-up sample cases or other made-up or anonymised data.

## 7. AI models

Google Gemini, called from the server through Google's API. The order of models is `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.7-flash`, `gemini-3.6-flash` (configurable). No model was trained or fine-tuned. The models receive only the case and, at most, 7 retrieved sections of law per step.
