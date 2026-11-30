# KG worksheets: always two pages, one even size, tidier activities and header — design

Date: 2026-11-30
Status: draft, awaiting approval
Size: project (three steps, each checkable on its own in print preview)

## Why

A Nursery–KG worksheet is one A4 sheet, front and back. The user's LKG Maths worksheet (9 activities,
`Downloads/LKG maths worksheet.pdf`) printed on 3 pages, with empty strips at the bottom of pages 1 and 2.
Activities also printed at different sizes: "Draw the given shapes" came out large and "Circle the smallest
number" small. Several activities look messy: uneven boxes, wasted space, and pictures spilling out of their
boxes. Rows with no numbers can be misread as one big grid. Teachers need every worksheet to fit on 2 pages
and still look neat.

## What causes it today (from the code)

- **Per-activity print floors.** Each plugin's `minScale` sets how far it can shrink: drawForNumber 0.8,
  numberGrid / verticalSum / joinDots / wordSearch 0.75, answerLines / traceWrite / sentenceBlank /
  hindiBarakhadi 0.85, colourPicture 0.8, and 0.65 for the rest (`DEFAULT_MIN_SCALE`). Print shrinks all
  activities together, but each stops at its own floor (`worksheetItemZoom`), which is why the sizes differ.
  The fit loop in `PaperSheets.tsx` also stops shrinking once every item is at its floor (`allAtFloor`), so
  the sheet spills onto page 3 even though `WORKSHEET_FIT_LEVELS` go down to zoom 0.4.
- **Wasted space inside activities.** In the PDF:
  - The 1–100 grid has wide empty margins on both sides.
  - Draw shapes has tall boxes whose left edges don't line up.
  - Circle-the-smallest and the stacked sums fill only the left part of a full-width box.
  - Count & write leaves a wide empty strip before each answer box.
- **Header.** It has a Rating stars row and a separate Teacher's Remarks row, and no Marks field.

## Goals

1. **Every worksheet prints on 2 pages** when its content can fit at the smallest print size (zoom 0.4).
   The user chose **B: shrink further rather than block or allow a third page.** The studio's existing
   "Page space" warning stays for worksheets that can't fit even at 0.4.
2. **One even size.** Every activity on a worksheet prints at the same zoom. Per-activity floors go away.
3. **Use the space before shrinking.**
   - The auto-arranged order fills an empty strip with a later small activity, so the sheet doesn't start a
     third page while earlier pages have room. The existing `packWorksheet` keeps doing this; it is
     re-checked against the sample.
   - Each activity is audited for padding and layout waste (Goal 5).
4. **Header.**
   - Remove Rating and Teacher's Remarks.
   - One student line: Name, Sec, Roll No, **Marks `____ / <worksheet total>`**, Signature.
   - The title block gets tighter: smaller logo, less vertical gap, school name / exam line / class badge
     kept.
   - Target: the header is at least 30% shorter than today's (measured in print preview).
5. **Activity polish**, checked one by one in the running app at default config and with the user's
   sample. Every activity gets this checklist:
   - no content outside its frame at any print size
   - no box narrower than its content
   - consistent left edges for answer boxes
   - no empty half-width strip when the content is short (`halfWidth` rules)
   - row numbers wherever rows could be misread

   Known fixes from the user's screenshots and PDF:
   - **Count & match (`countMatch`):**
     - each picture group sits in a fixed-size box sized for its count, so nothing spills out
     - the two dot columns stay in fixed columns at every width
     - the number boxes line up
   - **Draw shapes (`drawForNumber`, word prompts):**
     - labels in one fixed-width column, so every box starts at the same left edge and has the same width
     - shorter boxes
   - **1–100 grid (`numberGrid`):** smaller cells by default for every worksheet (the user asked for this),
     centred, with no extra side margin.
   - **Row numbers `(1) (2) …`, on by default** for multi-row activities where rows can blur together:
     - circle-the-smallest/largest (`circleNumber`)
     - count & write (`countItems`)
     - after/before/between (`numberNeighbours`)
     - stacked sums (`verticalSum`)
     - Count & match already has them.

     Each activity that gets numbers has a toggle to hide them. Saved worksheets also get the numbers
     (anti-goal note below).

## Non-goals

- A new page-layout engine (free two-column flow). Rejected in approaches.
- Allowing a third page, or blocking print.
- Changing exam papers (non-worksheet blueprints) or their header.

## Anti-goals

- A worksheet that fitted on 2 pages before now needs 3.
- Text smaller than needed: the shared zoom shrinks only as far as fitting requires.
- Activities on one sheet printing at visibly different sizes.
- Anything spilling outside its activity frame at the chosen zoom.
- A database migration.

Note: this project deliberately changes how existing worksheets print, which the earlier KG specs ruled
out. The user asked for every worksheet to be re-checked and tidied, so existing worksheets get the new
header, the even size and the polish.

## Approaches

- **A (picked). One shared size, cut waste first, smaller as needed.**
  - Every activity's floor becomes the same, the smallest fit level, so `worksheetItemZoom` always returns
    the shared zoom and `allAtFloor` only stops at the last level.
  - Waste inside activities is removed, so the shared zoom stays as large as possible.
- **B. Keep per-activity floors, lower them.** Rejected: activities would still print at different sizes.
- **C. Rebuild print as a free two-column flow.** Rejected: a big rewrite of printing with a high risk of
  regressions, for little gain over A.

## Decided by the user

- B for overflow: shrink further, down to the smallest level.
- The 1–100 grid is a little smaller by default, for everyone.
- Header: remove Rating and Teacher's Remarks; add Signature and Marks; make it more compact.
- Approach A.

## My calls (the user can override)

- Marks shows `____ / <total>` using the worksheet's total marks. It falls back to `____` when the total
  is 0.
- Row numbers use the `(1)` style already used by Count & match, are on by default, and can be turned off
  per activity.
- Plugin `minScale` fields are removed, not just ignored. `activityMinScale` returns one shared floor equal
  to the last `WORKSHEET_FIT_LEVELS` zoom, so all callers (studio Page space bar, print fit, packer, custom
  embeds) agree.
- The order of work: header → shared size and arranging → activity polish. Each step is checked against
  the user's sample PDF in print preview.

## Left to the builder

- Exact grid cell size, picture-box sizes in Count & match, and box heights in Draw shapes. Each must look
  right at zoom 1 and stay legible at 0.6.
- Whether any other activity needs row numbers once the audit runs (add them to the list with the same
  default and toggle).
- Snapshot updates. Every changed print snapshot is reviewed rather than blindly updated.
