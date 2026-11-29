# KG worksheet editing redesign — design

Date: 2026-11-29
Status: draft, awaiting approval
Builds on: `2026-11-29-custom-kg-activity-design.md` (the custom activity and its library, already built on `feat/custom-kg-activity`).

## Why

Teachers find the worksheet activity editors hard: too many small buttons, settings spread
around the side panel, and no way to tell what a control will do before pressing it. The
Number Grid panel is typical: instruction, five preset chips, From/To steppers, "numbers left
blank" chips, a folded "More options" with direction and count-backwards, and a second copy
of the grid inside the panel to tap. The custom activity is worse: cells → blocks → per-block
cards, each with its own arrows and ×, and a "+ block" dropdown.

Success: a teacher who has never seen the studio can change an activity by clicking the thing
on the page they want different, and every remaining panel choice shows what it will produce.

## Decisions taken with the user

- **Edit on the page (A) + picture choices in the panel (B).** Chosen from three mockups
  (page editing / picture choices / sentence-style). Mockups:
  `.superpowers/brainstorm/2025-1795932803/content/editing-direction.html` and
  `custom-activity.html`.
- **Custom activity = ready-made item shapes + "add a piece"** (not shapes only).
- **Roll out with a shared toolkit, in waves (approach A)** — not all 44 at once, not panel-only.
- **First wave chosen by usage in the database**: Count items, Compare, Number Grid (4 uses
  each), Missing letters (3), plus Trace & Write (author's call: the core writing activity of
  every KG subject; tied with many others at 2). The data is thin (mostly test worksheets).

## Goals

1. On the studio page, the **selected** activity becomes editable in place:
   - click a word/number/instruction → type over it;
   - click a picture → a small popover: search clipart, or upload;
   - tap a box/cell → toggle it blank/filled (where the activity has blanks);
   - hover an item → × removes it; a "+ Add one more" tile adds an item (copy of the last).
2. The side panel shows **at most ~3 choices up front**, each as a picture of the result
   (`PictureChoice`), with the rest under one "More choices" fold. Marks and
   Up/Down/Copy/Remove stay at the panel bottom as today.
3. The custom activity is rebuilt around **8 item shapes** (picture + box, picture + line,
   word + line, circle the right one, tick the picture, trace the word, own picture + lines,
   question + answer line) and an on-page **"add a piece"** button.
4. First wave converted: Custom, Number Grid, Count items, Compare, Missing letters,
   Trace & Write. Every other activity keeps its current panel editor unchanged until a later
   wave.
5. The printed sheet is pixel-identical to today for every activity (editing affordances exist
   only in the studio).

## Non-goals

- Converting the remaining ~38 activities (later waves, same toolkit).
- Changes to the Question Bank form (`QuestionForm.tsx`), which keeps using `renderEditor`.
- Drag-to-reorder items inside an activity (Up/Down on the activity stays; item order changes
  by removing/adding for now).
- A new data model or migration for any activity (one additive optional field, `shape`, on the
  custom config — see decision 3).

## Anti-goals

- Any change to how a worksheet prints.
- Accidental edits: clicking an unselected activity must still just select it.
- A panel that still needs reading to understand (labels like "Count", "Step", raw steppers up
  front).
- Breaking saved worksheets, templates or custom-activity library entries.

## Approaches considered

- **A (picked) — shared on-page toolkit, rolled out in waves.** Build editable primitives once;
  each activity opts in by swapping plain text/pictures in its print component for them.
  Unconverted activities keep the current panel. Mixed period is the cost.
- B — redo all 44 at once. One huge change, slow to land, a toolkit mistake repeated 44 times.
- C — panel picture choices only, no page editing. Cheaper, but drops the half of the design
  the user chose.

## The design

### How page editing works (toolkit)

The studio page (`WorksheetCanvas.tsx`) and the print view both render `plugin.renderPrint`.
Page editing is an **opt-in edit context**:

- New `EditOnPageContext` (in `src/lib/kindergarten/edit-on-page/`). `WorksheetCanvas`
  provides it **only around the selected activity**, with
  `{ editing: true, config, update(nextConfig), instruction, setInstruction }` wired to
  `ws.edit(selected, { config | text })` — the same draft/autosave/undo path the panel uses.
- Everywhere else (other activities, print view, PDF, question bank), the context is absent
  and the primitives render exactly the plain markup they replace.
- Primitives (each renders plain output when not editing):
  - `EditableText` — inline `contentEditable`/input over the text, same font and size; Enter or
    blur commits; Escape cancels. Used for words, numbers, instruction.
  - `EditablePicture` — wraps `Art`/`<img>`; click opens a popover with clipart search
    (reuse `searchClipart` / `ClipartPickerModal` internals) and Upload (`uploadImage`).
  - `TapToggle` — a box/cell that toggles blank on tap (Number Grid cells, Missing letters
    letters).
  - `ItemFrame` — hover × to remove an item; `AddItemTile` — "+ Add one more".
  - `AddPieceButton` — custom activity only (below).
- The editable instruction is handled once, by `ActivityFrame` reading the context, so every
  converted activity gets it for free.
- Interaction rules: the activity card is `role="button"` today; while selected it must stop
  acting as a button (no nested interactive elements inside a button role) — clicks inside go
  to the primitives. Clicking an unselected activity only selects it. Escape still closes the
  editor. Keyboard: primitives are focusable and operable with Enter/Space.
- Visual affordance while editing: editable things show a dashed indigo outline on hover and a
  one-line hint under the activity ("Click any word or picture to change it").

### Panel: picture choices

- New `PictureChoice` control in `editor-kit`: a row of large tiles, each with a small rendered
  preview of the result and a short label; selected tile highlighted. Replaces `ChoiceChips`
  for choices that change how the activity looks.
- New `MoreChoices` fold (replaces "More options" wording) holding anything rare.
- Rule for converted editors: up front only the 2–3 choices a teacher most often changes; no
  steppers up front except "how many" counts; no duplicate of the page (e.g. Number Grid's tap
  grid in the panel is removed — tapping happens on the page).
- Converted plugins get a new optional field on `KindergartenActivityPlugin`:
  `editsOnPage?: true`. The inspector uses it to show the short panel and the page hint;
  unconverted plugins render their existing `renderEditor` unchanged.

### Custom activity, rebuilt

Data model stays `{ instruction, perRow, cells: { blocks }[] }` (so existing worksheets,
templates and library entries keep working). What changes is the UI on top:

- **Shapes** are templates: each shape is a block list (e.g. picture + box =
  `[PICTURE, BOX]`). A new activity starts by choosing a shape from the 8-tile gallery
  (`PictureChoice`), which fills 3 items with sample content.
- **Items** = cells. On the page: click picture → swap/upload; click word → type; × removes an
  item; "+ Add one more" copies the last item.
- **"Add a piece"**: a small "+ piece" button at the end of the selected activity's first item
  opens a picture menu of the block kinds (box, line, word, tick, picture, circle options,
  trace). Author's call: **a piece is added to every item** (KG rows are uniform; the content of
  the new piece is then edited per item). A piece can be removed the same way from any item
  (hover × on the piece) — again from every item.
- **Panel**: "Item looks like" (shape tiles; changing shape keeps each item's pictures and
  words where the new shape has a place for them), "How many in a row" (2/3/4 tiles), "Size"
  (S/M/L tiles), and the existing "Save to my library" / "Update library entry" buttons.
- A config that matches no shape (saved from the old editor, or after "add a piece") shows
  "Your own shape" selected in the panel; everything still edits on the page.
- The old cells/blocks editor (`customEditor.tsx`) is no longer shown in the studio; the
  Question Bank form keeps using it (see decision 5).

### First-wave activities: what moves to the page, what stays in the panel

