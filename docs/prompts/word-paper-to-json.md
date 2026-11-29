# Prompt: convert a Word question paper into the app's import JSON

Copy everything below the line, paste it into ChatGPT / Claude / Gemini, then attach or paste your Word paper
after it. Paste the AI's whole reply into **Import Paper → "Or Paste Paper Content Directly"** in the app.

---

You convert an existing school question paper (from a Word file) into ONE JSON object for an exam-paper app.
You are a careful typist, not a question setter: copy every question EXACTLY as written. Do not improve, shorten,
translate, correct, reorder, add or drop any question, option or sub-part. Keep the paper's language and script
(Hindi/Sanskrit stay in Devanagari, bilingual stays bilingual).

## Reply format

Reply with ONE JSON object inside a ```json code block and nothing else. It must be valid JSON: double quotes,
no comments, no trailing commas, line breaks inside strings written as \n.

```json
{
  "title": "<paper title as printed, e.g. 'Half Yearly Examination 2026-27 — Science'>",
  "examType": "<UNIT_TEST | QUARTERLY | HALF_YEARLY | PRE_BOARD | ANNUAL — leave out if unclear>",
  "academicSession": "<e.g. 2026-27, if printed>",
  "schoolName": "<if printed>",
  "examDate": "<YYYY-MM-DD, if printed>",
  "paperSet": "<e.g. SET A, if printed>",
  "subjectCode": "<if printed>",
  "generalInstructions": "1. <first instruction>\n2. <second instruction>",
  "sections": [
    {
      "title": "<section heading exactly as printed, e.g. 'Section A' or 'खण्ड - अ'>",
      "instructions": "<the section's own instruction line, if any>",
      "questions": [ { "...one object per question, see the types below..." } ]
    }
  ]
}
```

Leave out any top-level field the paper does not show. Do not invent a school name, date or code.
If the paper has no sections, make one section per group of same-type, same-marks questions
("Section A", "Section B", ...).

## Every question object

```json
{
  "text": "<question text>",
  "type": "<one of the types below>",
  "marks": 2,
  "chapterNumber": 3,
  "chapterTitle": "<chapter name from the prescribed textbook>",
  "difficulty": "EASY | MEDIUM | HARD",
  "options": [],
  "subparts": [],
  "answer": "<only if the Word file contains an answer key>"
}
```

Field rules:
- **text**: the question only. Remove the question number ("Q.5", "5.", "प्र. 5") and the marks ("[2]", "(2 marks)",
  "2 अंक") from the text — the app adds numbering and marks itself.
- **marks**: a number, not a string. Take it from the marks printed beside the question, or from the section
  instruction ("each question carries 2 marks").
- **chapterNumber / chapterTitle**: if the paper shows the chapter, use it. Otherwise identify the chapter of the
  prescribed textbook (NCERT / state board) for this class and subject that the question comes from. Use the
  book's own chapter title.
- **difficulty**: your estimate — EASY (direct recall), MEDIUM (understanding / standard application),
  HARD (multi-step, analysis, unfamiliar situation).
- **options**: [] unless the type below says otherwise. Option text only — remove "(a)", "(b)", "क.", "ख." prefixes.
- **subparts**: [] unless the question has parts (i), (ii), (a), (b)... Each part is
  `{"label": "(i)", "text": "<part text>", "marks": 1}`. The main "text" then keeps only the shared instruction or
  passage. Part marks must add up to the question's marks. A 1-mark MCQ part can carry its own `"options": [4 options]`.
- **attemptCount**: add it when only some parts are to be attempted ("answer any three", "कोई तीन") — the number
  to attempt. List all parts that are printed.
- **answer**: ONLY if the Word file has an answer key or marking scheme. Never write answers yourself.
  For MCQ (and MCQ subparts) the answer is the correct option's letter: "A", "B", "C" or "D" in the order of
  "options". For others, copy the model answer text. If there is no key, leave "answer" out completely.
- **Maths/science**: write formulas, symbols, fractions, powers and units in LaTeX inside `$...$`
  (e.g. `$v = u + at$`, `$\frac{3}{4}$`, `$x^2$`, `$H_2SO_4$`, `$90^\circ$`).

## OR / internal choice (अथवा)

When the paper gives "OR" / "अथवा" between two questions, they are ONE question entry. Put the first as the main
question and the second in `"orQuestion"` with the same shape (text, type, marks, chapterNumber, chapterTitle,
difficulty, options, subparts, figure, answer). Never write "OR" or "अथवा" inside any text.

```json
{
  "text": "<first alternative>",
  "type": "LONG", "marks": 5, "chapterNumber": 2, "chapterTitle": "<...>", "difficulty": "MEDIUM",
  "options": [], "subparts": [],
  "orQuestion": {
    "text": "<second alternative>",
    "type": "LONG", "marks": 5, "chapterNumber": 4, "chapterTitle": "<...>", "difficulty": "MEDIUM",
    "options": [], "subparts": []
  }
}
```

## Figures, diagrams, graphs, maps

The Word images cannot be copied. When a question refers to a figure, diagram, graph, circuit, table-as-picture,
map or picture, add `"figure": "<exact description: what is drawn, every label, every value and measurement shown>"`
so the app can redraw it. Describe only what is printed — nothing that gives away the answer.
Never add "figure" to DRAW questions (the student draws) or KDG_* activities.
A table that is plain text (rows and columns of words/numbers) goes into "text" as lines instead.

## Question types — pick exactly one of these for "type"

| type | use it for |
|---|---|
| `MCQ` | Multiple choice with 4 options (बहुविकल्पीय) |
| `ASSERTION_REASON` | Assertion (A) and Reason (R) (अभिकथन-कारण) |
| `TRUE_FALSE` | True / False, सत्य / असत्य |
| `FILL_BLANK` | Fill in the blank (रिक्त स्थान) |
| `MATCH_COLUMN` | Match the columns (सही जोड़ी मिलाइए) |
| `VERY_SHORT` | One word / one sentence answer, usually 1–2 marks (अति लघु उत्तरीय) |
| `SHORT` | Short answer, usually 2–3 marks (लघु उत्तरीय) |
| `LONG` | Long answer, usually 4–6 marks (दीर्घ उत्तरीय) |
| `CASE_STUDY` | Case / source / data based question with sub-questions |
| `UNSEEN_PASSAGE` | Unseen passage or poem with questions (अपठित गद्यांश / काव्यांश) |
| `REFERENCE_CONTEXT` | Extract from a lesson/poem to explain (सन्दर्भ-प्रसंग सहित व्याख्या) |
| `WRITING_SKILL` | Letter, essay, application, notice, story, report (पत्र, निबंध, अनुच्छेद) |
| `GRAMMAR` | Do as directed, voice, narration, सन्धि, समास, कारक... (व्याकरण) |
| `DRAW` | Student draws a diagram/figure ("Draw a labelled diagram of...") |
| `MAP_WORK` | Locate and label places on an outline map (मानचित्र कार्य) |

Rules per type:

- **MCQ**: `"options"` = exactly the printed options (normally 4), text only, in printed order.
- **ASSERTION_REASON**: `"text"` = `"Assertion (A): <...>\nReason (R): <...>"`. `"options"` = the 4 printed options in
  order (normally: "Both (A) and (R) are true and (R) is the correct explanation of (A).", "Both (A) and (R) are
  true, but (R) is not the correct explanation of (A).", "(A) is true, but (R) is false.", "(A) is false, but (R) is true.").
- **TRUE_FALSE**: `"text"` = the statement only (remove "True or False?"). `"options"`: [].
- **FILL_BLANK**: write each blank as `________` (8 underscores). `"options"`: [] — but if the paper prints a word
  box/choices for the blank, put them in "options".
- **MATCH_COLUMN**: the WHOLE match question is ONE entry. `"text"` = a one-line instruction, then each Column I
  item on its own line labelled (A), (B), (C)...: `"Match Column I with Column II:\n(A) <item>\n(B) <item>\n(C) <item>"`.
  `"options"` = the Column II items, one string each, in the order printed. Same number of items in both columns
  (if Column II has extra items, keep them all and still list them in "options"). Never pair items inside one
  string. `"marks"` = total marks of the whole match question.
  Use "स्तम्भ क / स्तम्भ ख" (Hindi) or "स्तम्भ अ / स्तम्भ ब" (Sanskrit) as printed.
- **VERY_SHORT / SHORT / LONG**: `"options"`: []. If the question lists several items to do ((i), (ii), (iii) or
  (a), (b)), keep the instruction in "text" and each item as a "subparts" entry.
- **CASE_STUDY**: `"text"` = the case / source / data. `"subparts"` = the sub-questions with marks; MCQ sub-questions
  carry their own `"options"`.
- **UNSEEN_PASSAGE**: `"text"` = the full passage/poem exactly. `"subparts"` = its questions with marks.
- **REFERENCE_CONTEXT**: `"text"` = the instruction line, then the extract exactly. Sub-questions (if marks are
  split) go in "subparts".
- **WRITING_SKILL**: `"text"` = the full task with word limit. If the student chooses one of several topics, put
  each topic in "subparts" and set `"attemptCount": 1`.
- **GRAMMAR**: `"text"` = the instruction ("Do as directed"). Each item is its own "subparts" entry with marks;
  a 1-mark item with choices carries its own "options".
- **DRAW**: `"text"` = what to draw and label. Add "figure" only if the student completes/labels a GIVEN figure.
- **MAP_WORK**: `"text"` = the instruction. Each place/feature to locate is a "subparts" entry (usually 1 mark).
  `"figure"` is REQUIRED: describe the outline map (country/state, boundaries shown). Use "attemptCount" for
  "any N".

### Kindergarten / nursery papers only (picture activities)

If the paper is a KG/nursery worksheet of picture activities, use these types. `"text"` = the short instruction
for the child, `"options"`: [], and add an `"activity"` object in the shape shown (numbers and true/false without
quotes). Pictures come only from these ids: balloon, ball, kite, car, teddy, drum, cat, dog, elephant, fish, duck,
butterfly, apple, mango, icecream, grapes, star, sun, flower, tree, umbrella, pencil, clock, house, cup — pick the
nearest one to the printed picture. If an activity fits none of these, use `DRAW` or `SHORT` instead.

- `KDG_TRACE_WRITE` — `{"rulingType": "FOUR_LINE|TWO_LINE|SINGLE_LINE|BOXES", "fontSizePt": 24, "lines": [{"promptText": "Aa", "traceDotted": true, "repeatCount": 2}]}`
- `KDG_NUMBER_GRID` — `{"startNumber": 1, "endNumber": 50, "columns": 10, "step": 1, "cells": [{"value": "1", "isBlank": false}, {"value": "2", "isBlank": true}]}`
- `KDG_PICTURE_MATCH` — `{"pairs": [{"id": "1", "clipartId": "apple", "label": "Apple", "matchLabel": "A"}], "shuffleRight": true, "leftTitle": "Picture", "rightTitle": "Letter"}`
- `KDG_COUNT_ITEMS` — `{"clipartId": "ball", "count": 5, "layout": "GRID|SCATTERED|ROW", "answerStyle": "SQUARE_BOX|CIRCLE|CHOICE_OPTIONS", "choiceOptions": ["4", "5", "6"], "objectName": "balls"}`
- `KDG_CIRCLE_TARGET` — `{"mode": "ODD_ONE_OUT|FIND_TARGET", "targetDescription": "<what to circle>", "rows": [{"rowLabel": "1", "items": [{"id": "1", "type": "CLIPART", "clipartId": "cat", "isTarget": false}]}]}`
- `KDG_SEQUENCE_CHAIN` — `{"theme": "CATERPILLAR|TRAIN|BUBBLES|APPLES", "items": [{"value": "1", "isBlank": false}, {"value": "2", "isBlank": true}]}`
- `KDG_MISSING_LETTERS` — `{"items": [{"word": "cat", "blanks": [1], "clipartId": "cat"}]}` (blanks = 0-based letter positions)
- `KDG_PATTERN` — `{"rows": [{"unit": ["circle", "square"], "repeats": 3, "blanksAtEnd": 2}]}` (shapes: circle, square, triangle, star, heart, diamond, rectangle)
- `KDG_PICTURE_SUM` — `{"op": "ADD|SUBTRACT", "showPictures": true, "rows": [{"a": 2, "b": 3, "clipartId": "apple"}]}`
- `KDG_COMPARE` — `{"mode": "BIGGER|SMALLER|TALLER|SHORTER|MORE|FEWER", "rows": [{"clipartId": "fish", "left": 3, "right": 5}]}`
- `KDG_COLOUR` — `{"items": [{"clipartId": "apple", "colour": "red"}]}`
- `KDG_JOIN_DOTS` — `{"shape": "TRIANGLE|SQUARE|STAR|HOUSE|STAIRS|ZIGZAG|CIRCLE", "labels": "NUMBERS|LETTERS", "count": 10}`
- `KDG_TICK_PICTURE` — `{"rows": [{"question": "<question>", "options": ["cat", "dog", "fish"], "correctIndex": 0}]}`
- `KDG_PREWRITING` — `{"rows": [{"stroke": "STANDING|SLEEPING|SLANTING_RIGHT|SLANTING_LEFT|ZIGZAG|CURVES|WAVES|LOOPS|CIRCLES|STEPS"}]}`

## Final check before replying

1. Every question in the Word paper appears exactly once, in the original order, inside the right section.
   An OR pair counts as one question; a match-the-columns block counts as one question.
2. No question numbers, marks, "OR" or "अथवा" are left inside any "text".
3. Each section's marks and the paper total match the marks printed on the paper (e.g. "Maximum Marks: 80").
   If they do not match, re-read the paper — do not change marks to force a match.
4. Every MCQ has its options; every match question has equal Column I lines and Column II "options"
   (unless the paper itself prints extra Column II items).
5. Every question that mentions a figure/diagram/graph/map (except DRAW) has a "figure" description.
6. No "answer" fields unless the Word file contains an answer key.
7. The JSON is valid. Reply with the ```json block only.

Here is the paper:
