# Custom KG worksheet activities — design

Date: 2026-11-29
Status: draft, awaiting approval

## Why

Every Nursery/KG worksheet activity today is a hand-written plugin in
`src/lib/kindergarten/activities/` (44 of them, registered in `registry.ts`).
When a teacher needs an activity none of them covers, the only way to get it is
for a developer to write a new plugin. The goal is a no-code way to make a
custom activity inside the worksheet studio, and to keep the good ones for reuse.

## Goals

- A teacher can add a **Custom activity** to any KG worksheet and build it in the
  normal inspector panel, from rows of blocks.
- It prints, packs on the page, carries marks, copies, reorders and goes into
  worksheet templates exactly like a built-in activity.
- **Save to library**: a custom activity can be saved school-wide with a name and
  subject; it then appears in the activity library under that subject and can be
  added to any worksheet.
- Saved library entries can be renamed/edited/deleted by their creator or an
  admin (same rule as worksheet templates).

## Non-goals

- A free-form drag-anywhere canvas (picked against; see Approaches).
- Drawn connections ("join with a line" between columns) — the built-in match
  activities stay the way to do that.
- Library entries that stay linked to worksheets (editing an entry does not
  change worksheets that already used it).
- Converting built-in activities into custom ones.

## Anti-goals

- A custom activity that looks or prints worse than built-ins (crowded rows,
  clipped content, broken page packing) — that would make it unusable for real
  papers.
- Any change to an already-printed worksheet when a library entry is edited or
  deleted.
- A database migration.

## Approaches considered

How custom: one-off on a worksheet vs saved to library vs **both** — picked
**both**: most custom activities start as a one-off, and only some are worth keeping.

How free: block rows vs free canvas vs **block rows plus an "own picture with
answer space" block** — picked the last: blocks cover common KG layouts and print
cleanly; the uploaded picture covers whatever blocks can't express. Free canvas
rejected as much more work and hard to keep tidy in print.

How stored:
- **A (picked).** One new type `KDG_CUSTOM` whose config *is* the block layout.
  Library entries are named copies stored as `PresetOverride` rows (like worksheet
  templates); adding one copies its config onto the worksheet. No migration,
  printed worksheets never change.
- B. Worksheets reference a library entry by id — needs a new table and lets a
  printed paper change underneath you.
- C. Library entries become generated registry types at load time — most work,
  fragile on rename/delete.

## The design

### The activity type

- New question type `KDG_CUSTOM`, added to `KINDERGARTEN_QUESTION_TYPES` in
  `src/lib/constants.ts`, and a plugin `src/lib/kindergarten/activities/custom.tsx`
  registered in `registry.ts`, category `general` (so it shows under every subject).
- Stored like every other activity: config JSON in the question's options
  (`serializeKindergartenConfig`), instruction in the question text.

### Config shape

```ts
type CustomBlock =
  | { kind: "PICTURE"; clipartId?: string; customImageUrl?: string; size: "S" | "M" | "L" }
  | { kind: "TEXT"; text: string; size: "S" | "M" | "L"; bold?: boolean }
  | { kind: "TRACE"; text: string }                       // dotted text to trace
  | { kind: "BOX"; count: number; round?: boolean; answer?: string }   // empty answer boxes
  | { kind: "LINES"; ruling: RulingType; count: number; answer?: string } // writing lines (4-line, 2-line, single, boxes)
  | { kind: "TICK"; answer?: boolean }                    // a tick box
  | { kind: "CHOICES"; options: string[]; style: "CIRCLE" | "TICK"; correctIndex?: number }
  | { kind: "IMAGE_ANSWER"; imageUrl: string; answerSpace: "LINES" | "BOX" | "NONE"; heightMm: number };

interface CustomCell { blocks: CustomBlock[]; }

interface CustomActivityConfig {
  instruction: string;
  cells: CustomCell[];
  perRow: number;          // how many cells sit side by side (1–4)
  libraryId?: string;      // library entry it was added from; used by "Update library entry"
}
```

### Cells and repetition

Most KG activities are "the same small unit, several times" (🍎 [ ] 🐱 [ ] 🥭 [ ]).
The teacher builds one **cell** (e.g. a picture + a box); "Add another like
this" copies it so only the picture/word needs changing. Cells flow `perRow`
across. An irregular activity is `perRow = 1` with different cells.

### Editor (inspector panel)

Built from `editor-kit` pieces (`EditorShell`, `InstructionField`, `RowList`,
`PictureChip`/`ClipartPickerModal`, `NumberStepper`, `ChoiceChips`):

