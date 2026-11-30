# KG worksheets: smart 2-page fit, side-by-side widths, several cones — design

Date: 2026-11-30
Status: draft, awaiting approval
Builds on branch `feat/kg-new-activities-composable-custom` (not yet merged).

## Why

A Nursery–UKG worksheet must print on one A4 sheet, front and back (2 pages). When there's too much
content, print today zooms the *whole* page content in 4% steps, down to 40%. That includes the school
header, every activity border, the instructions and the marks, so a long worksheet looks squashed. Small
activities (one cone, a short sum) also stretch across the full width, which wastes the space that would
let two of them sit side by side. The teacher also can't ask for two cones side by side.

## Goals

1. **Header never shrinks.** The worksheet header (school name, student details, title) always prints at
   full size.
2. **Each activity shrinks only as far as its own limit.** Every activity type has a *smallest size*
   (`minScale`), set by what a child can still read, count and write in. Fitting lowers one shared size,
   and each activity prints at `max(shared size, its own minScale)`.
3. **Small activities take only the width they need.** More activities count as half width when their
   content is small. Every activity gets a **Width: Auto / Half / Full** choice so the teacher can override
   the rule.
4. **Several figures side by side.** The cone, flower, balloons and stairs chain themes get a "How many
   figures" setting (1–4). The numbers are split evenly between the figures, each figure carries its own
   numbers, and the figures sit side by side.

## Non-goals

- Shrinking only the inside of an activity while its border and instruction stay full size (approach B,
  not picked).
- Measuring content widths automatically (approach B for widths, not picked).
- Changing exam papers or booklets. This is worksheets only; booklet fitting is untouched.
- Letting teachers edit the `minScale` values in the UI. They live in code; the values below are the
  starting set.

## Anti-goals

- Any activity printing below its `minScale`. If a worksheet can't fit 2 pages with everything at its
  floor, the existing "too much for one sheet" warning shows and the worksheet runs onto a 3rd page rather
  than shrinking further.
- Pagination errors: an activity cut across pages, or overlapping the footer, because measured heights
  and printed heights disagree.
- The header shrinking at any fit level.

## Approaches considered

- **Shrinking (picked: A).** Each activity, frame included, is zoomed as a whole to
  `max(shared, minScale)`. It reuses the existing fit loop. B (border and instruction fixed, only the
  inside shrinks) looks slightly neater, but it is about twice the work, and about 8 activities draw their
  own frames.
- **Widths (picked: A).** Smarter per-activity `halfWidth` rules plus a teacher Width override. B
  (measuring the natural content width) guesses badly, because many activities lay out in percentages.
- **Several figures.** A `figures` count on the chain was picked. A "split here" marker in the item list
  was rejected as more fiddly for teachers.

## The design

### 1. Per-activity zoom instead of whole-page zoom (worksheets only)

- **Plugin field.** `KindergartenActivityPlugin` gets an optional `minScale?: (config) => number`. A
  missing field means `DEFAULT_MIN_SCALE = 0.65`. Starting values:

  | Activities | minScale | Why |
  |---|---|---|
  | Children write words or sentences: trace/write, copy the spelling, answer lines, number names, sentence blank, Hindi answer lines, barakhadi | 0.85 | Writing lines must stay a usable height |
  | Draw in the box, colour the picture | 0.8 | Drawing space |
  | Number grid, word search, join dots, stacked sums | 0.75 | Small cells and digits |
  | Everything else (pictures, matching, circling, chains, count match, neighbours…) | 0.65 | Pictures and big numbers survive more shrinking |
  | Custom activity | The highest floor among its blocks. LINES or TRACE count as 0.85, an embedded activity counts as that plugin's floor, anything else 0.65 | |

- **Print (`PaperSheets.tsx`).** For worksheets, the page wrapper no longer applies `fit.zoom`. Each
  activity's wrapper (the `data-ws-item` element) gets `zoom: itemZoom = max(fit.zoom, minScale)`. The
  header block gets no zoom. Exam papers and booklets keep the current whole-page zoom unchanged.
  - Half-width pairs: each item in a pair zooms on its own, so the row is as tall as the taller one.
  - `layoutZoom`'s widening trick (content laid out wider then zoomed down) stays per item. A zoomed
    item's inner layout width is `itemWidth / itemZoom`, so it keeps the same proportions as at full size.
  - `sliceBlock` must not divide by a page zoom for worksheets. Worksheet activities aren't cuttable
    across pages, so pagination works on measured block heights at the current level. Check this.
- **Fit loop.** The level-by-level loop stays. At each level, blocks re-render with their own item zooms
  and are measured again, so pagination uses real heights. The loop stops at the first level that fits 2
  pages. If even the last level (shared size 0.40, so every activity at its floor) doesn't fit, it stops
  there and the existing warning shows.
  - Optimisation: once the shared size is below every activity's floor, further levels change nothing,
    so stop early.
- **Auto-arrange (`worksheetPack.ts`).** Packing currently assumes a uniform zoom (`page / zoom`, with the
  header shrinking too). Change it so that:
  - `WorksheetMeasure` carries each item's `minScale` (collected from the plugins with the heights, for
    example a `data-ws-min` attribute).
  - `packPagesAt(m, zoom)` gives page heights in real px: page 1 = page − header (the header is
    unscaled), page 2 = page.
  - Each item's packed height at `zoom` = full-size height × `max(zoom, minScale)`.
  - `printZoomFor` and `arrangeForPrint` use these. The gap between activities is unscaled.
