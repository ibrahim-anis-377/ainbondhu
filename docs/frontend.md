# Frontend

The frontend is a single page written in plain HTML, CSS and JavaScript with no framework and no build step. It is mobile-first, bilingual (English and Bangla), and works on slow connections.

## Files

| File | Purpose |
|---|---|
| `public/index.html` | Page shell; loads the stylesheet and scripts |
| `public/styles.css` | All styles, including print styles for the case memo |
| `public/i18n.js` | Every interface string in English and Bangla, plus the About and Partners page content |
| `public/app.js` | Router, pages, case flow, calls to the API |

## Pages

The router reads the part of the address after `#`.

| Address | Page |
|---|---|
| `/` | Introduction, "Describe your problem" and "Upload a document", issue types, sample cases |
| `/case` | The case flow (below) |
| `/samples` | The made-up sample cases, one per topic, each with its sample document |
| `/library` | The statute library, grouped by Act, with official text, source links and check status |
| `/help` | Find help: legal-aid placeholders marked "verify before use", and what to bring |
| `/impact` | Impact dashboard, labelled "Demo data" |
| `/partners` | For legal-aid partners, with the pricing outline |
| `/about` | Limits, privacy, responsible-AI policy, data and model sources |
| `/login` | Sign in with a Bangladeshi mobile number (demo mode, see below) |
| `/cases` | My cases: cases saved on this device while signed in |

## The case flow

```mermaid
stateDiagram-v2
  [*] --> Input: describe or upload
  Input --> Questions: Document and Intake agents run
  Questions --> Running: user answers (any may be blank)
  Running --> Result: Triage, Retrieval, Risk, Verifier, Memo
  Running --> Refused: Triage refuses
  Running --> OutOfScope: not rent, wages or consumer
  Running --> Error: AI unavailable
  Error --> Running: Try again
  Result --> [*]
```

1. **Input.** A text box with a Speak button, and an optional document upload. Sample cases fill these in.
2. **Questions.** Shows what was understood, the extracted document terms, and up to 5 questions. In demo mode, sample cases pre-fill the prepared answers. With live AI, the AI writes its own questions, so they start blank and the sample's facts are sent to the AI as separate question-and-answer pairs.
3. **Running.** A progress trail shows each agent as Waiting, Working, Done, Not needed or Stopped.
4. **Result:**
   - Issue type and urgency, with what is still unknown.
   - Time limit card: the time limit from the official section if one was retrieved, otherwise "check the time limit with a legal aid provider".
   - Risk cards: what it says, why it matters, the cited section with its exact quote (or "practical risk: no verified provision"), and a confidence level.
   - Case memo: summary, facts, risks, cited provisions with their official text, evidence to gather, next steps, and an editable draft message.
   - Download as PDF (the browser's print dialog, with print styles showing only the memo) and Copy draft.
   - "How this answer was made": whether live AI or prepared sample output was used and which model, the agents that ran, the sections retrieved and why they matched, and everything the Verifier removed and why.
   - "Was this helpful?" rating.
5. **Outside the available topics:** Triage also names the closest topic (family, violence, land, police or other). The page explains that the topic is coming soon, lists practical next steps that need no legal citation, and shows the relevant national helplines.
6. **Possible danger:** if Triage flags that someone may be in immediate danger, a red banner with 999, 109 and 1098 appears above everything else, whatever the issue type.

## Sign-in and My cases

- **First screen.** Visitors first see a sign-in screen with a law-themed photo, the phone sign-in, and a **Continue without signing in** button. Choosing to continue is remembered on that device for 12 hours, so judges and guests go straight to the app, including in new tabs. Signing out shows the screen again. Every feature works without an account.
- **Phone sign-in, demo mode.** The user enters a Bangladeshi mobile number (`01XXXXXXXXX`, `+880` accepted, Bangla digits accepted) and a 6-digit code. SMS is not connected yet: the page says so and shows the test code. When an SMS provider is connected, only `sendCode()` and `checkCode()` in `public/app.js` change.
- **Saved cases stay on the device.** While signed in, each finished case is saved in the browser's local storage (up to 20 per number), with the triage, risks, memo, draft and the ids of the cited sections. Nothing is sent to the server. Users can open, re-save after editing the draft, delete one, or delete all.
- **Signed out**, the result offers "Sign in to save this case"; after signing in, that case is saved.

## Language

- A button in the header switches between English and Bangla. The choice is remembered in the browser.
- The language chosen when a case starts is the language of the AI's answers. If the user writes in Banglish, answers come in Bangla script.
- The law itself is shown in official Bangla. In English mode a note explains that the official text is in Bangla and the result explains it in English.
- The page's `lang` attribute follows the language, so screen readers pronounce text correctly.

## Input features

- **Voice:** the browser's speech recognition, set to Bangla (`bn-BD`) or English. Words appear while the person speaks, and listening continues through pauses until they press Stop. It needs microphone permission and an internet connection, and works in Chrome and Edge. If the microphone is blocked or missing, or the browser has no speech service, a message says so. The audio goes to the browser maker's speech service, not to AinBondhu.
- **In short:** the box at the top of a result (`glanceCard` in `public/app.js`) shows up to three risks, the time limit tied to the earliest next step, that step, and who to call. It repeats what is further down the page and adds nothing new, and it is not printed.
- **AI helper:** `public/assistant.js` is the chat opened with Quick Help in the header. It sends the last few messages, and a picture from the live camera or a file, made smaller in the browser, to the `assistant` agent. The chat stays in memory only. In demo mode it answers a few questions about the site from prepared text.
- **Camera scan:** `public/scanner.js` shows the live camera and takes up to 10 photos. One photo is sent as a JPEG; several are joined into one PDF in the browser and made smaller if needed to stay under 3 MB. It needs camera permission and HTTPS (or localhost). If the camera is blocked or missing, the person can choose photos instead.
- **Photos:** resized in the browser to at most 1600 pixels and compressed as JPEG before upload, to keep uploads small on slow connections.
- **PDFs:** sent as they are, up to about 3 MB.

## Safety in the interface

- All text from the AI or the user is HTML-escaped before display, so a model or document cannot inject page content.
- Links from the statute library are shown only if they start with `http://` or `https://`.
- Demo mode and fallback output carry visible banners; prepared output is never presented as live AI.
- "General information, not legal advice" appears at the top of every page, in the footer and on the memo.

## Accessibility

- Skip-to-content link; focus moves to the main content when the page changes.
- The progress trail is announced to screen readers as it updates.
- Large text (18 px base), high-contrast colours, buttons at least 40 to 48 px tall.
- The pulsing progress animation is turned off for users who prefer reduced motion.

## Offline preview

`node scripts/build-preview.js` builds `dist/preview.html`, one self-contained file that runs the whole interface without a server. The sample cases show prepared output, while Retrieval and Verifier run for real in the browser. See [simulation_engine.md](simulation_engine.md).
