# TNUSRB SI Prep — Shared Spec (read fully before writing anything)

Project root: the repository root
Learner: intermediate level in History, Maths, Reasoning, Tamil, Science; learns in Tamil + English; 4 h/day; 90-day plan (fast track: 60 days); goal: clear TNUSRB SI (Taluk & AR) on the first attempt.

## 1. Official exam pattern (VERIFIED from the official TNUSRB "Syllabus for Written Examination – SI of Police (Taluk & AR) 2025" PDF, text at `_src/official_syllabus_2025.txt`)

- One common written exam for Open and Department-quota candidates, in two parts.
- **Part I – Tamil Language Eligibility Test (TET)**: objective, 1 mark each, qualifying only. Minimum 40 marks (40%), so 100 marks / 100 questions. Only candidates with 40+ get their Main exam evaluated. Level: Tamil up to 10th Std, TN State Board. Syllabus:
  - பகுதி அ: எழுத்து இலக்கணம், சொல் இலக்கணம், பொது இலக்கணம், பொருள் இலக்கணம், யாப்பு இலக்கணம், அணி இலக்கணம், மொழித் திறன், பிரித்து எழுதுதல், சேர்த்து எழுதுதல், எதிர்ச்சொல்லை எழுதுதல், பொருந்தாச் சொல்லைக் கண்டறிதல், பிழை திருத்தம், ஆங்கிலச் சொல்லுக்கு நிகரான தமிழ்ச் சொல்லை அறிதல்.
  - பகுதி ஆ: இலக்கியம்.
  - பகுதி இ: தமிழ் அறிஞர்களும் தமிழ்த் தொண்டும்.
- **Part II – Main Written Exam**: 70 marks, 140 objective questions of ½ mark each, 2½ hours. Minimum 25 marks to qualify.
  - Part A – General Knowledge: 80 questions, 40 marks. Official subject list: General Science, History, Geography, Economics, Indian Polity, Chemistry, Biology, Diet & Nutrition, Environmental Science, Physics, Current Affairs.
  - Part B – Psychology Test: 60 questions, 30 marks. (i) Logical Analysis (ii) Numerical Analysis (quick numerical ability) (iii) Communication Skills (effective usage of Tamil & English) (iv) Information Handling Ability (inferences, connected facts) (v) Mental Ability (inductive/deductive reasoning).
- VERIFIED from the real SI 2025 Main question booklet (21 Dec 2025): "The Question Booklet contains 140 questions. 80 questions in Part A (General Knowledge) and 60 questions in Part B (Psychology)"; "Each correct answer will be awarded with 0.5 mark"; duration 2 h 30 min; total 70; "All questions are bilingual except questions pertaining to Communication skill" (so Communication-skill questions appear in only one language: English questions in English, Tamil questions in Tamil). Booklet series A/B/C/D. The 2022 and 2023 TET covers state 1 h 40 min (= 100 min, verified).
- From SECONDARY sources only (not in the official syllabus; always label them "secondary – check the notification"): TET duration 100 minutes; no negative marking; later stages are Certificate Verification, PMT, Endurance Test, Physical Efficiency Test (15 marks), Viva-voce (10 marks), special marks for NCC/NSS/sports (5 marks). The total of 100 = 70 + 15 + 10 + 5 is secondary.
- The official syllabus gives **no per-subject question counts inside Part A or Part B**. Any per-subject split must be labelled either "observed in PYQ papers (verified count)" or "estimate".
- Latest notification: 1/2025 (SI Taluk & AR, 1299 posts). Exam held 21 Dec 2025. Results published 27 Jan 2026. As of Nov 2026, the TNUSRB annual planner lists the next general SI direct recruitment around June 2027 (tentative).

## 2. Previous-year papers (real, local)
- Originals (scanned PDFs): local scans kept outside the repository, one folder per year. Years: 2010, 2012, 2015, 2017, 2018, 2020, 2022, 2023, 2025. TET papers: 2022, 2023, 2025.
- English OCR of the main papers: `_src/pyq_ocr/*.txt` (pages marked `=== PAGE p-NN ===`). Tamil text is NOT in the OCR. To see Tamil, read the PDF pages directly with the Read tool (`pages: "1-5"`).
- PYQ analysis (when present): `_src/pyq_analysis.md`. Use its verified observations and don't contradict them.
- The most relevant papers are 2025 > 2023 > 2022 (current 70-mark / 140-question / TET pattern). Structures (verified, see `_src/pyq_analysis_main_2010_2022.md`): 2010 Open, 2020 and 2022 Open = 140 Qs (80 GK + 60 Psychology, ½ mark); 2012 and 2017 = 80 Qs (50 GK + 30 Psy, 1 mark); 2018 General = 170 Qs. Before 2022, Tamil/English and higher maths sat inside GK. Use the older papers for concept and trend evidence.
- NEVER copy a PYQ question verbatim into practice or mock content. Write original questions in the same style. In D2 only, you may quote a PYQ briefly as an example and label it "(SI 2025 PYQ)".

