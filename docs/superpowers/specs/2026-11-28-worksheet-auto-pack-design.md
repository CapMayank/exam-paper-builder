# Worksheet auto-pack: no wasted space, at most one duplex sheet

Date: 2026-11-28 · Applies to Nursery–KG activity worksheets only (blueprint `curriculumMode === KG_WORKSHEET`).

## Why

Teachers print each Nursery–KG worksheet on one A4 sheet, both sides. Today the printed worksheet has blank
patches: a half-width activity with no partner leaves half a row empty, the shorter of a pair leaves a gap
under it, and an activity that doesn't fit at the bottom of page 1 jumps to page 2 and leaves a hole. When the
teacher prints, the worksheet should arrange itself so the space is used, without the teacher arranging
anything.

## Goals

- When the print preview opens, activities are placed so that, as far as their sizes allow, no blank space is
  left between or beside them on a page.
- The worksheet is at most 2 pages (one A4 sheet printed duplex). It shrinks only when packing alone can't
  make it fit.
- Activity numbers follow the printed reading order, and agree everywhere they appear: print, answer key /
  marking scheme, Word export, and the studio.

## Non-goals

- Filling page 2. A short worksheet may end part-way down a page; nothing is stretched to fill the sheet
  (2 pages is a ceiling, not a target).
- Changing how any single activity looks inside its box.
- Exam papers (non-worksheet papers) — untouched.

## Anti-goals (would make it a failure even if it "works")

- Activities moving while the teacher is building the worksheet in the studio.
- Numbers on the printed page that don't match the answer key or marking scheme.
- Shrinking a worksheet that would fit at full size if arranged better.

## Decisions made with the user

- Reordering activities is allowed; numbers are reassigned to match the new order.
- 2 pages is the maximum, not a target.
- Automatic packing (approach 1 below), with a per-worksheet switch to keep the teacher's order.
- **Packing happens when the print preview opens, never while building.** The print preview arranges,
  renumbers and **saves** the new order as the worksheet's order, so the answer key, marking scheme and Word
  export match, and the studio shows the printed arrangement the next time it is opened.
- **Existing worksheets:** auto-arrange is on for all worksheets, old and new. An old worksheet only changes
  if its print preview is opened again; the switch turns it off per worksheet.

## Approaches considered

1. **Automatic packing (chosen).** Measure each activity's real height and choose an order (and a two-column
   arrangement for half-width activities) that fills the pages; save that order so numbers follow it
   everywhere. Trade-off: the teacher's order becomes a preference, hence the switch.
2. **A smarter "Arrange to fit" button only.** Same packing, only on click. Rejected: gaps return after every
   edit until someone clicks, against "arrange itself".
3. **Newspaper two-column flow for everything.** Rejected: most activities need the full width (matching,
   word search, number grid, sums in a row) and would shrink or break.

Where to store the printed order was also decided: saving it as the worksheet's order (chosen) versus a
separate "print order" field that leaves the studio untouched (rejected: the studio would show Q3 where the
paper says Q5, and every consumer of numbers would need the extra field).

## How it works today (for the builder)

