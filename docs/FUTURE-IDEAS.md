# Future ideas: features that could set the benchmark

Saved on 29 Nov 2026 for later. None of this is built yet. Each idea builds on data the site already stores in the learner's browser (topic accuracy, mock scores, flashcard boxes, study time).

Suggested build order: **3, 4, 1** first, because they use data we already collect and give the biggest learning gain.

---

## 1. Rank prediction against real past papers
The site holds real papers with official answer keys. Convert a learner's mock scores into an estimated rank band by comparing them with the cut-off marks of earlier recruitments.
- **What the learner sees:** "Your last 3 mocks average 41.5/70. In 2025 the open-category cut-off was around X, so you are near the top Y%."
- **Needs:** public cut-off marks per year and category (collected by hand once, stored in a small JSON file), and a mapping of mock score to the real-paper scale.
- **Caveat:** label it as an estimate, never a promise.

## 2. Marks-per-minute coach during mock tests
Time is a skill: 140 questions in 150 minutes.
- Record the seconds spent on every question.
- After the test show a heat map: "You lost 11 minutes on Reasoning tables worth 2 marks."
- **Pacing ghost:** replay the same paper against an average topper's pace, so the learner sees at each minute whether they are ahead or behind.
- **Needs:** per-question timers in `paper.js`, saved with the attempt.

## 3. A study plan that rewrites itself every night
The site already stores accuracy per topic.
- Each night, rebuild tomorrow's plan: low-accuracy topics with high exam weight come first.
- Missed questions return as flashcards on a spacing schedule.
- The 90-day plan stops being fixed and adapts to how the learner really performs.
- **Needs:** topic weights (from the PYQ analysis in `_src`), a small scheduling function, and the "Today" panel reading its output instead of the static plan.

## 4. "Why was I wrong?" tagging
After each mock or practice set, let the learner tag each miss as **knowledge gap**, **careless slip** or **misread question**.
- Over time this shows whether to study more or slow down.
- It is the most useful coaching data and almost no app collects it.
- **Needs:** a one-tap chip row on the review screen and a chart on the dashboard.

## 5. Tamil voice mode
Hands-free practice while commuting or during physical training.
- Use the browser's built-in speech (works offline for Tamil and English): it reads the question, the learner says "A", and it explains the answer.
- **Needs:** Speech Synthesis for reading, Speech Recognition for answering (Chrome and Edge; fall back to tap on other browsers).

## 6. Physical-test tracker next to the study plan
Many candidates fail the physical stage as often as the written one.
- Log run time, long jump and shot put with a trend line against the cut-offs.
- Show one combined readiness score covering the written exam and the physical test.
- **Needs:** the official physical standards confirmed (see `PENDING-TODO.md`, item 5) before showing any pass/fail line.

## 7. Peer study rooms without accounts
Friends use the site, so add light social pressure: a shared link where a group sees each other's daily streak and weekly topic count.
- No sign-up: a room code and a free shared store.
- Show only counts, never answers or personal data.
- **Needs:** a small free backend or a shared-document service; privacy notice.

## 8. "Verify by" dates and change alerts for current affairs
- Mark every current-affairs fact with a **verify-by date** and show a red badge once it is overdue.
- Use the existing GitHub Actions pipeline to check a trusted source weekly and open an issue when a fact such as an office-holder may have changed.
- **Needs:** a `verify_by` field on current-affairs items and a scheduled workflow.

## 9. Learner-written mnemonics
Let each learner write their own memory trick on a topic, and (later) vote on the best ones.
- People remember tricks they made themselves far better than an author's.
- Start local only (saved in the browser); sharing comes after idea 7.

## 10. Auto-built "last 48 hours" sheet
Generate a printable one-page sheet per learner from their weakest 100 facts and the highest-weight handbook points.
- This is what candidates ask for the night before the exam.
- **Needs:** the weakness data from idea 3 and a print stylesheet.

---

### Notes
- Ideas 1, 2 and 10 are mostly content and data work; 3, 4 and 5 are mostly code.
- Anything that needs a server (7, parts of 8) should be added only after deciding whether friends will tolerate a sign-in or a room code.
