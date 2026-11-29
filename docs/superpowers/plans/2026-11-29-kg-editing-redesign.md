# KG Editing Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Teachers change the selected worksheet activity by clicking it on the page, and the side panel shows only a few picture choices; first wave = custom activity, Number Grid, Count items, Compare, Missing letters, Trace & Write.

**Architecture:** A React context (`EditOnPageContext`) is provided by the studio canvas around the selected activity only. Print components swap plain text/pictures/boxes for primitives that render the *identical* markup without the context and become clickable with it. Converted plugins add a short `renderPanel`; `renderEditor` stays for the Question Bank form.

**Tech Stack:** Next.js 16 (read `node_modules/next/dist/docs/` before page code), React, Tailwind, lucide-react, vitest + `react-dom/server` (static markup; no DOM testing library).

**Spec:** `docs/superpowers/specs/2026-11-29-kg-editing-redesign-design.md`

## Global Constraints

- Printed output unchanged: every converted print component, rendered **without** the context, produces the same markup as before (snapshot guard written before the conversion).
- All edits go through `ws.edit(activity, { config } | { text })` — drafts, autosave, undo/redo. No second save path.
- Only the selected activity is editable; clicking an unselected one only selects it.
- While editing, overlays (hover outline, ×, popovers) are absolutely positioned; the only in-flow additions are `AddItemTile` and the custom activity's "+ piece" button.
- Panel rule: at most ~3 choices up front as `PictureChoice` tiles; rare settings under `MoreChoices`; no duplicate of the page in the panel.
- Question Bank form (`src/components/QuestionForm.tsx`) keeps using `renderEditor` unchanged.
- The spec's `editsOnPage?: true` flag is expressed as the presence of `renderPanel` (one field instead of two; the Question Bank still needs the full `renderEditor`).
- No new block kinds; the custom config gains only optional `shape?: string`.
- Copy: page hint "Click any word or picture to change it"; tile "+ Add one more"; button "+ piece"; panel fold "More choices"; custom shapes: "Picture + box", "Picture + line", "Word + line", "Circle the right one", "Tick the picture", "Trace the word", "My own picture + lines", "Question + answer line", fallback "Your own shape".

## Review Focus

1. Typing in a word then clicking another activity — the text commits on blur, not lost. → Task 1 `commitText` test + Task 10 browser check.
2. Clearing a word or instruction to empty — keeps the old value (instruction: falls back to default). → Task 1 `commitText` test.
3. Removing items down to one — × is hidden on the last item; an activity never ends up empty. → Task 1 `canRemove` test; Tasks 4, 6–9 use it.
4. Undo right after an on-page edit — reverts it (same path as panel edits). → Task 10 browser check.
5. Picture popover near the page edge / narrow screen — stays on screen. → Task 10 browser check at the bottom-sheet width.

---

### Task 1: Edit-on-page toolkit and panel controls