- Every worksheet activity is its own one-slot blueprint section (`activitiesOf` in
  `src/components/worksheet-studio/useWorksheet.ts`; `POST /api/papers/[id]/activities` adds "question + its
  own one-slot section"). Worksheets have no section headings and no page breaks set from the studio.
- Studio: `src/components/worksheet-studio/WorksheetCanvas.tsx` renders rows from
  `pairHalfWidth(activities, isHalf)` (`src/lib/kindergarten/pairing.ts`). "Arrange to fit" uses
  `arrangeToFit` and saves via `useWorksheet.arrange()` → `reorder()` → per-item `placeAt`, one undo step.
- Print: `src/components/PaperSheets.tsx` `buildBlocks` turns items into blocks in saved order; consecutive
  half-width KG activities are merged into one 2-column block (`openHalf`). The page loop measures block
  heights, paginates with `paginateSlices` (`src/lib/layout.ts`), and for worksheets steps through
  `WORKSHEET_FIT_LEVELS` (`src/lib/printFit.ts`, zoom 1.00 → 0.40) until ≤ `WORKSHEET_MAX_PAGES` (2).
  The print page is `src/app/papers/[id]/print/page.tsx`.
- Numbers come from saved order in `buildBlocks` (`currentN`); the answer key and DOCX follow the same order.
- KG activities print whole (their blocks are not `cuttable`).
- Each plugin says whether it fits half width: `plugin.halfWidth(config)` via `fitsHalfWidth`.

## Design

### 1. The layout model: rows of full or two-column blocks

A page is a stack of rows. A row is either:
- **Full** — one full-width activity, or
- **Columns** — two side-by-side columns, each a stack of one or more half-width activities.

The columns row removes the gap under the shorter of a pair: a tall half-width activity can sit beside two
short ones stacked. Reading order (and numbering) in a columns row is left column top to bottom, then right
column top to bottom.

The layout is fully described by **the saved order plus each activity's half-width flag**: every run of
consecutive half-width activities becomes one columns row, split so the left column gets the first k
activities of the run and the right column the rest, with k chosen to minimise the difference in column
heights. One shared pure function does this split; print uses it in place of today's pair-two-consecutive
merge, and the studio uses it to draw the same rows. A run of a single half-width activity is a columns row
with an empty right column — the packer avoids these when it can.

### 2. The packer: choosing the order

A pure, unit-tested function, e.g. `packWorksheet(items, page1Height, page2Height) → orderedIds`, each item
`{ id, half: boolean, height }` with heights measured at full size and the print content width. Activities
are indivisible. Priorities, in order:

1. Fewest pages (never more pages than the teacher's order, compared with the same heights).
2. No half-width activity left without a partner column, when another half-width one exists. (A lone
   half-width activity may go wherever it leaves the least gap, including the end.)
3. Smallest blank area: the bottom gap on page 1 (when there is a page 2) plus the gaps under the shorter
   column of each columns row.
4. Closest to the teacher's order (stable tie-break), so equal-quality layouts don't reshuffle and running it
   twice gives the same answer.

Deterministic, and fast enough for ~30 activities in the browser. A greedy page-filling heuristic is
acceptable (e.g. first-fit decreasing against the remaining page height, then swaps that reduce the bottom
gap); exact search is not required. Pack against each page's content height minus a 3% safety margin.
Page 1's height excludes the worksheet header (school name, student details), which the print already
measures as a block.

### 3. When packing runs and how the order is saved

- Runs only in the **print preview** of a worksheet. Never in the studio while building.
- Flow: print preview loads → measures activity heights at fit level 0 (full size), as it already does →
  runs the packer → if the packed order differs from the saved order, saves it with the same reorder mechanism
  the studio's `arrange()` uses (moved to a shared helper or a small API the print page can call) →
  re-renders in the new order → the existing fit loop shrinks only if still over 2 pages.
- The print toolbar shows a short notice: "Arranged to fit the page — activity numbers updated", with
  **Undo**. Undo restores the previous order and turns auto-arrange off for this worksheet, so reopening print
  doesn't immediately re-pack it.
- Because the order is saved, the answer key, marking scheme and Word export need **no packing logic**; they
  follow the saved order. Exporting before print preview has ever been opened uses the unpacked order, which
  is also what the studio shows — consistent.
- A user who can't edit the worksheet (`assertCanModifyPaper` rules) never triggers a save; they see the saved
  order printed. (Builder may instead show the packed arrangement unsaved, as long as the numbers on screen
  match the answer key that user can open.)
- The studio draws rows with the shared column split from section 1 but never reorders by itself. The
  existing "Arrange to fit" button stays, now using the new packer with the studio's hidden print-width
  measurements, for a teacher who wants to see the arrangement before printing.

### 4. Shrinking

Unchanged: print measures at full size first; only if the packed order still needs more than 2 pages does it
step down `WORKSHEET_FIT_LEVELS`. Because packing uses full-size heights, a worksheet that fits at 100% when
packed is never shrunk.

### 5. The "Arrange automatically" switch

- Per worksheet, default **on** for all worksheets (existing ones included).
- New persisted field on `Paper`, e.g. `autoArrange Boolean @default(true)` (Prisma schema + migration + the
  paper update API). Templates, AI generation and import don't set it (they get the default). Exam papers
  ignore it.
- Shown in the studio toolbar next to Templates / Details as "Arrange automatically when printing", with a
  one-line hint; also reflected in the print toolbar (the Undo above turns it off).
- Off: print uses the teacher's saved order (still with the balanced columns from section 1).

### 6. Numbers

Numbers are assigned by saved order (already true). Within a columns row, reading order is left column then
right column, which is saved order — so numbering code doesn't change beyond print using the new row split.

## Builder-check answers and my calls

- Moving an activity moves its one-slot section with it (existing `placeAt` behaviour); marks travel with
  the activity and the worksheet total is unchanged.
- Fewest pages beats "no unpaired half-width activity".
- Packing uses the print's own full-size measurements, so there is no studio/print height mismatch.
- Opening print twice (two tabs) converges on the same order because the packer is deterministic and the
  saved order is its tie-breaker.
- The 28-activity test worksheet exists only in the local dev database; unit tests use height fixtures
  instead (e.g. measured heights of the default configs, plus mixes resembling the 2025-26 papers).

## Left to the builder

- The packing heuristic and its scoring weights, within the priorities in section 2.
- Where the shared split/pack functions live and their names; how the print page saves the order.
- Spacing between stacked activities inside a column (reuse the current row gap).

## Testing

- Unit tests for the column split and the packer: determinism; never more pages than the teacher's order;
  no orphan half-width activity when another exists; stable when nothing can improve; ~30 items is fast.
- Worksheets saved before the new field behave as auto-arrange on.
- Browser check: the 28-activity test worksheet and a typical 8–12 activity worksheet — studio unchanged while
  editing; print preview arranges, saves and shows the notice; at most 2 pages; no unpaired half row where
  avoidable; answer key numbers match the print; Undo restores the order and switches auto-arrange off.
