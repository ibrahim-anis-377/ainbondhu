# Evaluation: does AinBondhu find the right law?

AinBondhu answers only from its library of official Bangladeshi law. That makes one question easy to measure: for a real question, is the right section of the law among the sections the AI is allowed to use? Retrieval is plain code, so the numbers below are exact and anyone can reproduce them:

```
node scripts/eval-retrieval.js           # summary
node scripts/eval-retrieval.js --detail  # every question
```

## The question sets

| Set | Questions | Written | Used to improve the word lists? |
|---|---|---|---|
| Main (`test/eval/questions.json`) | 43 answerable (3 traffic questions added 26 Dec) + 5 the library does not cover | 25 Dec 2026, before any change | Yes: the misses below led to new everyday words |
| Fresh (`test/eval/fresh.json`) | 15 answerable | 25 Dec 2026, after the changes | No: run once, reported as it came out |

Questions are in English, Bangla and Banglish (Bangla written in English letters), across 21 of the 27 topics. Each names the section(s) of the law that should be found, chosen from the official text.

## Results (25 Dec 2026)

| Measure | Before | After |
|---|---|---|
| Main set: right section in the top 5 | 35 of 40 (87.5%) | 40 of 40 (100%) |
| ... English | 17 of 17 | 17 of 17 |
| ... Bangla | 15 of 16 | 16 of 16 |
| ... Banglish | 3 of 7 (43%) | 7 of 7 |
| Main set: right section ranked first | 25 of 40 | 27 of 40 |
| Fresh set: right section in the top 5 | not run | 14 of 15 (93%) |
| Questions outside the library flagged "may not be covered" | no such check | 4 of 5 |
| Answerable questions wrongly flagged | no such check | 2 of 55 |

Because the main set's misses were used to add words, its 100% is optimistic. The fresh set is the honest figure for new questions: 93%. Its one miss ("ভেজাল তেল বিক্রি করছে দোকানে", adulterated oil) found consumer and food-safety sections but not the specific adulteration section.

What changed: about 130 everyday words were added in `data/search-words/` for rent, wages, losing a job, maternity, consumer, family, land deals and online abuse. Most are Banglish verbs and Bangla everyday words, for example "kete rakhse" (cut from pay), "abar biye" (second marriage), "dokhol" (possession), "গায়ের দাম" (printed price).

## "May not be covered yet"

If no section matches the user's own words well (best score below 4, not counting the bonus that a topic's core sections always get), the app:

1. shows "Your question may not be covered yet" with the free legal aid helpline 16699 on the result page,
2. tells the Risk agent not to stretch a section to fit, and to say plainly when a point is not covered,
3. writes one line to the server log with only the topic and the score, never the user's words. These lines show which topics need more law.

The threshold of 4 was chosen on the main set: it flags 4 of the 5 out-of-library questions while wrongly flagging 2 of 55 answerable ones. A wrong flag only adds a note; the answer is still shown.

## Limits

- This measures retrieval, the step that decides which law the AI may use. It does not grade the wording of the AI's answer. The Verifier then removes any citation, quote, deadline or court name that is not in the retrieved official text (tested in `test/questions.test.js` for every topic).
- In the app, triage picks the topic first. These tests give the right topic, so a triage mistake is not counted here.
- The expected sections were chosen by the team from the official text; they have not yet been reviewed by a lawyer.

The floors in `test/eval.test.js` (95% main, 85% fresh) make the automated tests fail if a later change makes search worse.

## Traffic and questions outside the topics (26 Dec 2026)

- New topic: traffic police, fines and vehicle seizure (Road Transport Act 2018: stopping a vehicle and checking papers s109, complaint copy s108, spot fines and receipts s113, seizure and dumping-yard release s115). All 3 traffic questions find the right section.
- A question outside the 27 topics, where no one is hurt or threatened, is now searched across the whole library (except religion-specific family law). It is answered only if the best match scores at least 9, more than twice the bar for a known topic, because a whole-library search finds a few shared words in almost anything. In `test/general-and-traffic.test.js`, food adulteration is answered from the Food Safety Act, while "which crypto should I buy", "how do I get a passport" and "smoking in public" are reported as not covered.