**Files:**
- Create: `src/lib/kindergarten/edit-on-page/context.ts`, `src/lib/kindergarten/edit-on-page/primitives.tsx`, `src/lib/kindergarten/edit-on-page/index.ts`
- Modify: `src/lib/kindergarten/editor-kit/index.tsx` (add `PictureChoice`, `MoreChoices`), `src/lib/kindergarten/activities/_shared.tsx` (`ActivityFrame` instruction → `EditableInstruction`), `src/lib/kindergarten/types.ts`
- Test: `src/lib/kindergarten/edit-on-page/editOnPage.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  // context.ts
  export type EditOnPage = { config: unknown; update(next: unknown): void; instruction: string; setInstruction(t: string): void; defaultInstruction: string };
  export const EditOnPageContext: React.Context<EditOnPage | null>;
  export function useEditOnPage<T>(): (Omit<EditOnPage, "config" | "update"> & { config: T; update(next: T): void }) | null;
  export function commitText(previous: string, next: string): string; // trimmed next, or previous when next is blank
  export function canRemove(count: number): boolean;                  // count > 1
  // primitives.tsx — each renders exactly its plain child/markup when the context is null
  export function EditableText(p: { value: string; onCommit(v: string): void; label: string; children: React.ReactElement; mode?: "inline" | "popover" }): JSX.Element;
  export function EditablePicture(p: { clipartId?: string; customUrl?: string; onPick(p: { clipartId?: string; customUrl?: string }): void; uploadsOnly?: boolean; children: React.ReactElement }): JSX.Element;
  export function TapToggle(p: { on: boolean; onToggle(): void; label: string; children: React.ReactElement }): JSX.Element;
  export function RemovableItem(p: { onRemove?: () => void; children: React.ReactElement }): JSX.Element; // no × when onRemove undefined
  export function AddItemTile(p: { onAdd(): void; label?: string }): JSX.Element | null;              // null when not editing; default label "+ Add one more"
  export function EditableInstruction(p: { text: string }): JSX.Element;                              // plain text when not editing
  // editor-kit
  export function PictureChoice<T extends string | number>(p: { label: string; value: T; options: { value: T; label: string; preview: React.ReactNode }[]; onChange(v: T): void }): JSX.Element;
  export function MoreChoices(p: { children: React.ReactNode }): JSX.Element; // fold titled "More choices"
  // types.ts — KindergartenActivityPlugin gains
  renderPanel?: React.ComponentType<KindergartenEditorProps<TConfig>>; // studio short panel; presence = converted
  ```
  Children-wrapping primitives use `cloneElement` to add props/handlers (and an absolutely positioned overlay child only when editing), so markup without context is the child unchanged.

- [ ] **Step 1: Write the failing tests** (`editOnPage.test.tsx`):
  - `commitText keeps the old value for blank input` — `commitText("cat","  ")==="cat"`, `commitText("cat"," dog ")==="dog"`.
  - `canRemove` — `canRemove(1)===false`, `canRemove(2)===true`.
  - `primitives render the plain child without the context` — for each of `EditableText`, `EditablePicture`, `TapToggle`, `RemovableItem` wrapping `<span className="x">a</span>`: markup equals `renderToStaticMarkup(<span className="x">a</span>)`; `AddItemTile` renders `""`.
  - `primitives become controls with the context` — inside `<EditOnPageContext.Provider value={…}>`: `EditableText label="Word"` markup contains `aria-label="Word"` and `tabindex="0"`; `TapToggle on` contains `aria-pressed="true"`; `AddItemTile` contains `+ Add one more`; `RemovableItem` with `onRemove` contains `aria-label="Remove"`.
  - `ActivityFrame instruction is plain without context, editable with it` — without: no `aria-label="Instruction"`; with: has it.
  - `PictureChoice marks the chosen tile` — contains `aria-pressed="true"` once and each label.

- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/edit-on-page` — Expected: FAIL (modules missing).

- [ ] **Step 3: Implement** the interface. `EditableText` inline mode swaps the child for an `<input>` with the child's className while focused; popover mode opens an absolutely positioned input over the child (for text drawn in SVG). Enter/blur → `onCommit(commitText(value, input))`; Escape cancels. `EditablePicture` popover reuses `searchClipart` and `uploadImage`/`imageUrl` (as `ClipartPickerModal` does), clamped inside the viewport. Hover outline: `outline-dashed outline-2 outline-indigo-400`.

- [ ] **Step 4: Run** `npx vitest run src/lib/kindergarten/edit-on-page` then `npm test` — Expected: PASS, whole suite green (ActivityFrame markup unchanged without context).

- [ ] **Step 5: Commit** `feat(kindergarten): edit-on-page toolkit and picture choices`

---

### Task 2: Studio wiring

**Files:**
- Modify: `src/components/worksheet-studio/WorksheetCanvas.tsx` (provide context around the selected activity; selected card drops `role="button"`, `tabIndex`, key handler; hint line), `src/components/worksheet-studio/WorksheetStudio.tsx` (pass `onEdit`), `src/components/worksheet-studio/ActivityInspector.tsx` (use `renderPanel` when present)
- Create: `src/components/worksheet-studio/editOnPageValue.ts`
- Test: `src/components/worksheet-studio/editOnPageValue.test.ts`, `src/components/worksheet-studio/inspectorPanel.test.tsx`

**Interfaces:**
- Consumes: Task 1 `EditOnPage`, `renderPanel`.
- Produces: `export function editOnPageValue(draft: Draft, plugin: AnyActivityPlugin, onEdit: (patch: Partial<Draft>) => void): EditOnPage` (`defaultInstruction` = `plugin.defaultConfig().instruction ?? plugin.label`; `setInstruction(t)` → `onEdit({ text: commitText(default, t) })`; `update(c)` → `onEdit({ config: c })`). Canvas prop `onEdit(a: Activity, patch: Partial<Draft>): void`.

- [ ] **Step 1: Write the failing tests:**
  - `editOnPageValue routes edits to the draft` — `update(x)` calls `onEdit({config:x})`; `setInstruction("  ")` calls `onEdit({text: defaultInstruction})`.
  - `inspector shows renderPanel when the plugin has one` — render `ActivityInspector` with a fake plugin having both: markup contains the panel's marker text, not the editor's; without `renderPanel`, the editor's.

- [ ] **Step 2: Run** `npx vitest run src/components/worksheet-studio/editOnPageValue.test.ts src/components/worksheet-studio/inspectorPanel.test.tsx` — Expected: FAIL.

- [ ] **Step 3: Implement.** Canvas wraps `<Print …/>` of the selected activity only in `<EditOnPageContext.Provider value={editOnPageValue(draft, a.plugin, (p) => onEdit(a, p))}>`; the hint "Click any word or picture to change it" shows under it only when `a.plugin.renderPanel` exists.

- [ ] **Step 4: Run** `npm test` and `npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit** `feat(worksheet-studio): edit the selected activity on the page`

---

### Task 3: Custom activity shapes (pure)

**Files:**
- Create: `src/lib/kindergarten/customShapes.ts`
- Modify: `src/lib/kindergarten/customActivity.ts` (`shape?: string` kept by `normalizeCustomConfig`)
- Test: `src/lib/kindergarten/customShapes.test.ts`

**Interfaces:**
- Consumes: `CustomActivityConfig`, `CustomBlock`, `newBlock`, `copyCell`.
- Produces:
  ```ts
  export type ShapeId = "PICTURE_BOX" | "PICTURE_LINE" | "WORD_LINE" | "CIRCLE" | "TICK_PICTURE" | "TRACE" | "OWN_PICTURE" | "QUESTION_LINE";
  export const SHAPES: { id: ShapeId; label: string; blocks(): CustomBlock[] }[]; // labels = Global Constraints copy, order as listed
  export function shapeOf(c: CustomActivityConfig): ShapeId | null;       // c.shape when every cell's kinds equal that shape's kinds; else null
  export function startWithShape(id: ShapeId): CustomActivityConfig;     // 3 sample items, perRow 3, shape set
  export function applyShape(c: CustomActivityConfig, id: ShapeId): CustomActivityConfig; // keeps each item's first picture / first text where the new shape has one
  export function addPiece(c: CustomActivityConfig, kind: CustomBlockKind): CustomActivityConfig;   // appends newBlock(kind) to every cell
  export function removePiece(c: CustomActivityConfig, index: number): CustomActivityConfig;        // removes block at index from every cell whose block there has the same kind as cell 0's
  export function addItem(c: CustomActivityConfig): CustomActivityConfig;                            // copyCell(last)
  export function removeItem(c: CustomActivityConfig, index: number): CustomActivityConfig;          // no-op when 1 cell
  export function setBlockSize(c: CustomActivityConfig, size: BlockSize): CustomActivityConfig;      // PICTURE and TEXT blocks
  ```
  Shape kinds: PICTURE_BOX `PICTURE,BOX`; PICTURE_LINE `PICTURE,LINES(SINGLE_LINE)`; WORD_LINE `TEXT,LINES(SINGLE_LINE)`; CIRCLE `CHOICES(CIRCLE)`; TICK_PICTURE `PICTURE,TICK`; TRACE `TRACE`; OWN_PICTURE `IMAGE_ANSWER(LINES)`; QUESTION_LINE `TEXT(size L, bold),LINES(SINGLE_LINE)`.

