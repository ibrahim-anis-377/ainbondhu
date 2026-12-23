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

## Group B: family, and safety at home (23 December 2026)

### Key sections

| Topic | Section | Why it is a key section |
|---|---|---|
| Marriage, divorce and maintenance | [Family Courts Act 5](https://bdlaws.minlaw.gov.bd/act-details-1444.html) | Which cases the Family Court decides |
| Marriage, divorce and maintenance (Muslim law only) | [Muslim Family Laws Ordinance 7](https://bdlaws.minlaw.gov.bd/act-details-305.html) | Notice of talaq and the ninety days |
| Marriage, divorce and maintenance (Muslim law only) | Muslim Family Laws Ordinance 9 | Maintenance through the Chairman |
| Dowry | [Dowry Prohibition Act 3](https://bdlaws.minlaw.gov.bd/act-details-1256.html) | Demanding dowry is an offence |
| Dowry | [Women and Children Repression Prevention Act 11](https://bdlaws.minlaw.gov.bd/act-details-835.html) | Violence for dowry |
| Child marriage | [Child Marriage Restraint Act 2](https://bdlaws.minlaw.gov.bd/act-details-1207.html) | Minimum ages |
| Child marriage | Child Marriage Restraint Act 4 and 5 | Who can stop it, and the court's order |
| Violence and abuse | [Domestic Violence Act 10, 11 and 14](https://bdlaws.minlaw.gov.bd/act-details-1063.html) | Living in the shared home, who can apply, and protection orders |
| Violence and abuse | Women and Children Repression Prevention Act 25ক | The police station must record the complaint |

### Time limits

| Section | Summary to check |
|---|---|
| Muslim Marriages and Divorces (Registration) Act 5 | The bridegroom reports the marriage within thirty days if someone other than the Registrar performed it |
| Muslim Marriages and Divorces (Registration) Act 6 | Appeal against a refusal to register a divorce: thirty days |
| Child Marriage Restraint Act 18 | Complaint: two years from the offence |

### Questions for a lawyer

1. **Special Marriage Act 1872, section 2** gives lower marriage ages (18 and 14) than the Child Marriage Restraint Act 2017 (21 and 18). The app should follow the 2017 Act. Can the section 2 ages mislead a reader?
2. **Which law applies.** The app asks the user which law the marriage was made under, and never guesses. For "something else, or not sure" it uses only laws for everyone. Buddhist marriages are in that group. Is that right? The Divorce Act 1869 is used for both Christian and Special Marriage Act marriages. Is that right?
3. **Hindu marriage.** The library has only the registration law, so the app cannot explain separation, maintenance or custody under Hindu law, apart from the Family Courts Act and the Guardians and Wards Act.
4. **Amendments to the Women and Children Repression Prevention Act.** Almost all new wording of the 2020 and 2026 amendments (1351 and 1714) is on the page of the main Act. The two passages that were not matched, in sections 19 and 26, are the old wording that the amendment removed.
5. **English names** of the Bangla laws, and Bangla names of the English laws, are our translations.

### Safety choices to approve

- For dowry, child marriage and violence, the app writes private notes for a helper, never a message to the person who caused the harm.
- Those cases are not saved automatically, because a phone may be shared.
- The emergency numbers appear first when the topic is sensitive or the text has a danger word. Please test this list with someone who works with survivors.

### Sample cases

Four made-up cases were added (divorce and maintenance, dowry, child marriage, violence at home). Please have someone with experience of this work read them.

## Group C: land and inheritance (23 December 2026)

### Key sections

| Topic | Section | Why it is a key section |
|---|---|---|
| Land taken or disputed | [Land Crime Prevention and Remedy Act 7](https://bdlaws.minlaw.gov.bd/act-details-1454.html) | Nobody can be removed from land without an order |
| Land taken or disputed | Land Crime Prevention and Remedy Act 8 | Getting possession back through the Executive Magistrate |
| Land taken or disputed | [Specific Relief Act 9](https://bdlaws.minlaw.gov.bd/act-details-36.html) | Suit by a dispossessed person |
| Buying or selling land or a flat | [Transfer of Property Act 53C](https://bdlaws.minlaw.gov.bd/act-details-48.html) | The seller's name must be in the khatian |
| Buying or selling land or a flat | Transfer of Property Act 54A | A contract for sale must be written and registered |
| Buying or selling land or a flat | [Registration Act 17A](https://bdlaws.minlaw.gov.bd/act-details-90.html) | Registering the contract for sale |
| Inheritance | [State Acquisition and Tenancy Act 143B](https://bdlaws.minlaw.gov.bd/act-details-241.html) | Partition deed and correction of the khatian |
| Inheritance (Muslim law only) | [Muslim Family Laws Ordinance 4](https://bdlaws.minlaw.gov.bd/act-details-305.html) | Children of a son or daughter who died earlier |
| Inheritance (Christian law only) | [Succession Act 33 and 37](https://bdlaws.minlaw.gov.bd/act-details-138.html) | Shares of a widow and of children |

### Time limits

| Section | Summary to check |
|---|---|
| Registration Act 17A | Contract for sale: presented for registration within sixty days of signing |
| Registration Act 23 | Other documents: three months from signing, with exceptions in sections 24 to 26 |
| Registration Act 72 | Appeal to the Registrar against a refusal: thirty days |
| Registration Act 77 | Suit after the Registrar refuses: thirty days |
| State Acquisition and Tenancy Act 96 | Pre-emption: two months from the notice or from learning of the sale, and a final limit of three years |
| Acquisition Act 2017, section 5 | Objection to an acquisition: 15 working days from the notice |
| Acquisition Act 2017, section 30 | Application to the Arbitrator: 45 working days from the notice of the award |

### Questions for a lawyer

1. **Section 9 suit.** The time limit is not in the Specific Relief Act. The app says it could not check it and sends the user to a lawyer. Should the Limitation Act be added to this topic?
2. **Inheritance shares.** Most Muslim and Hindu shares are not written in the Acts in the library. The app says so on the page and does not calculate shares. Is that warning clear enough?
3. **Succession Act.** The app uses it only when the user chooses Christian law. Sections 4 and 29 exclude Hindus, Muslims, Buddhists, Sikhs and Jains. Who else needs it?
4. **Transfer of Property Act amendment 2026 (1735).** Its new sections 122A and 122B, on gifts that keep a lifetime right, are on the page of the main Act.
5. **English names** of laws 1454, 1220 and 1055, and Bangla names of the English laws, are our translations.

### Sample cases

Three made-up cases were added (land fenced off by a neighbour, an unregistered contract to buy land, and a granddaughter refused a share).

## Group D: police and arrest (23 December 2026)

### Key sections

| Topic | Section | Why it is a key section |
|---|---|---|
| Arrest | [Constitution, Article 33](https://bdlaws.minlaw.gov.bd/act-details-957.html) | Reasons for the arrest, a lawyer, and a Magistrate within twenty-four hours |
| Arrest | [Code of Criminal Procedure 46A](https://bdlaws.minlaw.gov.bd/act-details-75.html) | How an arrest must be made, and telling the family |
| Arrest | Code of Criminal Procedure 61 | No more than twenty-four hours without a Magistrate's order |
| Reporting a crime | Code of Criminal Procedure 154 | The police station writes down the complaint |
| Reporting a crime | Code of Criminal Procedure 190 and 200 | Complaint to a Magistrate |

### Time limits

| Section | Summary to check |
|---|---|
| Code of Criminal Procedure 61 | Twenty-four hours in police custody, not counting travel |
| Code of Criminal Procedure 173B | Investigation: sixty working days, which a Magistrate can extend |

### Questions for a lawyer

1. **No draft for an accused person.** The app writes no statement for someone who is arrested or accused. This is fixed in the code, whatever the AI writes. The page tells them to speak to a lawyer first.
2. **Drug cases.** The Narcotics Control Act is searched for the arrest topic. Its section 36 sets the punishments, and the app must not guess which one applies. Is it right to use this law here at all?
3. **Preventive detention.** Article 33 has exceptions that the app does not explain. Should it warn about them?
4. **Amendments.** The new wording of the 2026 amendments to the Code of Criminal Procedure (1640) and the Narcotics Control Act (1730) is on the pages of the main laws. The 2020 narcotics amendment (1355) could not be compared automatically, because it has no long quoted passage.
5. **Penal Code.** The official page joins section 371 to a repeated heading, and writes section 171-I with a hyphen. Both are now read correctly, and section 171-I is shown as 171I.
6. **Constitution.** Only the Bangla text (957) is loaded. The English page (367) is a translation.

### Sample cases

Two made-up cases were added (a brother arrested, and a theft that the police did not record).

## Group E: online harm (23 December 2026)

### Key sections

| Topic | Section | Why it is a key section |
|---|---|---|
| Online abuse | [Cyber Protection Act 25](https://bdlaws.minlaw.gov.bd/act-details-1710.html) | Blackmail, sexual harassment and threats to publish private pictures |
| Online abuse | Cyber Protection Act 40 | Who can complain, and what to do if the police station refuses |
| Online abuse | [Pornography Control Act 8](https://bdlaws.minlaw.gov.bd/act-details-1091.html) | Punishments, including for blackmail with private pictures |
| Personal data | [Personal Data Protection Act 1](https://bdlaws.minlaw.gov.bd/act-details-1692.html) | Which sections have not started yet |
| Personal data | Personal Data Protection Act 5 | What makes consent valid |
| Personal data | Personal Data Protection Act 13 | Taking back consent and asking for deletion |

### Time limits

| Section | Summary to check |
|---|---|
| Personal Data Protection Act 23 and 31 to 35 | A note that these sections start only on a date the government will announce |

### Questions for a lawyer

1. **Data protection complaints.** Section 1 says that sections 23 and 31 to 35 (complaints, fines and compensation) start later, at least eighteen months after publication. Have they started? Until then the app writes a letter to the company, not a complaint to an authority.
2. **Two laws on private pictures.** The Cyber Protection Act and the Pornography Control Act can both apply. Is the app right to show both?
3. **Section 20 of the Cyber Protection Act** was removed by a 2026 amendment (1728). It is already gone from the page of the main law.
4. **Users under 18.** Is the advice to tell one trusted person, and to call the child helpline, right for a child who is being blackmailed?

### Sample cases

Two made-up cases were added (a threat to post private photos, and a loan app that shared phone contacts).

## Group F: money (23 December 2026)

### Key sections

| Topic | Section | Why it is a key section |
|---|---|---|
| Money | [Negotiable Instruments Act 138](https://bdlaws.minlaw.gov.bd/act-details-46.html) | Bounced cheques and the written notice |
| Money | Negotiable Instruments Act 141 | The complaint to the court |
| Money | [Contract Act 73](https://bdlaws.minlaw.gov.bd/act-details-26.html) | Compensation when a contract is broken |
| Money | [Limitation Act 3](https://bdlaws.minlaw.gov.bd/act-details-88.html) | A case filed too late is dismissed |

### Time limits

| Section | Summary to check |
|---|---|
| Negotiable Instruments Act 138 | Notice within thirty days of the bank's information, then thirty days to pay |
| Negotiable Instruments Act 141 | Complaint within one month after the time to pay ends |
| [Money Loan Court Act 19](https://bdlaws.minlaw.gov.bd/act-details-901.html) | 30 days to ask to set aside a decree made in the borrower's absence |
| Money Loan Court Act 41 | Appeal within 60 days above 50 lakh taka, or 30 days at 50 lakh taka or less |

### Questions for a lawyer

1. **The list of time limits is missing.** The loaded page of the Limitation Act does not include its schedule, which holds the actual periods. The app cannot tell a user how long they have for a money case. Please add the schedule from an official copy.
2. **The Orders of the Code of Civil Procedure are missing.** The loaded [page](https://bdlaws.minlaw.gov.bd/act-details-86.html) has the sections only. Nine changes made by a 2026 amendment (1665) are in the Orders, so they are not in the app.
3. **Bounced cheques.** The 2026 amendment (1694) is already on the page of the main law. Please confirm the 5 lakh taka line between the Magistrate and the Joint Sessions Judge in section 141.
4. **Informal lenders.** The app has no law on high interest charged by private lenders. Which law should be added?

### Sample case

One made-up case was added (a bounced cheque for a loan to a friend).

## Group G: everyday rights (23 December 2026)

### Key sections

| Topic | Section | Why it is a key section |
|---|---|---|
| Working abroad | [Overseas Employment and Migrants Act 28, 31 and 41](https://bdlaws.minlaw.gov.bd/act-details-1131.html) | Civil case, false promises and kept passports, complaint to the government |
| Trafficking | [Human Trafficking and Migrant Smuggling Act 5, 28 and 50](https://bdlaws.minlaw.gov.bd/act-details-1684.html) | What trafficking is, who can complain, bringing a victim home |
| Road accidents | [Road Transport Act 52, 59 and 105](https://bdlaws.minlaw.gov.bd/act-details-1262.html) | The assistance fund, how to apply, careless driving |
| Village court | [Village Courts Act 3, 4 and 6ক](https://bdlaws.minlaw.gov.bd/act-details-938.html) | Which cases it hears, how to apply, how long you have |
| Right to information | [Right to Information Act 8, 9, 24 and 25](https://bdlaws.minlaw.gov.bd/act-details-1011.html) | Request, time to answer, appeal, complaint |
| Birth registration | [Births and Deaths Registration Act 8, 13, 15 and 20](https://bdlaws.minlaw.gov.bd/act-details-921.html) | Reporting, late registration, corrections, appeal |
| Disability | [Rights of Persons with Disabilities Act 16, 31 and 36](https://bdlaws.minlaw.gov.bd/act-details-1126.html) | Rights, ID card, discrimination and compensation |

### Time limits

| Section | Summary to check |
|---|---|
| Overseas Employment and Migrants Act 41 | Investigation within 30 working days, settlement within 3 months after that |
| Village Courts Act 6ক | 30 days for criminal matters, 60 days for civil ones, except possession of land |
| Village Courts Act 8 | Appeal within thirty days when the vote was three to two |
| Right to Information Act 9 | 20 working days, or 30 if more than one office is involved |
| Right to Information Act 24 and 25 | 30 days to appeal, and 30 days to complain to the Commission |
| Births and Deaths Registration Act 8 | 45 days to report a birth or a death |
| Births and Deaths Registration Act 20 | 30 days to appeal |

### Questions for a lawyer

1. **Village court schedule.** The list of cases the court hears is in a schedule that is not on the loaded page. A 2024 amendment (1488) changed it and raised the limit to 3 lakh taka. The app shows the 3 lakh taka limit from section 7, but not the list. Please add the schedule.
2. **Road accident fund.** Section 59 says there is a time limit, but the limit is in the rules, not in the Act. The app tells users to ask BRTA. What is the limit?
3. **Trafficking.** The 2026 Act replaced the 2012 one. Are its tribunals working yet?
4. **Working abroad.** The changes made by the 2023 and 2026 amendments (1459 and 1671) are already on the page of the main law.
5. **Laws with an announced start date.** Some laws say that the government will announce when they start: 232, 305, 834, 1063, 1105, 1119, 1127, 1276 and 1692. Please confirm that each one is in force.

### Safety choices to approve

For trafficking, the app shows helplines first, writes private notes and never a message to the person who may have done it. It does not save the case on the device unless the user chooses to.

### Sample cases

Seven made-up cases were added, one for each topic.
