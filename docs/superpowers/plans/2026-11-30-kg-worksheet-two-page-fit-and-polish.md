# KG Worksheet Two-Page Fit and Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every KG worksheet prints on 2 pages at one shared size, with a compact header and tidier activities.

**Architecture:**
- Remove per-activity print floors so `activityMinScale` returns one shared floor (the last `WORKSHEET_FIT_LEVELS` zoom). The existing fit loop in `PaperSheets.tsx` then keeps shrinking every activity together until real pagination gives ≤ 2 pages.
- Shrink the header.
- Add a shared row-number marker, and fix the layouts of Count & match, Draw shapes and the 1–100 grid.
- Finish with an in-app audit of every activity against the user's LKG Maths sample.

**Tech Stack:** Next.js / React 19, TypeScript, Tailwind, Vitest (`renderToStaticMarkup`), the in-app browser for print preview.

**Spec:** `docs/superpowers/specs/2026-11-30-kg-worksheet-two-page-fit-and-polish-design.md`

## Global Constraints

- Worksheets only (`curriculumMode === KG_WORKSHEET`, pre-primary header). Exam papers are unchanged.
- One shared zoom per worksheet. The smallest zoom is the last `WORKSHEET_FIT_LEVELS` zoom (0.4).
- Row numbers print as `(1)`, `(2)`… in the style Count & match already uses (`text-sm font-bold text-slate-500`). They are on unless the config sets `rowNumbers: false`.
- No database migration. Review every changed snapshot; never update one blindly.
- Read `node_modules/next/dist/docs/` before using any Next API (AGENTS.md).

## Review Focus

- A worksheet that already fitted on 1–2 pages must not grow or shrink. The shared zoom stays 1 when it fits. Task 2 test: pageFill at zoom 1.
- A custom activity that embeds activities, which used to raise its floor: it now shrinks like everything else and nothing inside overflows. Task 2 test plus the Task 7 audit.
- Count & match with counts 1 and 10 in the same activity at half width: no picture leaves its box. Task 4 test plus the audit.
- Draw shapes with a long label ("Rectangle") next to a short one ("Cone"): the boxes share one left edge and one width. Task 5 test.
- A saved config with no `rowNumbers` key shows numbers, and `rowNumbers: false` hides them. Task 3 test.

---

### Task 1: Compact header with Marks and Signature

**Files:**
- Modify: `src/lib/kindergarten/components/WorkbookHeader.tsx`
- Modify: `src/components/PaperSheets.tsx:303-311` (pass `totalMarks={total}`; `total` is at line 250)
- Test: `src/lib/kindergarten/components/workbookHeader.test.tsx` (new)

**Interfaces:**
- Produces: a new `WorkbookHeaderProps.totalMarks?: number` prop.

Layout:
- The logo box is `w-11 h-11` (was `w-14 h-14`).
- The school name is `text-lg`. The exam line and class badge sit on one row under the school name.
- The details card is a single flex row: Name (flex-1), Sec, Roll No, `Marks: ____ / {totalMarks}`, Signature. It has `p-1.5`, not `p-2.5`.
- Remove the Rating and Teacher's Remarks markup completely.
- Reduce the outer `pb-3` to `pb-2`.

- [ ] **Step 1: Failing tests**

```tsx
it("has no rating or teacher's remarks", () => {
  const html = renderToStaticMarkup(<WorkbookHeader totalMarks={50} />);
  expect(html).not.toMatch(/Rating|Remarks|Excellent/);
});
it("has marks out of the total and a signature", () => {
  const html = renderToStaticMarkup(<WorkbookHeader totalMarks={50} />);
  expect(html).toContain("Marks:");
  expect(html).toContain("/ 50");
  expect(html).toContain("Signature:");
});
it("leaves the total out when there is none", () => {
  expect(renderToStaticMarkup(<WorkbookHeader totalMarks={0} />)).not.toContain("/ 0");
});
```

