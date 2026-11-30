# KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design

Date: 2026-11-30
Status: draft, awaiting approval

## Why

Teachers making Nursery–UKG worksheets keep running into activities from real papers that the studio can't
make: not as a built-in, and not with the custom activity maker. Each gap today needs a developer. The
user's goal has two parts. First, add the nine activities they've hit so far. Second, make the custom maker
able to build *any* future activity, so the next new kind of question doesn't need a developer.

## Goals

1. **Picture uploads work everywhere.** Uploading your own picture works in every activity that has a
   picture, including picture-to-picture matching. The clipart library gets much bigger.
2. **The nine activities can be made** (as new built-ins or by extending existing ones):
   1. Match pictures with their count: one column has groups of pictures, the other has numbers, and the
      child joins them.
   2. Match pictures with pictures, with your own uploaded pictures (covered by goal 1).
   3. Missing numbers inside a figure: an ice-cream cone with stacked scoops, a worm of circles, and more.
      Each part holds a number or is left empty.
   4. Copy the spelling: a word (optionally with its picture), then space to copy it.
   5. Draw what's named: the prompt can be a word ("circle", "cone") as well as a number.
   6. Counting backwards (and forwards) in a worm split into rows of ten, e.g. 50 → 31. Only the first
      number is printed.
   7. Circle the smallest / largest number in a row.
   8. What comes just before *and* just after: `[ ] 15 [ ]`. The single before and single after modes stay.
   9. Stacked sums show column headers (O, T, H…) and carry boxes where a carry happens.
3. **Custom maker: any built-in activity can be a block.** A custom activity can put a built-in activity's
   body (chain, matching columns, stacked sum, grid…) inside an item, mixed with the existing blocks.
   Every activity added in future becomes a block automatically.

## Non-goals

- A free drag-anywhere canvas (rejected again: hard to keep tidy in print).
- Custom activities nested inside custom activities.
- Library entries that stay linked to worksheets (unchanged from the existing custom design).
- AI-generated pictures.

## Anti-goals

- Any change to how an already-saved worksheet prints, unless the teacher turns on a new option. New options
  default to the old look (carry boxes and column headers included; see goal 2.9 below).
- Embedded activities that print worse than they do on their own: clipped, overflowing the column, or
  breaking page packing.
- A database migration.

## Approaches considered

**Custom maker direction** (the user picked **B**):
- A. Add new structure blocks (matching columns, shape chain, stacked sum). Predictable, but every future
  structure still needs a developer.
- **B (picked). Any built-in activity can be a block.** The work is up front, but it scales: the nine
  activities in this design, and every later one, become building blocks with no extra work.
- C. Free canvas: the most flexible, but the worst in print. Rejected.

**Where the nine activities live:** extend an existing activity wherever it already owns the layout (chain
themes, neighbours, stacked sum, draw, trace). Add a new activity type only where nothing fits (count match,
circle a number). This keeps the library from filling up with near-duplicates.

## The design

### Part 1: Picture uploads and a bigger library

**Root cause.** `PictureChip` and `PicturePicker` in `src/lib/kindergarten/editor-kit/index.tsx` call
`onPick` only when `"id" in item`, so an uploaded picture (`{ customUrl }`) is silently dropped. The
upload route itself works. This affects 18 activities, `textMatch` (picture ↔ picture) among them.

**Fix.** A picture reference can be clipart or an upload, stored in the same string field the activities
already use (`clipartId`, `leftClipartId`, `options[]`, …): an uploaded picture is stored as its
`/api/uploads/<name>` URL. One shared resolver (`Art` in `activities/_shared.tsx`, plus any place that calls
`getClipartById(...).renderSvg` directly) renders a value starting with `/api/uploads/` as an `<img>` at the
requested size, and anything else as clipart. `PictureChip`/`PicturePicker` pass the URL through. This
fixes every activity with no config change, so old worksheets are untouched.

- Places that guess a name from the picture (e.g. `afterPicturePick`) use the upload's file name.
- Activities that already have a separate `customImageUrl` field keep it (`pictureMatch`, `countItems`,
  custom).

