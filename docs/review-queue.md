# Review queue

Choices made while adding laws that **a person must approve**. Nothing here has been checked by a person yet. Compare each item with the official page before you approve it.

To record a check of a section, fill in `verified_by` and `verified_on` for it in `data/laws/<law id>.json`. To record a check of a time limit, set `time_limit_checked` to `true` there. Then run `node scripts/import-bdlaws.js`; it keeps both.

## Group A: rent, work, consumer, free legal aid (23 December 2026)

### Key sections

Key ("core") sections are always given to the AI for their topic. The other sections are found by search.

| Topic | Section | Why it is a key section |
|---|---|---|
| Losing a job | [Labour Act 24](https://bdlaws.minlaw.gov.bd/act-details-952.html) | Written charge, time to reply and hearing before a punishment |
| Losing a job | Labour Act 26 | Notice, pay in place of notice, and compensation when the employer ends the job |
| Losing a job | Labour Act 33 | How and when to complain |
| Maternity | Labour Act 46 | Who gets the benefit, and for how long |
| Maternity | Labour Act 47 | Notice, 120 days of leave, and when the benefit is paid |
| Maternity | Labour Act 50 | Protection when the job is ended around the birth |
| Injury at work | Labour Act 150 | When the employer must pay, and the exceptions |
| Injury at work | Labour Act 157 | Notice of the accident and the time limit for a claim |
| Injury at work | Labour Act 165 | An agreement to give up compensation |
| Free legal aid | [Legal Aid Services Act 2](https://bdlaws.minlaw.gov.bd/act-details-834.html) | What legal aid includes and who it is for |
| Free legal aid | Legal Aid Services Act 16 | How to apply, and how to appeal a refusal |

The key sections for rent (10, 13, 29), wages (123, 132) and consumer (60, 76) have not changed.

### Time limits

The app shows each of these as "summary by the app, not yet checked by the team".

| Section | Summary to check |
|---|---|
| Rent Control Act 29 | Complaints under sections 23, 25, 26 or 27: six months from the offence |
| Consumer Rights Protection Act 60 | Complaint: 30 days from the cause |
| Labour Act 30 | Final dues: thirty working days after the job ends |
| Labour Act 123 | Wages: seven working days after the wage period, thirty working days after the job ends |
| Labour Act 132 | Claim for unpaid or deducted wages: twelve months |
| Labour Act 33 (new) | Written complaint to the employer: thirty days from learning of the cause. Then the Labour Court: thirty days |
| Labour Act 47 (new) | Notice after the birth: seven days. Proof of the birth: three months |
| Labour Act 157 (new) | Injury claim: two years, with an exception for a sufficient reason |
| Food Safety Act 66 (new) | A person's own case in the Food Court: 30 days from the cause |
| Legal Aid Services Act 16 (new) | Appeal against a refusal: 60 days from the decision |

### Questions for a lawyer

1. **Labour Act schedules.** The page of the Act shows no schedules. The 2026 Amendment Act (1672, sections 90 to 92) replaced the First, Second and Third Schedules. Sections 82, 83, 150 and 151 depend on them, so the app marks those as "recently amended, check the latest text". The Fifth Schedule, which sets the compensation amounts, is also not in the library, so the app cannot state an amount.
2. **Amendments that are already included.** By comparing the text, the new wording of the 2026 Labour amendment (apart from those schedules) and of the 2026 Legal Aid amendment was found on the pages of the main Acts. Only passages of 40 characters or more were compared, so please spot-check a few.
3. **Mandatory mediation.** For rent disputes the app says that mediation "may be required" first, and shows section 21খ, the schedule (Amendment Act 1674, section 34) and the commencement rule (section 1). Which areas has the government named?
4. **Rent Receipt Ordinance 1959 (292).** Section 2 punishes backdated rent receipts. It appeared for ordinary "no receipt" questions, where it does not fit, and it carries a prison term. It can be read in the library, but the AI does not use it. Is that right?
5. **Legal Aid Amendment Act 2026 (1674).** Only sections 1 and 34 are loaded, because the page of the main Act already has the rest.
6. **English names.** The Bangla laws have no English title on their pages. "Food Safety Act", "Legal Aid Services Act" and "Legal Aid Services (Amendment) Act" are our translations. The Bangla name of law 292 is its English title in Bangla letters.
7. **Removed sections.** Labour Act 184 and Legal Aid Services Act 23 are shown as omitted on the official pages. Labour Act 253 to 262 are missing there too.

### Sample cases

Four made-up cases were added (losing a job, maternity, injury at work, legal aid). Their prepared answers explain the law in simple words in English and Bangla, so a person should read them against the sections they cite.

### Search gaps

Of 37 test questions with a known right section, 35 found it. Two did not: a Bangla question about the amount of compensation after a death (Labour Act 151), and a Banglish question that asks about adulterated food and where to complain together (Food Safety Act 25). Both still found related sections.