- [ ] **Step 2:** Run `npx vitest run src/lib/kindergarten/components/workbookHeader.test.tsx`. Expect FAIL.
- [ ] **Step 3:** Implement the header as above, and pass `totalMarks` from `PaperSheets`.
- [ ] **Step 4:** Run the same command, plus `npx vitest run src/components`. Expect PASS. Review any changed snapshot: it should show only header changes.
- [ ] **Step 5: In-app check.** Open the print preview of the LKG Maths worksheet (the one the PDF came from; find it with `/api/papers`). Measure the `kdg-header` block height before and after with `javascript_tool`. Expect at least 30% less. Ledger both numbers.
- [ ] **Step 6:** Commit `feat(kindergarten): compact worksheet header with marks and signature`.

### Task 2: One shared print size

**Files:**
- Modify: `src/lib/kindergarten/minScale.ts`. `DEFAULT_MIN_SCALE` becomes `WORKSHEET_MIN_SCALE`, equal to the last `WORKSHEET_FIT_LEVELS[...].zoom`; keep the `DEFAULT_MIN_SCALE` export as an alias. `activityMinScale(type, config)` returns it for every type and no longer reads the plugin.
- Modify: remove the `minScale` field from `types.ts:66-70` and from every plugin. Run `grep -rn "minScale:" src/lib/kindergarten/activities` to find them: answerLines, colourPicture, custom, drawForNumber, hindiBarakhadi, joinDots, numberGrid, sentenceBlank, traceWrite, verticalSum, wordSearch, and any variants that spread them.
- Modify: `src/lib/kindergarten/customEmbed.ts`. Delete `customMinScale` / `customMinScaleAt` and their `MAX_CUSTOM_MIN_SCALE_DEPTH`. Their callers then use `activityMinScale`.
- Modify tests:
  - `src/lib/kindergarten/minScale.test.ts`: rewrite to the new rule.
  - `worksheetPack.test.ts`: keep the per-item floor tests (the packer still accepts `m.min`); fix only `DEFAULT_MIN_SCALE` value assumptions.
  - `pageFill.test.ts`
  - `printFit.test.ts`: only if it asserts floors.

**Interfaces:**
- Produces: `WORKSHEET_MIN_SCALE: number` (0.4) and `activityMinScale(type: string, config: unknown): number` (always `WORKSHEET_MIN_SCALE`).

- [ ] **Step 1: Failing tests** in `minScale.test.ts`:

```ts
it("gives every activity the same floor: the smallest print size", () => {
  expect(WORKSHEET_MIN_SCALE).toBe(WORKSHEET_FIT_LEVELS.at(-1)!.zoom);
  for (const p of getAllKindergartenActivities()) expect(activityMinScale(p.type, p.defaultConfig("English")), p.type).toBe(WORKSHEET_MIN_SCALE);
});
it("a custom activity with lines or an embedded grid gets the same floor", () => {
  expect(activityMinScale("KDG_CUSTOM", customCfg([{ kind: "LINES", ruling: "FOUR_LINE", count: 1 }]))).toBe(WORKSHEET_MIN_SCALE);
});
it("no plugin declares its own floor any more", () => {
  for (const p of getAllKindergartenActivities()) expect("minScale" in p, p.type).toBe(false);
});
```

Also add to `pageFill.test.ts`: a worksheet whose content fits at zoom 1 still returns `scale: 1, level: "fits"`. Another, whose content needs about 2.6 pages at zoom 1 with old-style floor `min: 0.8` items, now returns `level: "shrinks"` with a scale below 0.8 (pass `min: WORKSHEET_MIN_SCALE`, which is what the studio now sends).

