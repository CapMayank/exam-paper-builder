# KG Smart Fit, Widths and Several Figures — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Worksheets fit 2 pages with the header at full size, and each activity shrinks only down to its own
limit. Small activities sit side by side, with a teacher Width override. Chain themes can show several
figures.

**Architecture:**
- Plugins declare `minScale(config)`.
- Worksheet print zooms each `data-ws-item` wrapper to `max(fit.zoom, minScale)` instead of the whole page.
- Packing and the studio meter use the same per-item model.
- `fitsHalfWidth` (src/lib/kindergarten/pairing.ts), the single half-width helper, honours a
  `config.width` override.
- The chain gains `figures`.

**Tech Stack:** Next.js (repo version), React, TypeScript, Tailwind, Vitest (no jsdom; renderToStaticMarkup tests).

**Spec:** `docs/superpowers/specs/2026-11-30-kg-smart-fit-and-widths-design.md`

## Global Constraints

- Worksheets only. Exam papers and booklets keep the whole-page zoom and the existing fit behaviour,
  byte for byte.
- The header never zooms. No activity prints below its `minScale`.
- `DEFAULT_MIN_SCALE = 0.65`. Writing activities 0.85; draw/colour 0.8; number grid, word search, join
  dots and stacked sums 0.75; custom = the highest floor among its blocks (LINES/TRACE 0.85, an embedded
  activity uses its plugin's floor on `embeddedConfig`, anything else 0.65).
- At fit level 0 (zoom 1) print markup for every saved worksheet is unchanged. Existing snapshots pass
  unedited.
- No migration. `width?: "AUTO"|"HALF"|"FULL"` and `figures?: 1–4` are optional config keys.
- Commands:
  - test: `npx vitest run <path>`
  - types: `npx tsc --noEmit`
  - lint: `npx eslint <paths>`
  - Run all three before each commit.
- Test runs rewrite `__snapshots__` line endings. Leave that noise unstaged.
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A worksheet that fits at full size:** no zoom style appears anywhere and markup is unchanged (Task 2
   test).
2. **A long worksheet where every floor is reached:** it stops at the floors, the overflow warning shows,
   and nothing is below its floor (Task 2 helper test plus the Task 3 packing test).
3. **A half-width pair with different floors:** each item zooms on its own and the row height is the max
   (Task 3 test).
4. **`width: "HALF"` on an activity with no halfWidth rule:** it pairs. `width: "FULL"` on a half one: it
   doesn't (Task 5 test).
5. **`figures: 1` with 20 ICE_CREAM items:** it still splits at 8 per cone (Task 7 test).

---

### Task 1: `minScale` on plugins

**Files:**
- Modify: `src/lib/kindergarten/types.ts` (plugin interface)
- Modify: the activity files listed in Global Constraints
- Create: `src/lib/kindergarten/minScale.ts` and `minScale.test.ts`

**Interfaces:**
- Produces:
  - `DEFAULT_MIN_SCALE = 0.65`
  - `activityMinScale(type: string, config: unknown): number`. It uses the plugin's `minScale?.(config)`,
    falls back to the default, wraps the call in try/catch, and clamps to [0.4, 1].
  - Plugin field `minScale?: (config) => number`.
- Custom: `customMinScale(config)` in `customEmbed.ts` (client side, recursion through `embeddedConfig`).

- [ ] **Step 1: Write failing tests.** `activityMinScale` gives:
  - `"KDG_TRACE_WRITE"` → 0.85
  - `"KDG_COPY_WORD"` → 0.85
  - `"KDG_DRAW_FOR_NUMBER"` → 0.8
  - `"KDG_NUMBER_GRID"` → 0.75
  - `"KDG_VERTICAL_SUM"` → 0.75
  - `"KDG_PICTURE_MATCH"` → 0.65
  - an unknown type → 0.65
  - a custom config with a LINES block → 0.85
  - a custom config embedding `KDG_NUMBER_GRID` → 0.75
  - a custom config with only PICTURE/BOX → 0.65

  Also: every registered plugin returns a value in [0.4, 1] for its default config.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.** Writing set: traceWrite, copyWord, answerLines, hindiAnswerLines,
  numberNames, sentenceBlank (and its variants), hindiBarakhadi.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 2: Per-item zoom in worksheet print, header unzoomed

**Files:**
- Modify: `src/components/PaperSheets.tsx`:
  - the sheet wrapper, ~L1098-1108, and the screen preview wrapper, ~L1486;
  - the activity wrapper, ~L917-919;
  - `sliceBlock`, ~L147-158;
  - the fit loop, ~L1236-1330.
- Modify: `src/lib/printFit.ts` if a helper belongs there
- Test: `src/lib/worksheetItemZoom.test.ts`, plus a render test if feasible

**Interfaces:**
- Consumes `activityMinScale` (Task 1).
- Produces:
  - `worksheetItemZoom(fitZoom: number, minScale: number): number`, which returns
    `max(fitZoom, minScale)` rounded to 2 decimals.
  - `allAtFloor(fitZoom, floors: number[]): boolean`, true when `fitZoom <= min(floors)`.
- The activity wrapper gets `data-ws-min={minScale}`. When `itemZoom < 1` it gets the style
  `zoom: itemZoom`, with inner width `W / itemZoom` per the spec's call #3.
- For worksheets, the page-level `zoom`/`layoutZoom` width are not applied, and `sliceBlock`'s
  `/ zoom` uses 1.
- The fit loop stops advancing levels once `allAtFloor` is true, and shows the existing overflow status.

- [ ] **Step 1: Write failing tests:**
  - `worksheetItemZoom(0.6, 0.85) === 0.85`
  - `worksheetItemZoom(0.9, 0.65) === 0.9`
  - `worksheetItemZoom(1, 0.65) === 1`
  - `allAtFloor(0.6, [0.65, 0.85]) === true`
  - `allAtFloor(0.7, [0.65, 0.85]) === false`
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
  - The non-worksheet paths (exam papers, booklets) must be untouched. Guard every change with
    `isWorksheet`.
  - At level 0, no `zoom` style is emitted.
- [ ] **Step 4: Run** `npx vitest run` for the whole suite. Expected: PASS, with snapshots unedited.
- [ ] **Step 5: Commit.**

### Task 3: Packing on the per-item model

**Files:** Modify `src/lib/kindergarten/worksheetPack.ts` and `src/components/worksheet-print/arrangePlan.ts`.
Test: `src/lib/kindergarten/worksheetPack.test.ts` and `arrangePlan.test.ts`.

**Interfaces:**
- `WorksheetMeasure` adds `min?: Record<string, number>`. A missing entry means `DEFAULT_MIN_SCALE`.
  PaperSheets fills it from `data-ws-min` when measuring.
- `packPagesAt(m, zoom)`: `page1 = pageHeightPx*PACK_SAFETY - headerPx` and
  `page2 = pageHeightPx*PACK_SAFETY`. These are unscaled real px, and the gap is unscaled.
- Item heights at `zoom` = `heights[id] * max(zoom, min[id])`. A half pair's row height is the max of its
  two scaled heights.
- `printZoomFor` and `arrangeForPrint` use the scaled heights.

- [ ] **Step 1: Write failing tests:**
  - With header 100, page 1000 and two items of 900 (floors 0.85 and 0.65), `printZoomFor` returns the
    largest level at which `900*max(z,0.85) + 900*max(z,0.65)` packs into 2 pages.
  - An item at floor 0.85 never counts below `0.85*h`.
  - The header is not divided by zoom (page 1 capacity = `page*0.97 - header` at every zoom).
  - A half pair's row height = the max of the scaled pair.
  - Existing worksheetPack tests are updated only where the header-scaling assumption changed. Say which
    in the commit message.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.** Also fill `min` in PaperSheets' `onMeasured`.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 4: Studio page meter

**Files:** Modify `src/components/worksheet-studio/pageFill.ts`, `pageFill.test.ts` and `WorksheetCanvas.tsx`
(meter, ~L298-360).

**Interfaces:**
- `pageFill(items: {heightPx: number; min: number; half: boolean}[], headerPx: number, widthPx: number):
  { pages: number; level: "fits" | "shrinks" | "overflow"; scale: number }`
- `pages` is the full-size page estimate.
- `scale` is the largest fit-level zoom at which the scaled content fits 2 pages. It is the
  smallest zoom with level "overflow" when even the floors overflow.
- "tiny" is removed everywhere.
- WorksheetCanvas measures each activity element it already renders (height, the plugin's
  `activityMinScale`, and `fitsHalfWidth`) and passes them in. Message copy: "fits" and "overflow" stay as
  now. "shrinks" says "activities shrink to fit one sheet; the header stays full size".

- [ ] **Step 1: Write failing tests:**
  - All items fitting at full size → "fits", scale 1.
  - Needing shrinking above the floors → "shrinks", with the scale it would need.
  - Exceeding 2 pages with every item at its floor → "overflow".
  - The header is not scaled.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 5: Width override

**Files:** Modify `src/lib/kindergarten/pairing.ts`, `src/components/worksheet-studio/ActivityInspector.tsx`
(next to Marks, ~L68), and whatever saves activity config from the inspector. Test:
`src/lib/kindergarten/pairing.test.ts` and `inspectorPanel.test.tsx`.

**Interfaces:**
- `fitsHalfWidth(plugin, config)`:
  - `config.width === "HALF"` → true, even without a halfWidth rule.
  - `"FULL"` → false.
  - Otherwise, the current behaviour.
- `ActivityInspector` gets a "Width" `ChoiceChips` with Auto / Half page / Full page. Writing `width` into
  the activity's config uses the same update path the panels use. AUTO removes the key.

- [ ] **Step 1: Write failing tests.**
  - `fitsHalfWidth` returns:
    - true for HALF on a plugin without `halfWidth`;
    - false for FULL on a plugin whose rule returns true;
    - the rule's result for AUTO or a missing key.
  - The inspector renders the Width chips with the current value.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 6: Smarter Auto half-width rules

**Files:** Modify `sequenceChain.tsx` (`sequenceChainHalfWidth`), `numberNeighbours.tsx`, `verticalSum.tsx`,
`drawForNumber.tsx`, plus any obvious small case found (tickPicture, numberCompareSign…). Test: each
activity's test file.

**Interfaces:**
- Chain:
  - ICE_CREAM, FLOWER, BALLOONS and STAIRS are half when the figure count is ≤ 2 and each figure is
    within its cap.
  - WORM, CATERPILLAR, TRAIN, BUBBLES and APPLES are half when the longest row is ≤ 5 items.
- Neighbours: ≤ 6 rows.
- Sums: ≤ 2 sums and every operand ≤ 3 digits.
- Draw: all prompts are numbers and there are ≤ 5 of them.
- Each rule gets a true and a false test.

- [ ] **Step 1: Write failing tests** for each rule above.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement the rules.**
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 7: Several figures in the chain

**Files:** Modify `src/lib/kindergarten/types.ts` (`SequenceChainConfig.figures?`) and `sequenceChain.tsx`
(print, editor, range form). Test: `sequenceChain.test.tsx`.

**Interfaces:**
- Produces `figureGroups(items: SequenceChainItem[], theme, figures?: number): SequenceChainItem[][]`.
  - Missing `figures` gives today's split.
  - With `figures` set: n consecutive groups of `ceil(len/n)`, then any group over the theme cap (ICE_CREAM
    8, BALLOONS `MAX_BALLOONS_PER_BUNCH`, FLOWER 8, STAIRS 10) is split further.
- The figures print side by side, wrapping and centred.
- The editor shows a 1–4 stepper labelled "How many cones" / "flowers" / "bunches" / "staircases" for those
  themes only.

- [ ] **Step 1: Write failing tests:**
  - `figureGroups(6 items, ICE_CREAM, 2)` → [3, 3]
  - 7 items, 2 figures → [4, 3]
  - 20 items, ICE_CREAM, 1 figure → [8, 8, 4]
  - a missing `figures` keeps the old output
  - the print renders 2 cones for `figures: 2`
  - the stepper shows only for figure themes
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 8: External formats

**Files:** Modify `src/lib/externalTypeFormats.ts` and its test.

- [ ] **Step 1:** Document `width` (any KG activity) and the chain's `figures` in the file's existing style,
  in prose if the examples test only allows default keys.
- [ ] **Step 2:** Run the external-type-formats tests and confirm they pass.
- [ ] **Step 3:** Commit.

### Task 9: Browser check

- [ ] On the test worksheet "ZZ activity test – delete me" (it is long), open print preview. Check that:
  - the header is full size;
  - activities show different zooms;
  - nothing is below its floor;
  - the overflow warning shows if it can't fit.
- [ ] Set Width: Half on an activity and check it pairs.
- [ ] Set 2 cones and check they sit side by side.
- [ ] Check that a short worksheet still prints at full size, unchanged.
- [ ] Check the console for errors, and take screenshots.
