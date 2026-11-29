# Custom KG Activity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Teachers build their own Nursery/KG worksheet activity from blocks in the studio, and save good ones to a school-wide library.

**Architecture:** One new activity plugin `KDG_CUSTOM` whose config is a list of cells (each a line-up of blocks) flowing `perRow` across. Library entries are copies stored as `PresetOverride` rows (`kind = "CUSTOM_ACTIVITY"`), mirroring worksheet templates; adding one inserts a copy of its config onto the worksheet.

**Tech Stack:** Next.js (repo's version — read `node_modules/next/dist/docs/` before route code), React, Prisma, zod, vitest (`npm test`), Tailwind, lucide-react.

**Spec:** `docs/superpowers/specs/2026-11-29-custom-kg-activity-design.md`

## Global Constraints

- No database migration. Reuse `PresetOverride` with `kind = "CUSTOM_ACTIVITY"`.
- Config must fit the add route's limit: `options` is `string[]` max 4, each max 20 000 chars. The config is one JSON string in `options[0]`; if `JSON.stringify(config).length > 20000`, refuse with "This activity is too large — split it into two activities."
- `perRow` is 1–4. Images are stored as upload file names (`uploadImage` result), never data URLs.
- Unknown block kinds in saved configs are skipped on print and in the editor, never crash.
- Library permissions: any teacher can save; only the saver (`updatedById`) or `ADMIN`/`SUPER_ADMIN` can rename, change subject, update or delete. Audit every write with `recordAudit`, as `worksheet-templates` does.
- Editing a library entry never changes worksheets that already used it (they hold copies).
- Marks: the inspector's existing Marks stepper, default 2. Answer fields are optional and only show in the editor's own `PreviewBox` (`showKey`), like `answerLines`; nothing auto-grades.
- Copy: library card label "Custom activity"; saved entries show a "Custom" badge; buttons "Add another like this", "Save to library", "Update library entry", "Save as new".

## Review Focus

1. A saved config with a block kind this version doesn't know (or a malformed block) — prints the other blocks, editor shows them, no crash. → Task 1 `normalizeCustomConfig` test.
2. A cell with long text or a large picture at `perRow = 4` — wraps inside its cell, never overflows the activity frame. → Task 2 static-markup test (cells use `min-w-0` + `flex-wrap`).
3. An empty activity (no cells, or cells with no blocks) — `validateConfig` refuses, print shows nothing broken. → Task 1 test.
4. "Update library entry" when the entry was deleted, or by someone who didn't save it — falls back to "Save as new" / 403 with a plain message. → Task 4 test on `canManage` + Task 5 UI rule.
5. Adding a library entry whose config fails today's validation (e.g. saved before a limit changed) — normalized on add, not rejected silently. → Task 5 test on `entryToSnapshot`.

---

### Task 1: Config model and pure helpers

**Files:**
- Create: `src/lib/kindergarten/customActivity.ts`
- Test: `src/lib/kindergarten/customActivity.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type BlockSize = "S" | "M" | "L";
  export type CustomBlock =
    | { kind: "PICTURE"; clipartId?: string; customImageUrl?: string; size: BlockSize }
    | { kind: "TEXT"; text: string; size: BlockSize; bold?: boolean }
    | { kind: "TRACE"; text: string }
    | { kind: "BOX"; count: number; round?: boolean; answer?: string }          // count 1–6
    | { kind: "LINES"; ruling: RulingType; count: number; answer?: string }     // count 1–4
    | { kind: "TICK"; answer?: boolean }
    | { kind: "CHOICES"; options: string[]; style: "CIRCLE" | "TICK"; correctIndex?: number } // 2–5 options
    | { kind: "IMAGE_ANSWER"; imageUrl: string; answerSpace: "LINES" | "BOX" | "NONE"; heightMm: number }; // 20–150
  export type CustomBlockKind = CustomBlock["kind"];
  export interface CustomCell { blocks: CustomBlock[] }
  export interface CustomActivityConfig { instruction: string; cells: CustomCell[]; perRow: number; libraryId?: string }
  export const CUSTOM_CONFIG_MAX_CHARS = 20000;
  export function customDefaultConfig(): CustomActivityConfig;        // one cell: PICTURE(M, "apple") + BOX(1); perRow 3; instruction "Look and write."
  export function newBlock(kind: CustomBlockKind): CustomBlock;       // sensible default per kind
  export function normalizeCustomConfig(raw: unknown): CustomActivityConfig; // drops unknown/malformed blocks, clamps counts/perRow/heightMm
  export function validateCustomConfig(raw: unknown): { valid: boolean; error?: string };
  export function copyCell(c: CustomActivityConfig, index: number): CustomActivityConfig; // inserts a deep copy after index
  export function moveItem<T>(list: T[], from: number, to: number): T[];
  export function isCustomHalfWidth(c: CustomActivityConfig): boolean;
  export function customSummary(c: CustomActivityConfig): string;     // e.g. "3 cells · picture, box"
  ```
  `RulingType` comes from `./types`.

- [ ] **Step 1: Write the failing tests** in `customActivity.test.ts`:
  - `normalizeCustomConfig drops unknown blocks` — input cell `[{kind:"PICTURE",size:"M",clipartId:"apple"},{kind:"WHATEVER"},null,{kind:"BOX",count:99}]` → blocks `[PICTURE, BOX{count:6}]`.
  - `normalizeCustomConfig clamps perRow` — `perRow: 0` → 1, `perRow: 9` → 4, missing → 3.
  - `validateCustomConfig refuses an empty activity` — `cells: []` → `valid:false`; `cells:[{blocks:[]}]` → `valid:false`; default config → `valid:true`.
  - `validateCustomConfig refuses an oversized config` — a TEXT block with 20 001 chars → `valid:false`, error contains "too large".
  - `copyCell inserts a deep copy right after` — mutating the copy's block doesn't change the original; length +1; copy at index+1.
  - `isCustomHalfWidth` — true for `perRow 1`, single cell of `PICTURE + BOX`; false when any cell has `LINES`, `IMAGE_ANSWER`, or more than 3 blocks, or `cells.length > 4`.

- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/customActivity.test.ts` — Expected: FAIL (module not found).

- [ ] **Step 3: Implement** the interface above in `customActivity.ts`. `validateCustomConfig` runs `normalizeCustomConfig` first, then checks at least one cell with at least one block, and `JSON.stringify(config).length <= CUSTOM_CONFIG_MAX_CHARS`, error copy from Global Constraints.

- [ ] **Step 4: Run** the same command — Expected: PASS.

- [ ] **Step 5: Commit** `feat(kindergarten): custom activity config model`

---

### Task 2: Print body and plugin registration

**Files:**
- Create: `src/lib/kindergarten/activities/custom.tsx`
- Modify: `src/lib/constants.ts` (add `"KDG_CUSTOM"` to `KINDERGARTEN_QUESTION_TYPES`), `src/lib/kindergarten/registry.ts` (register `customActivityPlugin` last)
- Test: `src/lib/kindergarten/activities/custom.test.tsx`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces:
  ```ts
  export function CustomActivityBody(props: { config: CustomActivityConfig; showKey?: boolean }): JSX.Element;
  export const customActivityPlugin: KindergartenActivityPlugin<CustomActivityConfig>;
  // type "KDG_CUSTOM", label "Custom activity", shortLabel "Custom", category "general",
  // iconName "Plus", defaultConfig customDefaultConfig, validateConfig validateCustomConfig,
  // halfWidth isCustomHalfWidth, getSummary customSummary, renderEditor from Task 3 (placeholder until then)
  ```

- [ ] **Step 1: Write the failing tests** (`renderToStaticMarkup`, as in `verticalSum.test.tsx`):
  - `renders one element per cell in a perRow grid` — 5 cells, `perRow 3` → markup has `grid-template-columns:repeat(3` (inline style) and 5 cell wrappers (`data-cell`).
  - `prints every block kind` — one cell per kind; markup contains the TEXT string, TRACE text with the dotted class used by `FourLineGuide`, `border-dashed` for BOX, the CHOICES options, an `<img` whose `src` is the stored `imageUrl` for IMAGE_ANSWER (store the picker's `item.customUrl` as-is for both PICTURE `customImageUrl` and IMAGE_ANSWER `imageUrl`, as `countItems` does).
  - `answers show only with showKey` — BOX `answer:"b"`: absent from markup without `showKey`, present with it.
  - `skips unknown blocks` — config passed raw with `{kind:"NOPE"}` renders without throwing.
  - `cells can't overflow` — cell wrapper has `min-w-0` and `flex-wrap`.
  - `is registered` — `getKindergartenActivity("KDG_CUSTOM")?.label === "Custom activity"`; existing `src/lib/kindergarten.test.ts` still passes.

- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/activities/custom.test.tsx` — Expected: FAIL.

- [ ] **Step 3: Implement** `CustomActivityBody` (normalizes config first; CSS grid of `perRow` columns; each cell `flex flex-wrap items-center gap-2 min-w-0`; PICTURE via `Art` or `<img src={customImageUrl}>` at S/M/L = 32/46/64 px; BOX via `AnswerBox`; LINES/TRACE via `FourLineGuide`; IMAGE_ANSWER = image at `heightMm` then lines or a box), the print component wrapping it in `ActivityFrame`, and the plugin. Register it; add the constant. Then `grep -rn "KDG_EVS_HOME" src --include=*.ts*` and add `KDG_CUSTOM` wherever every KG type is listed (labels, auto-instruction, export formats) — skip places that only list specific types.

- [ ] **Step 4: Run** `npm test` — Expected: all PASS.

- [ ] **Step 5: Commit** `feat(kindergarten): KDG_CUSTOM activity printing`

---

### Task 3: Editor

**Files:**
- Create: `src/lib/kindergarten/activities/customEditor.tsx`
- Modify: `src/lib/kindergarten/activities/custom.tsx` (use it as `renderEditor`)
- Test: `src/lib/kindergarten/activities/customEditor.test.tsx`

**Interfaces:**
- Consumes: Task 1 helpers (`newBlock`, `copyCell`, `moveItem`, `normalizeCustomConfig`, `validateCustomConfig`), Task 2 `CustomActivityBody`.
- Produces: `export function CustomActivityEditor(props: KindergartenEditorProps<CustomActivityConfig>): JSX.Element`.

- [ ] **Step 1: Write the failing tests** (static markup):
  - `shows a block row for every block kind` — a config with each kind renders an editor control labelled with each kind's name (Picture, Text, Trace, Answer box, Writing lines, Tick box, Choices, Own picture).
  - `offers "Add another like this"` — markup contains that button text.
  - `shows the size error` — oversized config renders the "too large" message.

- [ ] **Step 2: Run** `npx vitest run src/lib/kindergarten/activities/customEditor.test.tsx` — Expected: FAIL.

- [ ] **Step 3: Implement** with `editor-kit` (`EditorShell`, `InstructionField`, `NumberStepper` for "Side by side" 1–4, `RowList` for cells, `ChoiceChips`, `PictureChip`, `Field`). Each cell: its blocks listed with up/down/remove, a "+ block" menu (the 8 kinds via `newBlock`), inline fields per kind; PICTURE and IMAGE_ANSWER open `ClipartPickerModal` (IMAGE_ANSWER keeps only uploads). Cell actions: up/down/remove/"Add another like this" (`copyCell`). Show `validateCustomConfig(config).error` above the list when invalid. End with `<PreviewBox><CustomActivityBody config={config} showKey /></PreviewBox>`.

- [ ] **Step 4: Run** `npm test` — Expected: PASS.

- [ ] **Step 5: Commit** `feat(kindergarten): custom activity editor`

---

### Task 4: Library storage and API

**Files:**
- Create: `src/lib/customActivities.ts`, `src/app/api/custom-activities/route.ts`, `src/app/api/custom-activities/[id]/route.ts`
- Test: `src/lib/customActivities.test.ts`

**Interfaces:**
- Consumes: Task 1 `normalizeCustomConfig`, `validateCustomConfig`.
- Produces:
  ```ts
  export const CUSTOM_ACTIVITY_KIND = "CUSTOM_ACTIVITY";
  export type CustomLibraryEntry = { id: string; name: string; subject: string; className?: string; text: string; config: CustomActivityConfig; marks: number; createdById?: string; createdByName?: string };
  export function cleanEntry(input: { name: string; subject: string; className?: string; text: string; config: unknown; marks: number }): Omit<CustomLibraryEntry, "id" | "createdById" | "createdByName">; // throws Error with plain copy
  export function canManage(entry: { createdById?: string }, user: { id: string; role: string }): boolean;
  ```
  Routes (JSON):
  - `GET /api/custom-activities` → `CustomLibraryEntry[]` newest first (`hidden: false`).
  - `POST /api/custom-activities` body `{name, subject, className?, text, config, marks}` → created entry; id `ca-${randomUUID().slice(0,8)}`.
  - `PATCH /api/custom-activities/[id]` body any of `{name, subject, className, text, config, marks}` → updated entry; 404 missing, 403 when `!canManage` ("Only the teacher who saved this activity, or an administrator, can change it").
  - `DELETE /api/custom-activities/[id]` → `{ok:true}`; same 404/403.
  Audit actions: `CUSTOM_ACTIVITY_CREATE`, `CUSTOM_ACTIVITY_UPDATE`, `CUSTOM_ACTIVITY_DELETE`, entity `"PRESET"`.

- [ ] **Step 1: Write the failing tests:**
  - `cleanEntry trims and requires a name` — `"  "` throws "Give the activity a name"; name sliced to 80.
  - `cleanEntry refuses an invalid config` — empty cells throws the validation error.
  - `cleanEntry clamps marks to 1–20, default 2`.
  - `canManage` — creator true; other teacher false; `ADMIN` and `SUPER_ADMIN` true.

- [ ] **Step 2: Run** `npx vitest run src/lib/customActivities.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** `customActivities.ts`, then the two routes modelled line-for-line on `src/app/api/worksheet-templates/route.ts` and `[id]/route.ts` (`route`, `body`, `HttpError`, zod schemas with `config: z.unknown()`, `name` max 200, `subject` max 80). Read the Next.js route docs first.

- [ ] **Step 4: Run** `npm test` and `npx tsc --noEmit` — Expected: PASS, no type errors.

- [ ] **Step 5: Commit** `feat(kindergarten): custom activity library API`

---

### Task 5: Studio wiring

**Files:**
- Create: `src/components/worksheet-studio/customLibrary.ts`, `src/components/worksheet-studio/SaveToLibraryModal.tsx`
- Modify: `src/components/worksheet-studio/useWorksheet.ts` (add `addSnapshot`), `ActivityLibrary.tsx` (saved entries + manage), `ActivityInspector.tsx` (save/update buttons for `KDG_CUSTOM`), `WorksheetStudio.tsx` (wire both)
- Test: `src/components/worksheet-studio/customLibrary.test.ts`

**Interfaces:**
- Consumes: Task 4 routes and `CustomLibraryEntry`, `canManage`; Task 1 `normalizeCustomConfig`.
- Produces:
  ```ts
  // customLibrary.ts
  export function entriesForLibrary(entries: CustomLibraryEntry[], opts: { subject?: string | null; showAll: boolean; query: string }): CustomLibraryEntry[];
  // same subject rules as libraryGroups: own subject (via subjectCategory) unless showAll or a query; query matches name/text
  export function entryToSnapshot(e: CustomLibraryEntry): { type: "KDG_CUSTOM"; text: string; options: [string]; marks: number };
  // options[0] = JSON of normalizeCustomConfig(e.config) with libraryId = e.id
  // useWorksheet
  addSnapshot(snap: Snapshot, label: string): Promise<string | undefined>; // same undo/redo record as add()
  ```

- [ ] **Step 1: Write the failing tests:**
  - `entriesForLibrary keeps the worksheet's subject` — entries English/Hindi, subject "English" → only English; `showAll` → both; query "hindi" → only that one.
  - `entryToSnapshot normalizes and stamps libraryId` — entry with an unknown block → options[0] parses to config without it and `libraryId === entry.id`.

- [ ] **Step 2: Run** `npx vitest run src/components/worksheet-studio/customLibrary.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement:**
  - `useWorksheet.addSnapshot` by factoring `add()` so both share `insert` + `record`.
  - `ActivityLibrary`: fetch `GET /api/custom-activities` on open; render `entriesForLibrary` results inside the matching subject group with a "Custom" badge and the class tag if set; clicking adds via a new `onAddEntry(e)` prop. Entries the user `canManage` get a small menu: Rename, Change subject, Delete (confirm first).
  - Add `Plus` to the `ICONS` map in `ActivityLibrary.tsx` (it is imported but not mapped) so the "Custom activity" card gets its icon.
  - `ActivityInspector`: when `activity.plugin.type === "KDG_CUSTOM"`, show "Save to library" (opens `SaveToLibraryModal`: name default = instruction, subject default = worksheet subject, class default = worksheet class → POST). If config has `libraryId` and that entry exists and `canManage`, also show "Update library entry" (PATCH config/text/marks); if the entry is gone, show "Save as new" instead of Update.
  - Show API errors with the studio's existing error/announce pattern.

- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run lint` — Expected: all pass.

- [ ] **Step 5: Commit** `feat(worksheet-studio): add, save and manage custom activities`

---

### Task 6: End-to-end check in the browser

- [ ] **Step 1:** `preview_start {name:"dev"}`, open a KG worksheet in the studio.
- [ ] **Step 2:** Add "Custom activity"; build a cell "picture + box", "Add another like this" ×5, `perRow 3`; add a Writing lines block; add an Own picture block with an upload. Confirm the page preview updates and nothing overflows; check console has no errors.
- [ ] **Step 3:** Save to library (subject English). Reopen the library: entry appears under English with "Custom" badge; add it to the worksheet; edit the copy; "Update library entry"; confirm the first worksheet copy is unchanged.
- [ ] **Step 4:** Open the print view; auto-arrange; confirm the custom activity packs (half width when short) and prints cleanly. Screenshot as proof.
- [ ] **Step 5:** Save the worksheet as a template and use the template on a new worksheet; the custom activity comes along.