- [ ] **Step 2:** Run `npx vitest run src/lib/kindergarten/minScale.test.ts src/components/worksheet-studio/pageFill.test.ts`. Expect FAIL.
- [ ] **Step 3:** Implement. No changes are needed in `PaperSheets.tsx`: `worksheetItemZoom` and `allAtFloor` now see equal floors.
- [ ] **Step 4:** Run `npx vitest run src/lib src/components` and `npx tsc --noEmit`. Expect PASS.
- [ ] **Step 5:** Commit `feat(kindergarten): one shared print size for every worksheet activity`.

### Task 3: Row numbers

**Files:**
- Modify: `src/lib/kindergarten/activities/_shared.tsx`. Add `export function RowNumber({ n }: { n: number })`, which renders `<span data-row-number className="w-6 shrink-0 text-sm font-bold text-slate-500">({n})</span>`. Also add `export const showRowNumbers = (c: { rowNumbers?: boolean }) => c.rowNumbers !== false`.
- Modify: `countMatch.tsx`, to use `RowNumber` instead of its inline span (behaviour unchanged).
- Modify: each of `circleNumber.tsx`, `countItems.tsx` (the count-and-write rows mode), `numberNeighbours.tsx` and `verticalSum.tsx`:
  - add `rowNumbers?: boolean` to its config type
  - render `<RowNumber n={i + 1} />` before each row (for verticalSum, above each sum) when `showRowNumbers(config)` is true
  - add a `ToggleRow` "Number the rows" in the editor (advanced section, or in the panel when the plugin has a `renderPanel`) that sets `rowNumbers` to `false` or removes the key
- Test: `src/lib/kindergarten/activities/rowNumbers.test.tsx` (new)

- [ ] **Step 1: Failing tests.** For each of the four plugin types:

```tsx
it.each(["KDG_CIRCLE_NUMBER", "KDG_COUNT", "KDG_NUMBER_NEIGHBOURS", "KDG_VERTICAL_SUM"])("%s numbers its rows by default and can hide them", (type) => {
  const p = getKindergartenActivity(type)!;
  const cfg = p.defaultConfig("English") as Record<string, unknown>;
  const n = (cfg.rows ?? cfg.items ?? cfg.sums) as unknown[];   // whichever list the plugin prints as rows
  expect(print(p, cfg).match(/data-row-number/g)).toHaveLength(n.length);
  expect(print(p, { ...cfg, rowNumbers: false })).not.toContain("data-row-number");
});
```

Look up the exact type strings and row-list keys in each file first. For `countItems`, test the mode the user's sample uses: count and write in a box.