- [ ] **Step 1: Write the failing tests:**
  - `startWithShape gives three items of that shape` — for each id: 3 cells, `shapeOf(...)===id`.
  - `applyShape keeps pictures` — PICTURE_BOX items with clipart cat/dog → PICTURE_LINE keeps cat/dog.
  - `addPiece makes it "your own shape"` — after `addPiece(startWithShape("PICTURE_BOX"),"TICK")`: every cell ends with TICK; `shapeOf===null`.
  - `removePiece removes from every item` — then `removePiece(c, 2)` → `shapeOf==="PICTURE_BOX"`.
  - `removeItem never empties` — on 1 cell returns same length 1.
  - `normalize keeps shape` — `normalizeCustomConfig({...startWithShape("TRACE")}).shape==="TRACE"`.

- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/customShapes.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** the interface.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(kindergarten): custom activity item shapes`

---

### Task 4: Custom activity on the page and its panel

**Files:**
- Modify: `src/lib/kindergarten/activities/custom.tsx` (Block → primitives; "+ piece" button; `renderPanel: CustomPanel`; `defaultConfig: () => startWithShape("PICTURE_BOX")`)
- Create: `src/lib/kindergarten/activities/customPanel.tsx`
- Test: `src/lib/kindergarten/activities/custom.test.tsx` (extend), `src/lib/kindergarten/activities/customPanel.test.tsx`

**Interfaces:**
- Consumes: Task 1 primitives, Task 3 helpers.
- Produces: `CustomPanel(props: KindergartenEditorProps<CustomActivityConfig>)`. `renderEditor` stays `CustomActivityEditor` (Question Bank).

- [ ] **Step 1: Write the snapshot guard first**: `custom print markup is unchanged` — `expect(render(sampleConfigWithEveryBlockKind)).toMatchSnapshot()`. Run `npx vitest run src/lib/kindergarten/activities/custom.test.tsx` — Expected: PASS, snapshot written. Commit the snapshot: `test(kindergarten): pin custom activity print markup`.
- [ ] **Step 2: Write the failing tests:**
  - `selected custom activity is editable on the page` — inside a Provider: markup contains `aria-label="Change picture"`, `+ Add one more`, `+ piece`, and `aria-label="Remove"` per item when >1 item.
  - `panel shows shapes, row count and size` — `CustomPanel` markup contains `Item looks like`, `Picture + box`, `How many in a row`, `Size`; with an "added piece" config contains `Your own shape` pressed.
- [ ] **Step 3: Run** both test files — Expected: new tests FAIL, snapshot PASS.
- [ ] **Step 4: Implement.** PICTURE → `EditablePicture`; TEXT/TRACE/CHOICES option text → `EditableText` (TRACE in popover mode); IMAGE_ANSWER → `EditablePicture uploadsOnly`; each cell → `RemovableItem` (`onRemove` only when `canRemove`); `AddItemTile` after the last cell; "+ piece" button (editing only) after cell 0's blocks opens a `PictureChoice` menu of block kinds → `addPiece`; hovering a block in cell 0 shows × → `removePiece`. Panel: `PictureChoice` of 8 shapes (+ "Your own shape" tile shown only when `shapeOf` is null) → `applyShape`; "How many in a row" 2/3/4; "Size" S/M/L → `setBlockSize`; first-time empty instruction defaults stay.
- [ ] **Step 5: Run** `npm test` — Expected: PASS including the snapshot.
- [ ] **Step 6: Commit** `feat(kindergarten): edit custom activities on the page`

---

### Tasks 5–9: First-wave built-in activities

Each task has the same shape. **Files:** modify the plugin file, add `renderPanel`, extend or create `<plugin>.editOnPage.test.tsx` next to it.

- [ ] **Step 1: Snapshot guard** — `"<name> print markup is unchanged"`: `renderToStaticMarkup(<Plugin.renderPrint config={defaultConfig} instructionText="" numberLabel="1." marks={2} />)` `.toMatchSnapshot()`. Run, expect PASS (snapshot written); commit `test(kindergarten): pin <name> print markup`.
- [ ] **Step 2: Failing tests** — the per-task assertions below, plus `panel shows only the up-front choices` (labels below present; "More choices" present; no `NumberStepper` text from the old editor up front unless listed).
- [ ] **Step 3: Run** the file — Expected: new tests FAIL.
- [ ] **Step 4: Implement** — wrap the print markup with primitives as listed; write the panel; keep `renderEditor` as is.
- [ ] **Step 5: Run** `npm test` — Expected: PASS incl. snapshot.
- [ ] **Step 6: Commit** `feat(kindergarten): edit <name> on the page`

| Task | Plugin file | On the page (primitives) | Pure helper + test | Panel up front / More choices |
|---|---|---|---|---|
| 5 | `numberGrid.tsx` (+ `components/MathSquareGrid.tsx`: optional `renderCell?(cell, index, node)` prop, default identity) | `TapToggle` per cell `label="<n>"`; `EditableInstruction` in its own frame header | `toggleGridCell(c, i)` flips only cell i (`numberGrid.editOnPage.test.tsx`) | "Which numbers" tiles 1–20 / 1–50 / 1–100 (re-use the existing presets' range logic, keeping blanks via the current `was` map) ; "Which are blank" tiles None / Every 2nd / Every 3rd / All but first (existing `BLANK_OPTIONS`, preview = mini grid). More: From/To steppers, Count down each column / across each row, Count backwards, columns |
| 6 | `countItems.tsx` | main picture and each group picture → `EditablePicture`; each group → `RemovableItem`; `AddItemTile` → add group | `addCountGroup(c)` copies last group (or main picture) with count 3; `removeCountGroup(c,i)` | "How many" stepper 1–20; "Answer" tiles Box / Circle / Choose; "Layout" tiles Row / Grid / Scattered. More: choice numbers |
| 7 | `compare.tsx` | each row's picture → `EditablePicture`; rows → `RemovableItem`; `AddItemTile` → copy last row | `addCompareRow(c)`, `removeCompareRow(c,i)` (never below 1) | "What to compare" tiles for each `CompareMode` with `MODE_LABEL` (preview = two sizes / counts). More: none |
| 8 | `missingLetters.tsx` | word → `EditableText` popover `label="Word"`; each letter → `TapToggle` (blank on/off); picture → `EditablePicture`; items → `RemovableItem`; `AddItemTile` | `toggleMissingBlank(c, item, idx)`; `setMissingWord(c, item, word)` keeps blanks that are still inside the word | "Letter help box" tiles Show / Hide. More: hint letters text field |
| 9 | `traceWrite.tsx` | each line → `RemovableItem` + `EditableText` popover `label="Text to trace"` over its model row; `AddItemTile` adds a line copying the last; `EditableInstruction` in its frame header | `addTraceLine(c)`, `removeTraceLine(c,i)` | "Lines" tiles 4-line / 2-line / Single / Boxes (preview = ruling sketch); "Trace or copy" tiles Dotted / Solid (keep `nextTraceInstruction` behaviour). More: font size, lines per item |

Per-task extra assertions (Step 2): with a Provider, the markup contains the listed `aria-label`s / `+ Add one more`; helpers return the expected config (e.g. `toggleGridCell(defaultConfig, 1).cells[1].isBlank === !defaultConfig.cells[1].isBlank` and every other cell unchanged).

---

### Task 10: Browser check

- [ ] **Step 1:** `preview_start {name:"dev"}`; sign in with the seed teacher (`scripts/seed.mjs`); open a KG worksheet in the studio.
- [ ] **Step 2:** For each first-wave activity: select it, change a picture, a word, a blank (where it has them); add and remove an item; press Ctrl+Z and confirm it undoes; open print view and confirm no edit controls appear.
- [ ] **Step 3:** Custom: add one, pick "Tick the picture", add a "+ piece", confirm the panel shows "Your own shape", remove the piece, confirm the shape returns.
- [ ] **Step 4:** Type into a word, then click another activity without pressing Enter — the change is kept. Resize to below `xl` (bottom-sheet panel) and open a picture popover near the right edge — it stays on screen. Check the console for errors. Screenshot each activity selected.
- [ ] **Step 5:** Clean up test data added to shared library/templates; note what stays on the test worksheet.