## 3. Accuracy rules (non-negotiable)
- Every fact must be correct. If you are not sure of a fact (a date, an article number, a Samacheer unit number, an author, a scheme detail), leave it out rather than guess.
- Samacheer Kalvi references: give Std + subject + lesson/topic name, e.g. `Samacheer 8th Std Social Science – History: "From Trade to Territory"`. Add a unit number only if you are certain.
- Current affairs: your training data may end before late 2026. Use WebSearch (if available) to verify recent items. Otherwise give only items you are certain about, with the date, and write "verify latest" where appropriate. Prefer durable facts (schemes, appointments to constitutional posts, sports events, awards) with dates.
- Label claims: 🏛️ Official / 📊 Observed in PYQs (verified) / 🔮 Estimate / prediction.
- No motivational filler and no long theory. Write for the exam.
- Tamil must be natural, correct, standard written Tamil (as in TN State Board textbooks). Use proper Tamil grammar terms (e.g. வேற்றுமை, புணர்ச்சி, அளபெடை, தொடை, வெண்பா).

## 4. D1 study-page markup (HTML fragment; the build wraps it in the Notion-style template)
Write plain HTML fragments only: no `<html>`, `<head>`, `<style>` or `<script>`. The build adds the sidebar TOC, dark mode, Done checkboxes and MCQ interactivity.

The **first part file** of each page starts with:
```html
<!-- title: History | crumb: History -->
<div class="cover-icon">📜</div>
<h1>History</h1>
<p class="subtitle">One-line scope · weightage note</p>
```
Structure: `<h2>` = unit/chapter, `<h3>` = one study topic (each h3 gets a Done checkbox and a TOC entry). Do not put an id on headings; it is auto-generated.

