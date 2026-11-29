# Worksheet Auto-Pack Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When a Nursery–KG worksheet's print preview opens, its activities are reordered to leave no avoidable blank space, renumbered, saved, and printed on at most 2 A4 pages.

**Architecture:** Pure functions (column split + packer) in `src/lib/kindergarten/worksheetPack.ts`. The print page measures every activity once at full size in a hidden container, packs, saves the order through a new bulk-reorder API, and passes the measured heights to `PaperSheets` so runs of half-width activities print as two balanced columns. The studio draws the same columns but never reorders by itself.

**Tech Stack:** Next.js 16 (App Router, read `node_modules/next/dist/docs/` before touching routes), React, TypeScript, Tailwind, Prisma 6 on SQLite (`prisma/dev.db`, schema changes via `npx prisma db push`, no migrations folder), Zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-28-worksheet-auto-pack-design.md`

## Global Constraints

- Worksheets only: `paper.blueprint.curriculumMode === "KG_WORKSHEET"` (`WORKSHEET_MODE`). Exam papers behave exactly as today.
- Maximum 2 pages (`WORKSHEET_MAX_PAGES`); never stretch content to fill page 2.
- Packing never runs in the studio on its own; only the print preview packs automatically.
- Safety margin: pack against each page's content height × 0.97.
- Gap between the two columns: `5mm` (same as today's pair); gap between stacked activities in a column: the existing row gap (`space-y-1` in the studio, the block spacing in print).
- Reading order and numbers inside a columns row: left column top→bottom, then right column top→bottom (= saved order).
- New field `Paper.autoArrange Boolean @default(true)`; missing means on.
- Print never saves for a user who can't edit, or for a FINAL worksheet.
- Copy, exact: switch label "Arrange automatically when printing"; switch hint "Moves activities to fill the page when you print. Numbers follow the new order."; print notice "Arranged to fit the page — activity numbers updated"; notice button "Undo".

## Review Focus

1. Worksheet with no half-width activities (all full width) → packer only reorders full-width items to fill page 1; no columns rows. Test in Task 2.
2. A single activity taller than a whole page (e.g. 100-cell number grid at full size) → packer still returns every id once and never loops; print shrinks as today. Test in Task 2.
3. Print preview opened by a viewer without edit rights, or on a FINAL worksheet → nothing saved, no notice, saved order prints. Test in Task 3 (API rejects) and checked in Task 6.
4. Print preview reopened right after packing → packer returns the same order, so no second save and no notice. Test in Task 2 (idempotence) and checked in Task 6.
5. Undo in the print notice while the paper is reloading → previous order restored once and `autoArrange` false; a second Undo click does nothing. Checked in Task 6.

---

### Task 1: Column split and row model

**Files:**
- Create: `src/lib/kindergarten/worksheetPack.ts`
- Test: `src/lib/kindergarten/worksheetPack.test.ts`

**Interfaces:**
- Produces:
  - `export type PackItem = { id: string; half: boolean; height: number }`
  - `export type LayoutRow = { kind: "full"; ids: [string] } | { kind: "columns"; left: string[]; right: string[] }`
  - `export function splitColumns(heights: number[], gap: number): number` — returns k (1 ≤ k ≤ n for n ≥ 1): left column gets the first k items. Minimises `|sum(left)+gaps - (sum(right)+gaps)|`; on a tie the larger k wins (left column not shorter). n = 1 → 1.
  - `export function rowsFor(items: PackItem[], gap: number): LayoutRow[]` — groups maximal runs of consecutive `half` items into one `columns` row using `splitColumns`; every non-half item is its own `full` row. Order of ids across rows equals input order.
  - `export function rowHeight(row: LayoutRow, heightOf: Map<string, number>, gap: number): number` — full: the item height; columns: max of the two column heights (each = sum of heights + gap × (count − 1)).

- [ ] **Step 1: Write the failing tests** in `worksheetPack.test.ts`:
  - `splitColumns([100], 4)` → `1`
  - `splitColumns([200, 90, 100], 4)` → `1` (200 | 90+4+100=194)
  - `splitColumns([50, 50, 50, 50], 4)` → `2`
  - `rowsFor` on `[F1 full, H1 half, H2 half, H3 half, F2 full]` with heights H1=200,H2=90,H3=100 → `[{full,[F1]}, {columns,left:[H1],right:[H2,H3]}, {full,[F2]}]`
  - `rowsFor` keeps total id order: flattening rows (full ids, then left, then right) equals input ids.
  - `rowHeight` of the columns row above with gap 4 → `200`.
- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/worksheetPack.test.ts` — expected FAIL (module not found).
- [ ] **Step 3: Implement** the three functions and two types above in `worksheetPack.ts` (try every k; n ≤ 30 so O(n²) is fine).
- [ ] **Step 4: Run** the same command — expected PASS.
- [ ] **Step 5: Commit** `git add src/lib/kindergarten/worksheetPack.ts src/lib/kindergarten/worksheetPack.test.ts && git commit -m "feat(worksheets): column split and row model for packing"`

