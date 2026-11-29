# Custom activity: more item shapes — design (short)

Date: 2026-11-29 · Status: approved in conversation ("keep all of them")
Builds on: `2026-11-29-kg-editing-redesign-design.md` (shapes, page editing, picture-choice panel).
Next, as its own piece of work: a "match two columns" layout.

**Why.** Teachers want more ready-made nursery question kinds in the custom activity so most worksheet
questions can be made there without a developer adding an activity in code.

**Goal.** 11 new item shapes, all from existing block kinds plus two small optional settings:

| Id | Label | Blocks (sample content) | Group |
|---|---|---|---|
| NUMBER_BOXES | Number + boxes | TEXT "2" (L, bold), BOX ×2 | Numbers |
| BEFORE_AFTER | Before / after | BOX, TEXT "5" (L, bold), BOX | Numbers |
| COUNT_WRITE | Count and write | PICTURE ×3 copies, BOX | Numbers |
| PICTURE_SUM | Picture sum | PICTURE ×2, TEXT "+", PICTURE ×1, TEXT "=", BOX | Numbers |
| NUMBER_DRAW | Number + draw that many | TEXT "3" (L, bold), BOX big | Numbers |
| PICTURE_CIRCLE_WORD | Picture + circle a word | PICTURE, CHOICES circle "cat · cot · cut" | Letters & words |
| TRACE_WRITE | Trace then write | TRACE "a b c", LINES single | Letters & words |
| LETTER_WORDS | Letter + things that start with it | TEXT "M" (L, bold), LINES single | Letters & words |
| WORD_DRAW | Word + draw it | TEXT "ball", BOX big | Pictures |
| YES_NO | Picture + Yes / No | PICTURE, TEXT "Is it small?", CHOICES tick "Yes · No" | Pictures |
| ODD_ONE_OUT | Odd one out | PICTURE ×4 (apple, banana, car, grapes) | Pictures |

Existing 8 shapes get groups: Letters & words — Word + line, Circle the right one, Trace the word, Question +
answer line; Pictures — Picture + box, Picture + line, Tick the picture, My own picture + lines. (19 in all.)

**New optional settings (additive; old configs print unchanged):**
- `PICTURE.count?: number` (1–10): the picture printed that many times in a wrapping row. On the page, while
  editing, − / + float over the pictures (labels "Fewer" / "More").
- `BOX.big?: boolean`: one large empty box (full cell width, about 24 mm tall) for drawing; ignores `count`.

**Panel.** "Item looks like" shows three headed groups of tiles (Letters & words, Numbers, Pictures) instead of
one long row; "Your own shape" stays at the end when no shape matches.

**Shape detection.** Several shapes share block kinds (e.g. Picture + box and Count and write). The stored
`shape` decides which one is picked; block kinds only confirm it still fits (existing `shapeOf`).

**Non-goals.** New block kinds; the matching layout; per-shape on-page controls beyond the picture count.

**Anti-goals.** Any change to how existing worksheets print; a panel teachers have to scroll through to find a
shape.

**Approaches.** (1, picked) New shapes from existing blocks + two optional settings — cheap, no migration.
(2) New block kinds per question type — more code, more to learn in "+ piece". (3) Separate built-in plugins
per question — back to needing a developer for each.

**Left to the builder.** Tile previews; exact big-box height; sample words and pictures beyond those listed.