- [ ] **Step 2:** Run `npx vitest run src/lib/kindergarten/activities/rowNumbers.test.tsx`. Expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npx vitest run src/lib/kindergarten`. Expect PASS. Snapshot changes should be only the added row numbers.
- [ ] **Step 5:** Commit `feat(kindergarten): number the rows of multi-row activities`.

### Task 4: Count & match layout

**Files:**
- Modify: `src/lib/kindergarten/activities/countMatch.tsx` (`CountMatchBody`)
- Test: `src/lib/kindergarten/activities/countMatch.test.tsx`

Decisions:
- Every row's picture box has the same fixed width: `maxColumns × (pictureSize + 4) + 12` px, where `maxColumns` is the largest `clusterColumns(count)` over all rows. The box gets `shrink-0` and keeps no `min-w-0`, so it can never be squeezed smaller than its pictures.
- `pictureSize` is 28, or 22 when any count is above 6.
- The left dot sits right after the picture box (`ml-3`), not pushed with `ml-auto`. The right dot sits right before the number box. The space between the two dots is the `flex-1` drawing gap.
- The number boxes have a fixed `w-12 h-11` (`w-auto` with `min-w-12` when `useWords`).

- [ ] **Step 1: Failing tests**

```tsx
it("gives every picture box the same width, wide enough for its largest group", () => {
  const html = render({ ...countMatchDefaultConfig(), rows: [{ clipartId: "apple", count: 1 }, { clipartId: "star", count: 10 }, { clipartId: "fish", count: 4 }] });
  const widths = [...html.matchAll(/data-count-box[^>]*style="width:(\d+)px/g)].map((m) => Number(m[1]));
  expect(new Set(widths).size).toBe(1);
  expect(widths[0]).toBeGreaterThanOrEqual(4 * (22 + 4));
});
it("never lets a picture box shrink", () => {
  expect(render(countMatchDefaultConfig())).not.toMatch(/data-count-box[^>]*class="[^"]*min-w-0/);
});
```

- [ ] **Step 2:** Run `npx vitest run src/lib/kindergarten/activities/countMatch.test.tsx`. Expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npx vitest run src/lib/kindergarten`. Expect PASS.
- [ ] **Step 5:** Commit `fix(kindergarten): count & match picture boxes and dots stay aligned`.

### Task 5: Draw shapes layout

**Files:**
- Modify: `src/lib/kindergarten/activities/drawForNumber.tsx` (the print for `prompts`)
- Test: `src/lib/kindergarten/activities/drawForNumber.test.ts` (extend it), or a new `.test.tsx`

Decisions:
- Print the prompts as one CSS grid, `grid-template-columns: max-content 1fr`. Labels go in column 1 (with the `=`), and boxes in column 2 at full width with height `h-16` (was about h-20).
- Keep any optional picture hint inside the label cell.

- [ ] **Step 1: Failing test**

```tsx
it("lines every drawing box up in one column", () => {
  const html = print({ ...drawForNumberDefaultConfig(), prompts: [{ text: "Circle" }, { text: "Rectangle" }, { text: "Cone" }] });
  expect(html).toMatch(/data-draw-grid[^>]*style="[^"]*grid-template-columns:max-content 1fr/);
  expect(html.match(/data-draw-box/g)).toHaveLength(3);
});
```

(Use the prompt shape the file already defines.)

- [ ] **Step 2:** Run the test. Expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npx vitest run src/lib/kindergarten`. Expect PASS.
- [ ] **Step 5:** Commit `fix(kindergarten): draw-the-shape boxes share one edge and width`.

### Task 6: Smaller 1–100 grid

**Files:**
- Modify: `src/lib/kindergarten/activities/numberGrid.tsx`
- Test: `src/lib/kindergarten/activities/numberGrid.editOnPage.test.tsx` (snapshot), plus one new assertion

Decision: the default cell size is about 80% of today's. Pick the class or px that gives roughly 36 px cells at zoom 1 instead of 46. The grid is centred, and the frame adds no side padding beyond the grid.

- [ ] **Step 1: Failing test:** the printed default grid's cell size (read the class or style the file uses for a cell) equals the new value.
- [ ] **Step 2:** Run it. Expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npx vitest run src/lib/kindergarten`. Expect PASS after reviewing the snapshot diff.
- [ ] **Step 5:** Commit `fix(kindergarten): smaller 1–100 grid cells`.

### Task 7: Audit every activity and check the sample prints on 2 pages

**Files:** whichever activity files the audit finds wanting. Each fix is a small TDD commit with an assertion on the markup.

- [ ] **Step 1:** In the dev server, open the "ZZ activity test – delete me" worksheet (it holds most activity types). Take a print-preview screenshot of each activity and check it against the spec's checklist:
  - nothing outside its frame
  - no box narrower than its content
  - consistent answer-box edges
  - no empty half strip
  - row numbers where rows blur

  Record each activity as OK or as a finding.
- [ ] **Step 2:** Fix each finding test-first, one commit per activity.
- [ ] **Step 3:** Open the LKG Maths sample worksheet's print preview. Expect:
  - 2 pages
  - every activity's instruction text the same computed font size (check with `javascript_tool` on each `[data-ws-item]` heading)
  - no activity alone on a page with room above it on the previous page

  Screenshot both pages for the user.
- [ ] **Step 4:** Run `npm test` and `npx tsc --noEmit`. Both should be clean.
- [ ] **Step 5:** Commit any remaining fixes.