**Bigger library.** Grow `clipartLibrary.tsx` from 31 to roughly 90 outline pictures in the same
print-friendly line style. New categories as needed:
- More shapes: oval, crescent, hexagon, pentagon, cone, cylinder, cube, sphere, arrow.
- More fruits and vegetables.
- Vehicles, birds and insects.
- Body parts.
- Home and school things.
- Weather.

The exact list is the builder's call. Search keywords are added for each picture.

**Your recent uploads.** The picker shows the last ~12 pictures uploaded from this browser (kept in
`localStorage`, wrapped in try/catch), so a teacher can reuse a picture without uploading it again.

### Part 2: The nine activities

| # | Where | What changes |
|---|-------|--------------|
| 1 | **New** `KDG_COUNT_MATCH` (Maths) | Rows of *n* copies of a picture (1–10, laid out in a small tidy cluster). A shuffled column of numbers on the right, with join dots. It uses the same mixing rule as `MatchingCanvas` (`rightColumnOrder`). It has 3–6 rows, a picture per row (clipart or upload), and an option for the number column to be number names instead ("three"). The answer key draws the joining lines or lists the pairs, matching what the other match activities do. |
| 2 | Part 1 | — |
| 3 | `sequenceChain` themes | New themes: **ICE_CREAM** (a cone with scoops stacked upward, one number per scoop), **WORM** (a row of joined circles with a head), plus **FLOWER** (petals around a centre), **BALLOONS** (on strings) and **STAIRS**. Each part shows its number or is blank, as today. The existing themes are unchanged. |
| 4 | `traceWrite` + new library card **"Copy the spelling"** | The card adds `traceWrite` with copy settings: the model word in solid letters, then empty lines. It adds an optional picture per line, shown beside the model word. Several words, each with its own copy lines. No new type. |
| 5 | `drawForNumber` | Each row's prompt is free text, so it can be a number ("3") or a word ("circle", "cone"). There's an optional picture hint. The label becomes "Draw in the box (number or shape)". The instruction follows the prompt type. Saved number configs print as before. |
| 6 | `sequenceChain` range mode | A "make from a range" helper: start, end, and forwards or backwards (e.g. 50 → 31). It fills the chain and blanks every number except the first (the teacher can still toggle any number on the page). It adds `rowBreak: "TENS"`, which starts a new row at each change of tens: 50 \| 49…41 \| 40…31, so each row ends at a ten. It works with the worm, caterpillar and train themes. |
| 7 | **New** `KDG_CIRCLE_NUMBER` (Maths) | Rows of 3–6 numbers. Mode **SMALLEST** or **LARGEST** (with an option to mix them per row, each row saying which). The child circles the answer. The answer key circles it in green. |
| 8 | `numberNeighbours` | New mode **AROUND**: `[ ] n [ ]` (before and after). The instruction follows the mode. |
| 9 | `verticalSum` | Option **Column headers**: letters above the digits, chosen from the widest number (O, T, H, Th). Option **Carry boxes**: *Where needed* (only over columns where adding carries, or subtracting borrows), *Every column*, or *Off*. Both are off on saved worksheets (so they print as before) and on for new ones. In the answer key the carry digits are filled in. |

Each new or extended activity:
- gets the on-page editing panel (`renderPanel`) the converted activities use;
- gets a sensible `halfWidth` rule;
- gets an auto instruction (see `autoInstruction.ts`);
- gets a library card in its subject group.

### Part 3: Activities as blocks in the custom maker

**New block kind:**

```ts
| { kind: "ACTIVITY"; type: string; config: unknown }   // any registered type except KDG_CUSTOM
```

`normalizeBlock` keeps it only if `type` is registered and isn't `KDG_CUSTOM`. It runs the config through
that plugin's normal parsing/defaults, as `parseKindergartenConfig` does.

**Printing a body without its frame.** Built-ins render inside `ActivityFrame` (border, number, instruction,
marks). A new `BareFrameContext` (in `_shared.tsx`) makes `ActivityFrame` render only its children. The
`ACTIVITY` block renders `plugin.renderPrint` inside that context, so the item shows just the body (chain,
columns, sum). Activities that don't use `ActivityFrame` yet (e.g. `pictureMatch`'s own border) are moved
onto it as part of this work. A test checks that every registered plugin renders bare without its
instruction text.

**Editing.**
- *On the page:* the embedded body gets its own edit-on-page provider whose `update` writes the new config
  back into that block. Taps, blanks and picture swaps inside it work exactly as they do on the standalone
  activity.
- *In the side panel:* when an `ACTIVITY` block is selected, the panel shows that plugin's `renderPanel`
  (or `renderEditor` if it has none), with its instruction field hidden.

**Adding one.** The "+ piece" menu gets **"Activity…"**, which opens a picker of all activities grouped by
subject (the same groups and search as `ActivityLibrary`). The block starts with that activity's default
config for the worksheet's subject.

**Layout.**
- An item holding an `ACTIVITY` block lays it out at the full width of the item.
- Other blocks in the item sit above or below it, not squeezed beside it.
- `isCustomHalfWidth` is true only if there's one item and the embedded plugin's own `halfWidth(config)` is
  true.

**Smaller upgrades that help "any activity":**
- Optional item labels: none, (a) (b) (c), or 1 2 3.
- Optional box around each item.
- A **Heading** text block style: bold, full width, for sub-parts inside one activity.

**Limits.** `CUSTOM_CONFIG_MAX_CHARS` rises from 20,000 to 60,000, because embedded configs are larger. The
"too large" message stays.

**Answer key.** `showKey` reaches embedded bodies the same way it reaches the standalone print.

## Constraints

- Next.js in this repo has breaking changes: read `node_modules/next/dist/docs/` before touching routes or
  config (AGENTS.md).
- No migration. Everything is config JSON on the existing question rows and `PresetOverride` rows.
- Existing snapshot tests (`__snapshots__`) must keep passing for unchanged configs. That is the check that
  old worksheets print the same.
- Auto-pack (`worksheetPack.ts`) measures rendered sizes, so the new content must render at a stable size
  (no layout shifts after images load). Give upload `<img>`s a fixed box.

## Order of work

1. Part 1, the upload fix. Ship it first, because it unblocks matching with your own pictures today.
2. Part 1, the library and recent uploads.
3. Part 2: #8, #9, #5, #4 (extensions), then #3 and #6 (chain), then #1 and #7 (new types).
4. Part 3.

## Calls made during the builder check (correct any)

1. **Several items with embedded activities:** `perRow` still applies, so two worms can sit side by side.
   Inside an item, the embedded body takes the item's full width.
2. **Bare rendering:** add a bare branch through `BareFrameContext` and avoid refactoring frame markup. A
   snapshot may be updated only where the diff is wrapper markup with no visible change, and each such
   update is called out in the PR.
3. **Uploaded picture URLs:** every reader of a picture field accepts values starting with `/api/uploads/`.
   No normalizer drops them. If an uploaded file is missing, the print shows an empty picture box of the
   same size (no error text).
4. **Number names in count match:** English only, reusing the number-name helper the `numberNames`
   activity already has.
5. **Carry boxes:**
   - Add: a carry box over the next column.
   - Subtract: a small borrow box over the column that borrows.
   - Multiply: carry boxes aren't offered.
6. **New vs saved (#9):** explicit fields `columnHeaders` / `carryBoxes`. If a field is missing, it means
   off (saved worksheets). `defaultConfig` turns them on. A duplicated activity keeps whatever it had.
7. **Config size limit:** the builder checks for any server or API body limit and raises it alongside the
   constant.
8. **Ranges not aligned to tens (e.g. 47 → 22):** the first and last rows are shorter.

## Left to the builder

- The exact clipart list and drawings.
- The figure geometry for the new chain themes.
- The cluster layout for count groups.
- What the answer key shows for count match.
- The panel layout details for embedded blocks.
- The library card wording.