Per `<h3>` topic, use this block order (skip a block only if it truly doesn't apply):
```html
<h3>Sangam Age</h3>
<div class="meta"><span class="pill high">High priority</span><span class="pill ref">Samacheer 6th Std Social Science – History: "…"</span><span class="pill time">⏱ 60 min</span><span class="pill day">Day 5</span></div>
<div class="callout en"><div><span class="ct">Concept</span><p>Simple English explanation…</p></div></div>
<div class="callout ta" lang="ta"><div><span class="ct">எளிய தமிழில்</span><p>…</p></div></div>
<div class="callout facts"><div><span class="ct">Must-memorise facts</span><ul><li>…</li></ul></div></div>
<!-- tables welcome: <table><tr><th>…</th></tr>…</table> -->
<div class="callout tip"><div><span class="ct">Examples</span>…</div></div>
<div class="callout exam"><div><span class="ct">Exam points</span><ul><li>…</li></ul></div></div>
<div class="callout pattern"><div><span class="ct">How it's asked</span><ul><li>Pattern + a mini example</li></ul></div></div>
<div class="callout memory"><div><span class="ct">Memory trick</span><p>…</p></div></div>
<div class="mcq-set">
  <div class="mcq" data-ans="C">
    <p class="q"><span class="qn">1.</span>English question?</p>
    <p class="qta">தமிழ் வினா?</p>
    <ol class="opts"><li>Opt A / தமிழ்</li><li>Opt B / தமிழ்</li><li>Opt C / தமிழ்</li><li>Opt D / தமிழ்</li></ol>
    <div class="exp">Why C is right, and why the tempting wrong option is wrong. (Tamil line optional)</div>
  </div>
  …
</div>
```
Other blocks: `<div class="callout warn">` (common traps), `<div class="callout official">` (official info), `<div class="formula">a² − b² = (a+b)(a−b)</div>`, `<div class="timeline"><div class="ev"><b>1857</b> – …</div></div>`, `<details><summary>Title</summary><div class="dc">…</div></details>`, `<div class="cards"><div class="card"><div class="k">Label</div><div class="v">Value</div>…</div></div>`.

MCQs: 10–15 per HIGH-priority topic, 10 per medium topic, 6–10 per low-priority topic. Every MCQ has exactly 4 `<li>`, `data-ans` set to A/B/C/D, an explanation, and English + Tamil question text. Spread the correct letters evenly across A, B, C and D. For Tamil-language pages, write questions in Tamil and give the English in `<p class="q">` as a short gloss.
Priority classes: `pill high` / `pill medium` / `pill low`.

File layout: each page is a folder `_src/d1/NN-Slug/` with part files `NN-partK.html`. Write in parts of about 600 lines or fewer per Write call (e.g. one `<h2>` unit per part file) so no single write is huge. Parts are concatenated in filename order. A part file must not leave a `<div>` open across files; each part must be balanced.

Validate with: `python3 _build/build.py` (it reports unbalanced tags or bad MCQs). Fix every problem it reports for your files.

## 5. Master page list (D1) — file folder → owner → required h2/h3 coverage
Use these exact folder names. Day numbers refer to the 90-day plan in §6.

- `01-Start-Here` — Exam pattern (official), master syllabus checklist (links to every page), priority matrix, 90-day plan, 60-day fast track, daily 4-h template, how to use the PYQ papers.
- `02-Tamil-Grammar` — TET பகுதி அ (grammar + language skills): எழுத்து இலக்கணம் (முதல்/சார்பு எழுத்துகள், மாத்திரை, அளபெடை, குற்றியலுகரம்/இகரம், ஆய்தம், இனஎழுத்துகள், சுட்டு/வினா எழுத்து), சொல் இலக்கணம் (பெயர், வினை, இடை, உரிச்சொல்; வேற்றுமை 8; தொகைநிலை/தொகாநிலைத் தொடர்; வினைமுற்று, எச்சம், பெயரெச்சம்/வினையெச்சம்; தன்வினை/பிறவினை, செய்வினை/செயப்பாட்டுவினை; கால வழுநிலை, வழு/வழாநிலை, வழுவமைதி), புணர்ச்சி (இயல்பு/விகாரம், உடம்படுமெய், குற்றியலுகரப் புணர்ச்சி), பொது இலக்கணம், பொருள் இலக்கணம் (அகம்/புறம், திணைகள், முதல்/கரு/உரிப் பொருள், புறத்திணைகள்), யாப்பு (எழுத்து, அசை, சீர், தளை, அடி, தொடை; வெண்பா/ஆசிரியப்பா/கலிப்பா/வஞ்சிப்பா; ஓசை), அணி (உவமை, உருவகம், பின்வருநிலை, தற்குறிப்பேற்றம், வேற்றுமை, இரட்டுறமொழிதல், சொற்பொருள் பின்வருநிலை, தீவக, நிரல்நிறை, ஏகதேச உருவகம், வஞ்சப்புகழ்ச்சி etc.), மொழித் திறன் (பிரித்து எழுதுதல், சேர்த்து எழுதுதல், எதிர்ச்சொல், பொருந்தாச் சொல், பிழை திருத்தம் – சந்திப்பிழை/ஒருமை-பன்மை/மரபுப்பிழை/வழுவுச்சொல், ஆங்கிலச் சொல்லுக்கு நிகரான தமிழ்ச் சொல் (with 150+ word glossary table), வேர்ச்சொல், அகர வரிசை, பொருத்துக, ஓரெழுத்து ஒருமொழி, இருபொருள், பழமொழி/மரபுத்தொடர்).
- `03-Tamil-Literature` — TET பகுதி ஆ + இ: சங்க இலக்கியம் (எட்டுத்தொகை, பத்துப்பாட்டு), பதினெண் கீழ்க்கணக்கு (திருக்குறள் in depth – அதிகாரங்கள், பால்கள், உரையாசிரியர்கள், மொழிபெயர்ப்புகள், important couplets from the 6th–10th Std syllabus; நாலடியார் etc.), ஐம்பெருங்காப்பியங்கள் & ஐஞ்சிறுங்காப்பியங்கள், பக்தி இலக்கியம் (தேவாரம், திருவாசகம், நாலாயிர திவ்விய பிரபந்தம், பெரியபுராணம், கம்பராமாயணம்), சிற்றிலக்கியங்கள் (பிள்ளைத்தமிழ், உலா, தூது, பரணி, கலம்பகம், குறவஞ்சி), நவீன இலக்கியம் (பாரதியார், பாரதிதாசன், கவிமணி, நாமக்கல் கவிஞர், கண்ணதாசன், புதுக்கவிதை, சிறுகதை/புதினம் முன்னோடிகள்), தமிழ் அறிஞர்களும் தமிழ்த் தொண்டும் (உ.வே.சா, மறைமலை அடிகள், பரிதிமாற் கலைஞர், தேவநேயப் பாவாணர், கால்டுவெல், ஜி.யு.போப், வீரமாமுனிவர், திரு.வி.க, பெரியார் & தமிழ், அண்ணா, கலைஞர், மு.வ., தமிழ் அமைப்புகள்/செம்மொழி), author–work–title (சிறப்புப் பெயர்) matching tables, 10th-Std Samacheer Tamil lesson map.
- `04-History` — Ancient India (IVC, Vedic, Jainism/Buddhism, Mauryas, Guptas, post-Gupta), South India & TN ancient (Sangam, Pallavas, Cholas, Pandyas, Cheras), Medieval (Delhi Sultanate, Vijayanagar & Bahmani, Mughals, Marathas, Bhakti/Sufi), Modern (European arrival, Carnatic wars, British expansion, Governors-General reforms, 1857, socio-religious reform), Freedom movement (INC, moderates/extremists, partition of Bengal, Gandhian movements, revolutionaries, acts 1909/1919/1935, Quit India, INA, partition & independence), Tamil Nadu in the freedom struggle (Poligar wars, Vellore Mutiny 1806, VOC, Bharathi, Vanchinathan, Rajaji, Kamaraj, Vedaranyam salt satyagraha), Dravidian movement & TN social reformers (Justice Party, Self-Respect Movement, Periyar, Ayothee Thass, Rettaimalai Srinivasan, Muthulakshmi Reddy), post-independence TN.
- `05-Indian-Polity` — Making of the Constitution, sources, Preamble, schedules, parts, citizenship, FRs, DPSPs, FDs, Union executive & Parliament, judiciary, state govt, local bodies (73rd/74th), emergency provisions, constitutional & statutory bodies, amendments (key list), centre–state relations, elections, important articles table, TN-specific polity (TN Legislative Assembly, TN schemes linked to governance), criminal-law basics in the news (BNS/BNSS/BSA replaced IPC/CrPC/IEA w.e.f. 1 July 2024) at GK level only.
- `06-Geography` — Universe & solar system, earth (interior, rocks, landforms), atmosphere & climate, oceans, India physical (location, physiographic divisions, rivers, climate/monsoon, soils, natural vegetation, wildlife & protected areas, minerals, agriculture, industries, transport, population/census), Tamil Nadu geography (districts, physiography, rivers & dams, climate, soils, agriculture, industries, ports, protected areas, census facts), disasters & disaster management, map-based facts.
- `07-Physics-Chemistry` — Physics: units & measurement, motion, force & laws of motion, gravitation, work-energy-power, pressure, heat, light, sound, electricity, magnetism, modern physics & nuclear basics, everyday science, inventions & scientists. Chemistry: matter, atomic structure, periodic table, chemical bonding, acids-bases-salts, metals & non-metals, carbon compounds, chemical reactions, everyday chemistry (soaps, polymers, fertilizers, fuels, cement, glass), chemistry in daily life.
- `08-Biology-Nutrition-Environment` — Cell, tissues, plant physiology, human body systems, genetics & evolution basics, microbes, diseases (pathogen, vector, symptoms, vaccines), Diet & Nutrition (carbohydrates, proteins, fats, vitamins table with deficiency diseases, minerals, balanced diet, BMI, food adulteration & preservation), health & hygiene, Environmental Science (ecosystems, food chains, biodiversity, pollution, climate change, conservation, protocols & conventions, TN/India environment facts).
- `09-Economy-Schemes-Current-Affairs` — Basic economic concepts, national income, planning → NITI Aayog, budget & taxation (GST), banking & RBI, inflation, poverty & unemployment, agriculture economy, industry & trade, TN economy, important Central & TN Govt schemes (table: scheme – year – ministry/department – beneficiaries – key feature), Current Affairs strategy + 2025–2026 key events (national, TN, international, sports, awards, appointments, science & tech, defence, reports & indices) verified via WebSearch if available.
- `10-Numerical-Analysis` — Number system, divisibility, HCF/LCM, simplification & BODMAS, fractions/decimals, square/cube roots, percentages, ratio & proportion, averages, ages, profit & loss, simple & compound interest, time & work, pipes & cisterns, time-speed-distance, trains/boats, mensuration 2D/3D, number series, data interpretation basics, calendar & clock (if not in 11). Each topic: formula box + shortcut + 3+ solved examples + MCQs with worked solutions.
- `11-Reasoning-Mental-Ability` — Logical Analysis (statements & conclusions/assumptions, syllogism with Venn method, cause–effect, course of action, logical sequence), Mental Ability (analogy, classification/odd one out, number/letter/alpha-numeric series, coding-decoding, blood relations, direction sense, ranking & order, seating arrangement, puzzles, clocks & calendars, mirror/water images, figure series & counting figures, dice & cubes, missing number in figures), Information Handling (data sufficiency, tables/charts reading, inferences from passages, matching & arranging information, critical reasoning). Each topic: method steps + traps + solved examples + MCQs.
- `12-Communication-Skills` — English (parts of speech, tenses, subject–verb agreement, articles, prepositions, voice, narration, error spotting, sentence improvement, fill in the blanks, synonyms/antonyms high-frequency list, one-word substitution, idioms & phrases, spelling, sentence arrangement, reading comprehension), Tamil usage for communication (formal letter phrases, sentence types – செய்தி/வினா/விழைவு/உணர்ச்சி வாக்கியம், தன்வினை-பிறவினை conversions, translation English ↔ Tamil of common official terms), effective communication basics (listening, verbal/non-verbal, barriers) as asked under "Psychology – Communication Skills".

## 6. Study plan skeleton (01-Start-Here owns the details; other pages use these day ranges in their `pill day`)
90-day plan, 4 h/day: Days 1–70 learning phase (each day: about 2.5 h new topic(s), 45 min Tamil TET, 45 min Numerical/Reasoning practice), Days 71–80 mock papers 1–7 + weak-area repair, Days 81–90 papers 8–10 + revision (last-15-day strategy). Fast track (60 days): compress the learning phase to Days 1–45. Suggested learning order (interleaved):
- Tamil Grammar: Days 1–20 (45 min daily); Tamil Literature: Days 21–40 (45 min daily); Tamil revision: Days 41–70 (30 min daily).
- Numerical Analysis: Days 1–30; Reasoning/Mental Ability: Days 31–55; Communication Skills: Days 56–65.
- History: Days 1–14; Polity: Days 15–24; Geography: Days 25–34; Physics & Chemistry: Days 35–44; Biology/Nutrition/Environment: Days 45–54; Economy & Schemes: Days 55–60; Current Affairs: daily 20 min + Days 61–70 consolidation.

## 7. Mock-paper JSON (D3)
Questions go in JSON arrays in `_src/d3/parts/paper-NN-<key>-K.json` (key = tet | gk | psy; K = chunk 1,2,3…; ~20 questions per chunk). The build merges them with the section headers in `_src/d3/papers.json`.
Question object:
```json
{"n": 1, "subject": "History", "topic": "Cholas", "diff": "E|M|H", "type": "factual|conceptual|analytical|numerical|application|match|assertion-reason|statement",
 "q_ta": "தமிழ் வினா", "q_en": "English question",
 "o_ta": ["…","…","…","…"], "o_en": ["…","…","…","…"],
 "ans": "B", "exp_en": "Why B; why distractors fail.", "exp_ta": "தமிழ் விளக்கம்"}
```
- Communication-skill questions in PSY: monolingual like the real exam. English-usage questions get only q_en/o_en (plus exp_ta allowed); Tamil-usage questions get only q_ta/o_ta (plus exp_en allowed). All other Main questions are bilingual. TET questions: Tamil q_ta/o_ta required; q_en/o_en hold a short English gloss for the learner.
- Numbering: TET 1–100; GK 1–80; PSY 81–140 (continuous after GK, like the real booklet).
- Use `\n` in strings for line breaks (match-the-following lists, data tables). `**bold**` is supported.
- Matching questions: list both columns in q_ta/q_en using `\n`, with options like "a-2, b-4, c-1, d-3".
- Spread correct answers roughly evenly across A/B/C/D (about 25% each, no long runs of one letter).
- Validate: `python3 _build/build.py` must show no problems for your paper.