- Instruction field.
- Cells list: add / copy / remove / reorder cells; within a cell, add a
  block from a small "+ block" menu, edit its fields inline, reorder, remove.
- Pictures use the existing clipart picker including upload (`uploadImage`).
- Answer-key fields (box/line answer, correct choice, tick) are optional.
- A **Save to library** button (see below).

### Print

- `renderPrint` lays cells out with the same `ActivityFrame` / `Art` /
  `AnswerBox` / `FourLineGuide` components the built-ins use, so it matches them.
- Answer key: answers print in green on the answer key, the way `answerLines`
  does (`showKey`).
- `halfWidth`: true only when every cell is short (e.g. one or two small blocks);
  otherwise full width. Builder decides the exact rule.
- Cells never overflow the column: blocks wrap or shrink to fit.

### Library

- Storage: `PresetOverride` rows with `kind = "CUSTOM_ACTIVITY"`, `presetId` a
  new id, `data = { name, subject, className?, text, config, marks }`,
  `updatedById/Name` = the saver. Mirrors `worksheetTemplates.ts`.
- API: `src/app/api/custom-activities/route.ts` (GET list, POST save) and
  `[id]/route.ts` (PATCH rename/edit, DELETE), with the creator-or-admin rule and
  audit records as in `worksheet-templates/[id]/route.ts`.
- "Save to library" asks for a name and subject (defaults: the activity's
  instruction and the worksheet's subject).
- The activity library (`ActivityLibrary.tsx` / `libraryGroups`) lists saved
  entries inside their subject's group, with a "Custom" badge; search finds them
  by name. Adding one calls the existing add-activity route with type
  `KDG_CUSTOM` and a copy of the saved config.
- A plain **Custom activity** card (blank, one starter cell) is always in the
  "Drawing, colouring & fun" group.
- Editing a library entry: open it in the inspector from the library (or save an
  edited worksheet copy over it — builder's call), but it never touches
  worksheets that already used it.

### Templates and auto-pack

- Worksheet templates already store `{type, text, options, marks}`, so custom
  activities travel inside templates with no change.
- Auto-pack (`worksheetPack.ts`) works on measured sizes, so it should need no
  change; confirm with a test.

## Constraints

- Next.js in this repo has breaking changes — read
  `node_modules/next/dist/docs/` before writing route/page code (AGENTS.md).
- Question options are limited to 4 strings of 20 000 chars each by the add route
  (`api/papers/[id]/activities/route.ts`); a large custom config must fit. Image
  blocks store upload file names, not data URLs.
- Saved configs must survive future block additions: `parseKindergartenConfig`
  merges defaults, and unknown block kinds must be skipped on print, not crash.

## Decisions after review (author's calls — check these)

1. **One structure, not two.** Drop `repeat`. The config is
   `{ instruction, perRow, cells: { blocks: CustomBlock[] }[] }`: a list of
   cells, each a short line-up of blocks, flowing `perRow` (1–4) across the
   page. An "Add another like this" button copies the last cell, so a teacher
   builds "picture + box" once and only swaps the picture/word for each copy.
   An irregular activity is simply `perRow = 1` with different cells.
2. **Size limit:** keep the add route's limits. Images are file names, so
   20 000 chars is ample; if a config would exceed it, the editor shows a clear
   "too large — split it into two activities" message and saving is refused.
3. **Editing library entries (v1):** from the library, rename, change subject,
   and delete (creator or admin). Changing the *content* is done by adding the
   entry to a worksheet, editing it, and pressing **Update library entry**,
   which uses `libraryId` to overwrite that entry (creator or admin only); if the
   entry no longer exists, the button becomes "Save as new". Worksheets already
   using it never change.
4. **Who and where:** the app is single-school (no tenant field), so "school-wide"
   means every user. Any teacher can save. Entries are listed under their subject
   for every class; the class is stored as an optional tag shown on the card, not
   a filter.
5. **Uploads:** upload files are never deleted with a paper today, so file names
   in library entries stay valid. No change needed.
6. **Marks:** set manually with the inspector's existing Marks stepper, default 2,
   like every built-in. Answer-key fields are optional and only affect the key
   print; nothing auto-grades.
7. **Type plumbing:** adding `KDG_CUSTOM` to `KINDERGARTEN_QUESTION_TYPES` covers
   the add route's validation; the builder should grep for places that switch on
   KG types (labels, exports, auto-instruction, tests listing all types) and
   handle the new one.

## Left to the builder

- Exact block field set and sizes, and the `halfWidth` rule.
- Editor layout details within the inspector.
- Test plan (follow the existing `*.test.tsx` patterns for activities).