### Task 2: The packer

**Files:**
- Modify: `src/lib/kindergarten/worksheetPack.ts`
- Test: `src/lib/kindergarten/worksheetPack.test.ts`

**Interfaces:**
- Consumes: `PackItem`, `rowsFor`, `rowHeight` (Task 1).
- Produces:
  - `export type PackPages = { page1: number; page2: number; gap: number }` — usable heights (already × 0.97 by the caller) and the vertical gap between rows/stacked items.
  - `export function pageCount(order: PackItem[], pages: PackPages): number` — lays `rowsFor(order)` onto pages greedily (a row that doesn't fit the rest of the page starts the next page; a row taller than a whole page takes a page of its own); page 2 and later use `page2` height.
  - `export function blankArea(order: PackItem[], pages: PackPages): number` — bottom gap of every page except the last + for each columns row, (row height − shorter column height) × 0.5 (half the page width) + a columns row with an empty right column counts its full left-column height × 0.5.
  - `export function packWorksheet(items: PackItem[], pages: PackPages): string[]` — returns all ids, each exactly once.

Algorithm (the tests don't determine it, so it is fixed here):
1. Candidate A = input order.
2. Candidate B = greedy fill: repeatedly, for the current page's remaining height, pick from the remaining items the "unit" that fits and is tallest — a unit is one full item, or a pair/trio of half items (pairs tried by best balance, a trio as tall + two short stacked); ties broken by earliest position in the input order. When nothing fits, start the next page. Leftover lone half item goes last.
3. Improve the better of A/B by pairwise swaps (any two positions) while a swap lowers the score; at most 200 passes.
4. Score = `[pageCount, orphanHalfCount, blankArea, displacement]` compared lexicographically; `orphanHalfCount` = columns rows with an empty right column when ≥ 2 half items exist; `displacement` = Σ |newIndex − inputIndex|.
5. Return the best order's ids. Deterministic: no randomness.

- [ ] **Step 1: Write the failing tests:**
  - `packWorksheet` returns a permutation of the input ids (set equality, same length) for a 28-item fixture (heights below).
  - `pageCount(packed) <= pageCount(input)` for the fixture and for 50 generated fixtures (heights 60–400, half 50%, pages `{page1: 900, page2: 1000, gap: 8}`; generate with `seededRandom` from `src/lib/kindergarten/seeded.ts`).
  - Idempotent: `packWorksheet(reordered(packWorksheet(x)))` equals `packWorksheet(x)` for the fixture.
  - No orphan: items `[H 150 half, F 300 full, H 150 half]` → the two half ids are adjacent in the result.
  - Fill page 1: pages `{page1: 500, page2: 1000, gap: 0}`, items in order `[A full 300, B full 400, C full 200]` → `["A","C","B"]` (A+C fill page 1).
  - Already optimal stays: `[A full 300, B full 200]` with page1 500 → `["A","B"]`.
  - All full width (Review Focus 1): 6 full items, no columns rows in `rowsFor(result)`.
  - Too tall (Review Focus 2): one item height 2000 with page1 900 → result contains every id once, `pageCount` finite; finishes under 50 ms for the 28-item fixture (`performance.now()` around the call).
  - 28-item fixture (half flags and heights in px at 182 mm width, measured from the default configs; implementer captures them once from the browser and pastes them as a constant `FIXTURE_28` in the test file).
- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/worksheetPack.test.ts` — expected FAIL on the new tests.
- [ ] **Step 3: Implement** `pageCount`, `blankArea`, `packWorksheet` and `PackPages` per the algorithm above.
- [ ] **Step 4: Run** the same command — expected PASS.
- [ ] **Step 5: Commit** `git commit -am "feat(worksheets): packer that fills pages and pairs small activities"` (add the test file if new hunks are untracked).

### Task 3: `autoArrange` field and bulk reorder API

**Files:**
- Modify: `prisma/schema.prisma` (model `Paper`, after `watermarkText`), `src/lib/schemas.ts` (`paperUpdateSchema` object at ~line 280: add `autoArrange: z.boolean()`), `src/lib/types.ts` (`PaperData`: `autoArrange?: boolean`), `src/lib/worksheet.ts`, `src/app/api/papers/[id]/activities/route.ts`
- Test: `src/lib/worksheet-reorder.test.ts` (follow the mocking style of an existing API/lib test that mocks `prisma`, e.g. grep `vi.mock("@/lib/prisma"` in `src/lib/*.test.ts`)

**Interfaces:**
- Produces:
  - `Paper.autoArrange Boolean @default(true)`; PATCH `/api/papers/[id]` accepts `{ autoArrange: boolean }`.
  - `export async function reorderWorksheet(paperId: string, user: SessionUser, itemIds: string[]): Promise<PaperView>` in `src/lib/worksheet.ts` — uses `loadEditableWorksheet` (so 403 without rights, 409 when FINAL); maps each PaperQuestion id to its `sectionId`; requires `itemIds` to be exactly the worksheet's item ids (else `HttpError(400, "The activity list has changed — reload and try again.")`); sets every section's `position` to its index in one `prisma.$transaction`; records audit `PAPER_UPDATE` with `{ action: "REORDERED" }`; returns `loadPaperView(paperId)`.
  - `PUT /api/papers/[id]/activities` body `{ order: string[] }` (Zod: array of non-empty strings, max 200) → `reorderWorksheet`.

- [ ] **Step 1: Write the failing tests** for `reorderWorksheet`: sets positions 0..n−1 in the given order; rejects a list missing an id (400); rejects a FINAL worksheet (409); rejects a non-worksheet paper (400, from `loadEditableWorksheet`).
- [ ] **Step 2: Run** `npx vitest run src/lib/worksheet-reorder.test.ts` — expected FAIL.
- [ ] **Step 3: Add the schema field, run** `npx prisma db push` then `npx prisma generate`; expected "Your database is now in sync". Back up first: `npm run backup`.
- [ ] **Step 4: Implement** `reorderWorksheet`, the PUT handler, the Zod field and the `PaperData` field.
- [ ] **Step 5: Run** the test file and `npx tsc --noEmit -p .` — expected PASS / no errors.
- [ ] **Step 6: Commit** `git commit -am "feat(worksheets): autoArrange setting and bulk reorder API"` (include `prisma/schema.prisma` and the new test).

### Task 4: Print draws half-width runs as balanced columns

**Files:**
- Modify: `src/components/PaperSheets.tsx` (props of `PaperSheets` ~line 1168; `buildBlocks` KG branch ~lines 880–918)
- Test: `src/lib/kindergarten/worksheetPack.test.ts` already covers the split; add a render test only if a PaperSheets test harness exists (grep `PaperSheets` in `*.test.tsx`); otherwise verified in Task 6.

**Interfaces:**
- Consumes: `splitColumns` (Task 1).
- Produces: new optional prop `activityHeights?: Record<string, number>` on `PaperSheets` (keyed by PaperQuestion item id, px at full size), threaded into `buildBlocks(paper, compact, isA5, showSignatures, fit, activityHeights)`.

- [ ] **Step 1: Replace the pair merge** (`openHalf` handling) with run grouping: consecutive half-width KG activities (same conditions as today: `!it.orQuestion && !instructionLine && fitsHalfWidth(...)`, no `breakBeforeQuestion` inside the run) are collected and emitted as one block rendering a 2-column grid (`gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)"`, `columnGap: "5mm"`, `alignItems: "start"`); left column = first k activities stacked, right column = the rest, `k = splitColumns(heights, gapPx)` with heights from `activityHeights[it.id]` or, when missing, `k = Math.ceil(n / 2)`. Numbers keep being assigned in item order as today.
- [ ] **Step 2: Run** `npx tsc --noEmit -p .` and `npx vitest run` — expected no errors, all tests pass (existing print tests unchanged for exam papers).
- [ ] **Step 3: Commit** `git commit -am "feat(worksheets): print runs of small activities as two balanced columns"`

### Task 5: Measure and pack in the print preview

**Files:**
- Create: `src/components/worksheet-print/WorksheetMeasure.tsx`, `src/components/worksheet-print/useWorksheetAutoArrange.ts`
- Modify: `src/app/papers/[id]/print/page.tsx` (paper load ~line 95, `onInfo` ~line 108, toolbar ~line 290, `<PaperSheets>` ~line 455), `src/components/PaperSheets.tsx` (export `CONTENT_W_MM`, `CONTENT_H_MM`; extend `SheetsInfo` with `headerHeightPx?: number; pageHeightPx?: number`, reported when `fitLevel === 0` for worksheets = summed heights of blocks before the first activity block, and the probe height)

**Interfaces:**
- Consumes: `packWorksheet`, `PackItem`, `PackPages` (Task 2); `PUT /api/papers/[id]/activities` and PATCH `autoArrange` (Task 3); `activityHeights` prop (Task 4).
- Produces:
  - `WorksheetMeasure({ paper, onMeasured }: { paper: PaperData; onMeasured: (h: { heights: Record<string, number>; half: Record<string, boolean> }) => void })` — renders off-screen (`position: absolute; left: -10000px; visibility: hidden`) every KG activity through the same `QuestionView` call the print uses (dense, number placeholder), each in a box `182mm` wide for full or `(182mm − 5mm)/2` wide for half (`fitsHalfWidth`), waits for `document.fonts.ready` and images, then reports `getBoundingClientRect().height` per item id once.
  - `useWorksheetAutoArrange(paper, canEdit, info) → { activityHeights, notice: { undo: () => Promise<void> } | null, busy: boolean }` — when `paper.autoArrange !== false && canEdit && paper.status !== "FINAL"` and heights + `info.pageHeightPx/headerHeightPx` are known: builds `PackItem[]` in saved order, `pages = { page1: (pageHeightPx − headerHeightPx) × 0.97, page2: pageHeightPx × 0.97, gap }`, runs `packWorksheet`; if the order differs, `PUT { order }`, replaces the paper with the response (print re-renders and re-fits), and sets `notice`. `undo()` → `PUT { order: previous }` then `PATCH { autoArrange: false }`, clears notice; guarded so a second click is ignored. Runs at most once per paper load (ref flag).
  - `canEdit` = the same rule the page already uses to decide whether to PATCH `targetPages` (`paper.status !== "FINAL"`) plus the current user being allowed to modify (reuse whatever the print page has; if nothing, a 403 from the PUT is caught and treated as "can't edit": no notice, no retry).

- [ ] **Step 1: Implement `WorksheetMeasure`** and mount it in the print page only for worksheets.
- [ ] **Step 2: Implement `useWorksheetAutoArrange`** and wire it: pass `activityHeights` to `PaperSheets`; show the notice in the toolbar (amber pill, text "Arranged to fit the page — activity numbers updated", button "Undo").
- [ ] **Step 3: Run** `npx tsc --noEmit -p .` and `npx eslint src/components/worksheet-print src/app/papers` — expected clean.
- [ ] **Step 4: Commit** `git commit -am "feat(worksheets): print preview arranges activities to fit and saves the order"` (add the new folder).

### Task 6: Studio switch, studio columns, and the Arrange-to-fit button

**Files:**
- Modify: `src/components/worksheet-studio/WorksheetStudio.tsx` (toolbar ~line 172), `src/components/worksheet-studio/WorksheetCanvas.tsx` (rows ~lines 70–80, `onArrange` ~line 240), `src/components/worksheet-studio/useWorksheet.ts` (add `setAutoArrange(on: boolean)` → PATCH, updates paper state)

**Interfaces:**
- Consumes: `rowsFor`, `packWorksheet`, `PackItem` (Tasks 1–2); PATCH `autoArrange` (Task 3).
- Produces: nothing new for other tasks.

- [ ] **Step 1: Switch** — a toggle in the toolbar next to Details with label "Arrange automatically when printing" and the hint from Global Constraints as its `title`; reads `paper.autoArrange !== false`; calls `ws.setAutoArrange`.
- [ ] **Step 2: Columns in the studio** — measure each activity card's height in the existing hidden 182 mm copy (one ref per item) and render rows with `rowsFor` (columns rows as two stacked columns, `gap-x-[5mm]`), replacing `pairHalfWidth`. Drag-and-drop targets keep working per card (drop before/after by vertical half inside a column).
- [ ] **Step 3: Arrange to fit** — the button now uses `packWorksheet` with the studio heights and the same page heights (page content `267mm` minus the header copy, × 0.97); shown when the packed order differs from the current one; label and undo unchanged. No automatic packing in the studio.
- [ ] **Step 4: Run** `npx tsc --noEmit -p .`, `npx eslint src/components/worksheet-studio`, `npx vitest run` — expected clean / all pass (update `pairing.test.ts` expectations only if a shared helper changed).
- [ ] **Step 5: Commit** `git commit -am "feat(worksheets): studio shows balanced columns and the auto-arrange switch"`

### Task 7: Browser verification

**Files:** none (temporary data only).

- [ ] **Step 1:** Start the dev server per `.claude/launch.json` (reuse the one on :3000 if running). Create a throwaway Nursery English worksheet titled "ZZ pack test – delete me" and add a mix of ~12 activities (half and full width) through the studio library.
- [ ] **Step 2:** In the studio, confirm activities do not move while adding/editing; the switch shows on.
- [ ] **Step 3:** Open print preview: the notice appears once; page count ≤ 2; no half row with an empty side where another half-width activity exists; numbers run 1…n in reading order.
- [ ] **Step 4:** Open the answer key / marking scheme (`/papers/[id]/solutions`): numbers match the print. Reload print preview: no second notice (Review Focus 4).
- [ ] **Step 5:** Click Undo: order restored, switch off in the studio, print shows the original order with balanced columns; clicking Undo twice quickly restores once (Review Focus 5).
- [ ] **Step 6:** Set the worksheet FINAL (or open as a non-editor) and open print: no save, no notice (Review Focus 3).
- [ ] **Step 7:** Repeat Step 3 with the 28-activity worksheet "ZZ activity test – delete me" if it still exists: ≤ 2 pages, shrinks only if needed.
- [ ] **Step 8:** Ask the user before deleting the throwaway worksheets.