| Activity | On the page | Panel up front | Under "More choices" |
|---|---|---|---|
| Number Grid | tap cells to blank/fill (numbers themselves are generated, not typed) | Which numbers (1–20 / 1–50 / 1–100 tiles + "Other…"), Which are blank (picture tiles: every 2nd, write the rest, all blank) | direction (down/across), count backwards, columns |
| Count items | click picture → swap; "+ Add one more" adds a group | Answer style (box / circle / choose) as picture tiles, Layout (row / grid / scattered) as tiles | extra groups, choice numbers |
| Compare | click each picture → swap; × / + add row | What to compare (bigger, taller, more…) as picture tiles | — |
| Missing letters | click word → type; tap a letter → blank/unblank; click picture → swap; × / + item | "Letter help box" on/off as picture tiles | hint letters |
| Trace & Write | click the text → type; × / + line | Lines (4-line / 2-line / single / boxes) as picture tiles, Trace or copy (dotted / solid) tiles | font size, lines per item |

(Exact tile sets are the builder's call within the rule above.)

## Constraints

- Next.js in this repo has breaking changes — read `node_modules/next/dist/docs/` before route
  or page code (AGENTS.md).
- Print output must not change: guard with static-markup tests that render each converted
  plugin's print component **without** the context and compare to the current output.
- Editing goes through `ws.edit` (drafts, autosave, undo/redo) — no second save path.
- Tests are vitest + `react-dom/server` static markup (no DOM testing library in the repo);
  interaction logic should live in pure functions so it can be tested; the end-to-end check
  is in the browser.
- Works at the studio's narrow layout too (inspector is a bottom sheet below `xl`); popovers
  must stay on screen.

## Decisions after review (author's calls — check these)

1. **Page vs print markup.** Without the edit context, every primitive renders exactly the
   markup it replaces (the print guard tests check this). With the context (selected activity
   only), hover outlines, × buttons and popovers are absolutely positioned overlays that do
   not move anything; the only in-flow additions are the "+ Add one more" tile and the
   "+ piece" button, which exist only while the activity is selected in the studio.
2. **Card interaction.** Dragging stays on the existing grip handle only (the card body is not
   draggable). While selected, the card drops `role="button"`/its key handler, so the
   primitives inside are the interactive elements. Deselect = the panel's close button,
   Escape, or clicking another activity / empty page, as today.
3. **Shapes use existing block kinds only** (no new kinds): picture + box = `PICTURE, BOX`;
   picture + line = `PICTURE, LINES(single)`; word + line = `TEXT, LINES(single)`; circle the
   right one = `CHOICES(circle)`; tick the picture = `PICTURE, TICK`; trace the word = `TRACE`;
   own picture + lines = `IMAGE_ANSWER(lines)`; question + answer line =
   `TEXT, LINES(single)` with the text above the line (a `TEXT` size/layout difference only).
   The chosen shape is stored as an optional `shape?: string` on the config (additive; old
   configs have none). If it's missing, or the cells' block kinds no longer match it (after
   "add a piece"), the panel shows "Your own shape".
4. **Add / remove a piece** appends `newBlock(kind)` defaults to every item (same defaults as
   today: picture = apple, word = "Text", box = 1). Works on legacy configs whose cells differ:
   the piece is appended to each. Removing a piece removes the block at that position from
   every item that has one of the same kind there.
5. **Question Bank form keeps today's cells/blocks editor** for the custom activity (no
   regression there); only the studio switches to the new editing.
6. **Number Grid** already stores per-cell `isBlank` (`NumberGridCell[]`), so tapping a cell
   just flips it; the "which are blank" tiles regenerate the pattern.
7. **Count items**: the count is a number in config (1–20); on the page, clicking the count
   badge/answer area is not editable (children write it) — the panel's "How many" stepper sets
   it. "+ Add one more" adds a group (`groups`), which already exists in the config.

## Left to the builder

- Exact visuals of tiles, popovers and hover outlines (follow existing Tailwind tokens).
- Exact tile sets per first-wave activity within the panel rule.
- How shape-switching maps content between block lists.
- File layout inside `edit-on-page/`.
