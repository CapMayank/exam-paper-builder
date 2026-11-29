# Custom Activity: More Item Shapes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 11 nursery item shapes to the custom activity, grouped in the panel, with two small optional block settings.

**Architecture:** Shapes stay templates of existing block kinds (`customShapes.ts`). `PICTURE` gains optional `count`, `BOX` gains optional `big`; `normalizeCustomConfig` keeps them, the print body renders them, and on the page the picture count gets −/+ while editing. The panel's single "Item looks like" row becomes three headed groups.

**Tech Stack:** React, Tailwind, vitest + `react-dom/server`.

**Spec:** `docs/superpowers/specs/2026-11-29-custom-more-shapes-design.md`

## Global Constraints

- Existing worksheets print unchanged: the custom print snapshot (`activities/__snapshots__/custom.test.tsx.snap`) must still pass untouched.
- `PICTURE.count` is 1–10 (absent = 1); `BOX.big` boolean (absent = false). No other new fields, no new block kinds.
- Shape ids, labels and groups exactly as in the spec table; existing 8 shapes keep their ids/labels and get the groups the spec lists. Group headings: "Letters & words", "Numbers", "Pictures".
- Odd one out samples: apple, mango, car, grapes (no banana clipart exists).
- On-page picture count controls: labels "Fewer" / "More", only while editing, absolutely positioned (no layout change).

## Review Focus

1. A saved config with `count: 0`, `count: 99` or a string — clamps to 1–10, prints. → Task 1 normalize test.
2. Switching from "Count and write" to "Picture + box" — the extra copies go away (shape blocks have no count) but the picture stays. → Task 2 `applyShape` test.
3. "+ piece" Picture on a shape — added picture has no count (prints once). → Task 2 test via `addPiece`.
4. A big box at 4 per row — stays inside its cell. → Task 1 markup test (`w-full`).
5. Panel with "Your own shape" — still shown once, after the groups. → Task 3 test.

---

### Task 1: Picture copies and big box

**Files:**
- Modify: `src/lib/kindergarten/customActivity.ts` (types + `normalizeBlock`), `src/lib/kindergarten/activities/custom.tsx` (`Block` PICTURE and BOX)
- Test: `src/lib/kindergarten/customActivity.test.ts`, `src/lib/kindergarten/activities/custom.test.tsx`

**Interfaces:**
- Produces: `{ kind: "PICTURE"; …; count?: number }`, `{ kind: "BOX"; …; big?: boolean }`; `export const MAX_PICTURE_COPIES = 10`.

- [ ] **Step 1: Failing tests**
  - `normalize keeps and clamps picture copies` — `{kind:"PICTURE",size:"M",count:99}` → `count: 10`; `count: 0` → no `count` key (1 = default); `count: "x"` → no `count`; `count: 3` → 3. `{kind:"BOX",count:1,big:true}` keeps `big: true`; `big: "yes"` → no `big`.
  - `prints picture copies` — one cell `[{kind:"PICTURE",clipartId:"apple",size:"M",count:3}]` → markup has 3 apple SVGs (`match(/<svg/g)` length 3).
  - `prints a big box across the cell` — `[{kind:"BOX",count:3,big:true}]` → exactly one `border-dashed` box whose class contains `w-full` and `min-h-24`.
  - `picture copies get Fewer/More on the page` — via `renderEditing` with a count-3 picture: contains `aria-label="Fewer"` and `aria-label="More"`; without context: neither.
- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/customActivity.test.ts src/lib/kindergarten/activities/custom.test.tsx` — Expected: new tests FAIL, snapshot PASS.
- [ ] **Step 3: Implement.** PICTURE with `count > 1` renders the existing picture element `count` times inside `<span className="inline-flex flex-wrap gap-1">`; count 1/absent renders exactly as today. In edit mode the copies' wrapper gets floating − / + (`Fewer`/`More`, clamp 1–10) like Compare's nudge. BOX `big` renders one `<span className="block min-h-24 w-full rounded-md border-2 border-dashed border-slate-500" />` (answer key text inside when `showKey`).
- [ ] **Step 4: Run** `npm test` — Expected: PASS, snapshot unchanged.
- [ ] **Step 5: Commit** `feat(kindergarten): picture copies and big drawing box in custom activities`

---

### Task 2: Eleven new shapes with groups

**Files:**
- Modify: `src/lib/kindergarten/customShapes.ts`
- Test: `src/lib/kindergarten/customShapes.test.ts`

**Interfaces:**
- Consumes: Task 1 fields.
- Produces: `ShapeId` extended with `NUMBER_BOXES | BEFORE_AFTER | COUNT_WRITE | PICTURE_SUM | NUMBER_DRAW | PICTURE_CIRCLE_WORD | TRACE_WRITE | LETTER_WORDS | WORD_DRAW | YES_NO | ODD_ONE_OUT`; `export type ShapeGroup = "Letters & words" | "Numbers" | "Pictures"`; each `SHAPES` entry gains `group: ShapeGroup`; `export const SHAPE_GROUPS: ShapeGroup[] = ["Letters & words", "Numbers", "Pictures"]`.

- [ ] **Step 1: Failing tests**
  - Update `has the 8 shapes in order` → `has 19 shapes`: labels of the 8 unchanged at the start, then the 11 in spec-table order; every shape has a group from `SHAPE_GROUPS`; group counts Letters & words 7, Numbers 5, Pictures 7.
  - Existing `startWithShape gives three items of that shape` now covers all 19 (loop is over `SHAPES`).
  - `count and write starts with 3 copies` — `startWithShape("COUNT_WRITE").cells[0].blocks[0]` has `count: 3`.
  - `picture sum has two picture groups` — kinds `PICTURE,TEXT,PICTURE,TEXT,BOX`, texts `+` and `=`, counts 2 and 1.
  - `odd one out samples` — clipart ids `apple, mango, car, grapes` in cell 0.
  - `shared kinds resolve by stored shape` — `shapeOf(startWithShape("COUNT_WRITE"))==="COUNT_WRITE"` and `shapeOf(startWithShape("PICTURE_BOX"))==="PICTURE_BOX"`.
  - `switching away drops copies, keeps the picture` — `applyShape(startWithShape("COUNT_WRITE"),"PICTURE_BOX")` cell 0 picture `count` undefined, `clipartId` unchanged.
  - `added picture piece prints once` — `addPiece(startWithShape("WORD_LINE"),"PICTURE")` last block has no `count`.
- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/customShapes.test.ts` — Expected: new tests FAIL.
- [ ] **Step 3: Implement** the shapes with the spec's blocks and samples (numbers as `TEXT` size L bold; YES_NO choices `style: "TICK"`; NUMBER_DRAW/WORD_DRAW box `big: true`). `reshape` keeps the item's first picture's `clipartId`/`customImageUrl` but takes `count` from the new shape's block (so copies follow the shape). Number shapes keep their own sample numbers, not the item's first word.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(kindergarten): eleven more custom item shapes`

---

### Task 3: Grouped shape panel

**Files:**
- Modify: `src/lib/kindergarten/activities/customPanel.tsx`
- Test: `src/lib/kindergarten/activities/customPanel.test.tsx`

**Interfaces:**
- Consumes: `SHAPES`, `SHAPE_GROUPS`, `ShapeGroup`.

- [ ] **Step 1: Failing tests**
  - `shows shapes in three groups` — markup contains "Item looks like", then "Letters & words", "Numbers", "Pictures" in that order, and every one of the 19 labels.
  - `your own shape appears once after the groups` — with an added-piece config, "Your own shape" occurs once and after "Pictures".
- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/activities/customPanel.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement**: "Item looks like" heading, then one `PictureChoice` per group (its `label` = group name, smaller heading style is fine via the existing label), each with that group's tiles and the same `value`/`onChange`; a final `PictureChoice` with only "Your own shape" when `shapeOf` is null. Add previews for the 11 new shapes (small sketches, builder's call).
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run lint` on changed files — Expected: clean.
- [ ] **Step 5: Commit** `feat(kindergarten): group custom shapes in the panel`

---

### Task 4: Browser check

- [ ] In the studio (seed teacher), select a custom activity; pick each group's shapes in turn; for Count and write use More/Fewer on the page; for Number + draw that many check the big box fits at 4 in a row; open print view and confirm no edit controls; check console for errors; screenshot the panel.