- **Studio page meter (`pageFill.ts`).** "Fits / shrinks / tiny / overflow" uses the same rule: the
  header is unscaled, and per-item heights times their floors decide whether 2 pages is reachable.
  - It needs per-item heights and floors, not just the total content height. The builder decides how to
    get them from the studio canvas (the canvas already renders each activity).
  - "Tiny" is dropped, because nothing gets tiny any more. The levels become fits / shrinks / overflow.

### 2. Widths

- **Override.** Every activity config may carry `width?: "AUTO" | "HALF" | "FULL"`; missing means AUTO.
  One helper, `effectiveHalf(plugin, config)`, returns HALF → true, FULL → false, and AUTO →
  `plugin.halfWidth?.(config) ?? false`. Every place that reads `halfWidth` switches to the helper:
  print (`data-ws-half`), studio canvas pairing, packing, and the custom embed's half-width rule.
- **UI.** In the activity's side panel (`ActivityInspector`), next to Marks, add a "Width" chip row:
  Auto / Half page / Full page. It applies to every activity type.
- **Smarter Auto rules** (each with a test). Each is true only when the content fits half of the 182 mm
  print width without crowding:
  - Chain: ICE_CREAM, FLOWER, BALLOONS and STAIRS when `figures` × figure width fits half the width
    (1 figure always, 2 small figures). WORM, CATERPILLAR, TRAIN, BUBBLES and APPLES up to 5 items per
    row.
  - Number neighbours: up to 6 rows (it is already narrow).
  - Stacked sums: up to 2 sums, at most 3 digits.
  - Draw in the box: number-only prompts up to 5.
  - Circle number, count match, copy the spelling: keep their current rules.
  - Builder: go through the remaining activities and add a rule where an obvious small case exists, for
    example tick picture with few rows, or compare sign with few pairs.

  These rules apply to saved worksheets too the next time they are printed. That is intended (the user
  wants the denser layout); finalised worksheets keep their saved order, because auto-arrange never
  reorders them.
- **Half-width print.** A half-width activity's content is centred in its half. This already happens
  for most; check that a single cone doesn't stretch.

### 3. Several figures (chain)

- `SequenceChainConfig.figures?: number` (1–4). A missing value means today's behaviour: one figure, or
  ICE_CREAM splitting every 8 scoops and BALLOONS every 4 as now.
- With `figures = n`, the items are split into n consecutive groups of `ceil(len / n)` (the last group may
  be shorter). Each group is drawn as one figure, and the figures sit side by side in a wrapping row,
  centred.
- Editor/panel: a "How many cones / flowers / bunches / staircases" stepper (1–4), shown only for those
  themes. The "Make from a range" form keeps working; its numbers are split across the figures.
- On-page/answer key: blanks work per item as today.

## Constraints

- Next.js in this repo differs from training data: read `node_modules/next/dist/docs/` before touching
  routes or config.
- No migration. `width` and `figures` are optional config keys, and `minScale` is code.
- Existing snapshot tests pass. Print output at fit level 0 (no shrinking) is unchanged for every saved
  worksheet: zoom 1 everywhere means the same markup, or only a `zoom: 1`-free wrapper.
- CSS `zoom` is already used by this print path and works in the target browsers (Chrome-based). Keep
  using it.

## Order of work

1. `minScale` on plugins plus the per-item zoom in print, with the header unzoomed.
2. Packing (`worksheetPack`) and the studio meter (`pageFill`) on the new model.
3. The Width override helper, the UI, and the smarter Auto rules.
4. Chain `figures`.
5. Browser check on a long worksheet: header full size, activities at different sizes, 2 pages, nothing
   below its floor.

## Calls made during the builder check (correct any)

1. **Half-width pairs:** each item zooms on its own. A row's height is `max(h1·z1, h2·z2)`. Packing and
   column balancing use the scaled heights for the level being packed, so the packer runs at the level it
   arranges for.
2. **Header height:** it is already measured (`WorksheetMeasure.headerPx`). It is used unscaled at every
   level.
3. **Inner width:** for any wrapper width W (a full row or a half column), the item's inner layout width
   is `W / itemZoom`, then zoomed. It therefore always renders exactly W wide, at the same proportions as
   at full size.
4. **Custom activity floor:** an embedded activity uses its plugin's `minScale(embedded config)`,
   recursively through `embeddedConfig`.
5. **Meter levels:** every user of the old "tiny" level (labels, banners, tests) is updated to fits /
   shrinks / overflow.
6. **A 3rd page:** when even the floors overflow, page 3 prints with every item at its floor, with the same
   rule that activities aren't cut across pages.
7. **Saved worksheets:** half-width items pair with an adjacent half-width item in the saved order. An
   unpaired half-width item takes a half row alone. A finalised worksheet is never reordered.
8. **`figures` and auto-split:** an explicit `figures` value replaces the auto-split. A figure still holds
   at most 8 scoops (ICE_CREAM) or 4 balloons, so if `figures` × that cap is below the item count, extra
   figures are added.
9. **External formats:** `width` and `figures` are added to `src/lib/externalTypeFormats.ts`.

## Left to the builder

- Exact Auto-rule thresholds beyond the ones listed.
- How the studio meter gets per-item heights.
- Figure spacing.
- Whether the fit loop's early stop needs a new field on the fit levels.
