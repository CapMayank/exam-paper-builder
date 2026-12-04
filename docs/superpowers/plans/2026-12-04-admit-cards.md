# Admit Cards + Circulated Date Sheet Lock — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Super Admins print admit cards for one class of a circulated exam from an uploaded
class workbook and a picked Photos folder. Cards come 4 to an A4 landscape page in cut-stack
order. Once circulated, a date sheet is locked until someone unlocks it.

**Architecture:** Part 2 (the lock) is server-enforced in `src/lib/exams/server.ts`, and the
date sheet UI goes read-only. Admit cards run entirely in the browser:
- pure helpers in `src/lib/admitCards/` (xlsx reader, student parser, exam rows, class match,
  cut-stack order, checks), unit-tested in Node;
- one client page, `src/app/exams/[id]/admit-cards/page.tsx`, that reads the files, shows
  checks, and renders print sheets.

There are no new API routes and no schema change.

**Tech Stack:** Next.js 16 App Router (client page), React 19, TypeScript, Tailwind 4,
`fflate` (already a dependency) for unzipping `.xlsx`, Vitest (node environment).

**Spec:** `docs/superpowers/specs/2026-12-04-admit-cards-design.md`

## Global Constraints

- Read `node_modules/next/dist/docs/` before writing page code (AGENTS.md: this Next.js has breaking changes).
- No new dependencies. Parse `.xlsx` with `fflate` and string/regex XML parsing. Vitest runs in `environment: "node"`, which has no `DOMParser`.
- Student data never goes to the server, `console`, or `localStorage`. Read only these columns: `Roll`, `Enrol`, `StudentN`, `FatherN`, `Class`, `DOB`, `DSC_NO`, `Picture_Path`/`Picture-Path`.
- Test fixtures use synthetic names only. Never commit a real workbook or photo.
- Lock refusal: HTTP **409**, message exactly `This date sheet is circulated. Unlock to edit.`
- Unlock confirm copy, exactly: title `Unlock to edit?`, message `This moves the date sheet back to Draft. It prints with the DRAFT watermark and admit cards can't be printed until you mark it circulated again.`, confirm label `Unlock to edit`.
- Admit card blocked-on-draft copy: `Mark the date sheet circulated first`.
- Card text uses `SCHOOL_PRINT_NAME`, `SCHOOL_CODE`, `SCHOOL_LOCATION`, `DEFAULT_SCHOOL_LOGO` from `src/lib/constants.ts`.
- Dates on the card are `DD-MM-YYYY`. The day comes from `weekdayName()` in `src/lib/exams/dates.ts`.
- Print: `@page { size: A4 landscape; margin: 0 }`. Each sheet is exactly one page, and on-screen controls are hidden in print.
- Admit Cards page visible to Super Admins only (`isSuperAdmin` in `src/lib/permissions.ts`).

## Review Focus

1. **A workbook whose last rows are blank or only partly filled** (the real files have trailing empty rows). Expected: fully blank rows are ignored silently, and partial rows are reported. Pinned in Task 4.
2. **Cells stored as inline strings or numbers-as-text, plus DOB as an Excel serial vs a typed `18-07-2010` string.** Expected: both DOB forms come out as `18-07-2010`. Pinned in Tasks 3 and 4.
3. **The date sheet is circulated, but the chosen class has a cell with no subject on some date**, or the class is absent from every block. Expected: absent → a blocking issue. A date with no subject has no slot, so it simply isn't on the card. Pinned in Task 6.
4. **Picking the wrong Photos folder** (zero matches). Expected: every student is listed as missing a photo, with a "0 of N photos matched" headline, not a crash. Pinned in Task 6.
5. **Unlocking while someone else has the admit card page open.** Expected: their page re-checks the exam status before printing and blocks if it is now Draft. Pinned in Task 7 (refetch on print).

---

### Task 1: Server lock for circulated date sheets

**Files:**
- Modify: `src/lib/exams/server.ts` (`updateExam`, `addBlock`, `deleteBlock`, `patchBlock`, `setCell`)
- Modify: `src/lib/audit.ts` (add actions `EXAM_CIRCULATE`, `EXAM_UNLOCK`), `src/lib/activityLog.ts` (labels)
- Test: `src/lib/exams/lock.api.test.ts` (copy the session-mock, `req`, `p` and `as` helpers from `src/lib/exams/api.test.ts`)

**Interfaces:**
- Produces: `export async function assertEditable(examId: string): Promise<void>`, which throws `HttpError(409, "This date sheet is circulated. Unlock to edit.")` when `exam.status === "CIRCULATED"`.

**Locked:**
- `updateExam` when the input has any key other than `status`. Note that `signatureMode`, `showInstructions` and `instructions` are locked too, because they print on the date sheet.
- `addBlock`, `deleteBlock`, `patchBlock`, `setCell`.

**Open** (must keep working while circulated): `setSlotPaper`, `setSlotPrinted`,
`createMissingDrafts`, `addBooksFromPresets`, `linkFreePapers`, `linkNewPaper`, `copyExam`
(the copy is a new Draft), `deleteExam`.

- [ ] **Step 1: Write failing tests** in `lock.api.test.ts`. Use one Admin user, create an exam, add a block with one date and one class, set a cell, then `PATCH { status: "CIRCULATED" }`.
  - `it("refuses date sheet edits once circulated")`: each of these returns status `409` with `json.error` (match the error field name used in `api.test.ts`) equal to the lock message:
    - `PATCH /api/exams/[id]` with `{ name: "x" }`
    - `PATCH` with `{ signatureMode: "BLANK" }`
    - `POST /blocks`
    - `PATCH /blocks/[blockId]` with `{ timeText: "x" }`
    - `DELETE /blocks/[blockId]`
    - `PUT /cells`
  - `it("keeps paper workflow open once circulated")`: `PATCH /slots/[slotId]` with `{ printed: true }` → 200, and `POST /copy` → 200.
  - `it("unlocks and relocks")`: `PATCH { status: "DRAFT" }` → 200. Then `PATCH { name: "renamed" }` → 200. Then `auditLog.findMany({ where: { entityId: examId } })` contains actions `EXAM_CIRCULATE` and `EXAM_UNLOCK`.

- [ ] **Step 2: Run, expect FAIL** (edits return 200).
  Run: `npx vitest run src/lib/exams/lock.api.test.ts`

- [ ] **Step 3: Implement.**
  - Add `assertEditable` and call it first in each locked function. In `updateExam`, call it only when `Object.keys(input).some(k => k !== "status")`.
  - When `input.status` changes, record `EXAM_CIRCULATE` (to CIRCULATED) or `EXAM_UNLOCK` (to DRAFT) instead of `EXAM_UPDATE`.
  - Labels: `EXAM_CIRCULATE: "Circulated a date sheet"`, `EXAM_UNLOCK: "Unlocked a date sheet for editing"`.

- [ ] **Step 4: Run, expect PASS.** Then run `npx vitest run src/lib/exams`. The existing `api.test.ts` must still pass. If an existing test edits after circulating, update that test to unlock first, and say so in the commit message.

- [ ] **Step 5: Commit** `feat(exams): lock circulated date sheets on the server`

### Task 2: Read-only date sheet UI and "Unlock to edit"

**Files:**
- Modify: `src/app/(app)/exams/[id]/page.tsx` (lines ~83–92 `toggleStatus`, ~127–137 button, ~180–188 banner)
- Modify: `src/components/exams/DateSheetBuilder.tsx` (new prop `locked: boolean`)

**Interfaces:**
- Consumes: the Task 1 409 message (already surfaced by the builder's `toast.error`).
- Produces: `DateSheetBuilder({ exam, classes, onChange, locked })`.

- [ ] **Step 1: Implement the exam page changes.**
  - When circulated, the status button reads **Unlock to edit** (icon `LockOpen`) and uses the Global Constraints confirm copy. When Draft, it reads **Mark circulated**, keeping the existing copy and adding the sentence `The date sheet locks; unlock it to edit.`
  - **Edit details** is disabled when circulated, with the title `Unlock to edit`.
  - The amber "already circulated" note becomes a lock banner: `Circulated, locked.` plus an inline **Unlock to edit** button that calls the same `toggleStatus`.
  - Add an **Admit cards** link (`/exams/${id}/admit-cards`, `target="_blank"`, icon `IdCard`) beside **Print date sheet**. Render it only when the signed-in user `isSuperAdmin`. Fetch `/api/me` role the way `useExamsGate` does, or extend `ExamsGate` with `isSuperAdmin: boolean`; prefer extending the gate.

- [ ] **Step 2: Make `DateSheetBuilder` honour `locked`.**
  - Cell clicks don't open the picker.
  - The date menu, add-day, block title/time editing, add/remove class, add block and delete block are hidden or disabled.
  - Paper status dots and paper links still render.

- [ ] **Step 3: Verify in the browser** (`preview_start`):
  - Circulate an exam. Clicking a cell does nothing, the banner shows, and Edit details is disabled.
  - Unlock it: the confirm copy matches, and editing works again.
  - Re-circulate.
  - Run `npx tsc --noEmit` and `npm run lint` with no new errors.

- [ ] **Step 4: Commit** `feat(exams): read-only circulated date sheet with Unlock to edit`

### Task 3: Minimal `.xlsx` first-sheet reader

**Files:**
- Create: `src/lib/admitCards/xlsx.ts`
- Test: `src/lib/admitCards/xlsx.test.ts`

**Interfaces:**
- Produces: `export type Cell = string | number | null;` and `export function readFirstSheet(bytes: Uint8Array): Cell[][]`. It returns rows in order with columns placed by cell reference (so `C5` is index 2, and gaps are `null`). Throws `Error("Not an Excel .xlsx file")` when the zip or the workbook part is missing.

- [ ] **Step 1: Write failing tests.** Build fixtures in the test with `zipSync` from `fflate`: `[Content_Types].xml`, `xl/workbook.xml` (one sheet `Sheet1`, `r:id="rId1"`), `xl/_rels/workbook.xml.rels` (rId1 → `worksheets/sheet1.xml`), `xl/sharedStrings.xml`, `xl/worksheets/sheet1.xml`.
  - `it("reads shared strings, numbers and inline strings by cell ref")`: given `A1` s→`Roll`, `B1` s→`StudentN`, `A2` n `1001`, `C2` inlineStr `TEST NAME`, expect `[["Roll","StudentN"],[1001,null,"TEST NAME"]]`.
  - `it("decodes XML entities")`: shared string `A &amp; B` → `"A & B"`.
  - `it("follows the first sheet in workbook order, not sheet1.xml by name")`: the workbook's first sheet points at `worksheets/sheet3.xml` → its rows are returned.
  - `it("rejects a non-xlsx file")`: `readFirstSheet(new TextEncoder().encode("hello"))` throws `"Not an Excel .xlsx file"`.

- [ ] **Step 2: Run, expect FAIL.** Run: `npx vitest run src/lib/admitCards/xlsx.test.ts`

- [ ] **Step 3: Implement** with `unzipSync` + `strFromU8`.
  - Regex over `<c r="…" t="…">…<v>…</v>` and `<is><t>…</t></is>`.
  - Shared strings may hold rich-text runs `<r><t>…</t></r>`; join all `<t>` inside each `<si>`.
  - Column letters to index: `A`=0 … `Z`=25, `AA`=26.

- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** `feat(admit-cards): minimal xlsx first-sheet reader`

### Task 4: Student rows from the class workbook

**Files:**
- Create: `src/lib/admitCards/students.ts`
- Test: `src/lib/admitCards/students.test.ts`

**Interfaces:**
- Consumes: `Cell` from Task 3.
- Produces:
  ```ts
  export type Student = { row: number; roll: number; enrol: string; name: string; father: string; classValue: string; dob: string /* DD-MM-YYYY or "" */; photoKeys: string[] /* lowercase base names, no extension, in lookup order */ };
  export type RowIssue = { row: number; problem: "NO_ROLL" | "NO_NAME" | "NO_DOB" };
  export function parseStudents(rows: Cell[][]): { students: Student[]; classValues: string[]; rowIssues: RowIssue[] };
  ```
  `row` is the 1-based Excel row number. `classValues` holds the distinct trimmed `Class` values. `students` is sorted by `roll` ascending. A row with no roll goes to `rowIssues` only, not to `students`.

- [ ] **Step 1: Write failing tests** (synthetic rows):
  - `it("matches headers ignoring case and punctuation")`: headers `["Roll","Enrol","StudentN","FatherN","Class","DOB","DSC_NO","Picture-Path"]` and `[..."picture_path"]` both parse.
  - `it("converts DOB from an Excel serial and from text")`: serial `40377` → `"18-07-2010"`, and text `"18-07-2010"` → `"18-07-2010"`.
  - `it("orders photo keys: Picture_Path file name first, then padded DSC_NO")`: `Picture-Path` `E:\x\Photos\DSC06607.jpg` with DSC_NO `6607` → `["dsc06607"]` (deduplicated). DSC_NO `812` with no path → `["dsc00812"]`. Neither → `[]`.
  - `it("skips fully blank rows and reports partial ones")`: a blank row is absent from both outputs. A row with a name but no roll → `{ problem: "NO_ROLL" }`. A row with a roll but no DOB → a student plus `NO_DOB`.
  - `it("sorts numerically by roll")`: rolls `1010, 1002, 1001` → `1001, 1002, 1010`.
  - `it("reports every distinct class value")`: `10th`, `10th`, `10th B` → `["10th","10th B"]`.

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** Header key = `lowercase, strip non-alphanumerics`. Excel serial → date with epoch `1899-12-30` in UTC. Strings are trimmed. `enrol` is stringified.
- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** `feat(admit-cards): parse class workbook rows`

### Task 5: Exam rows, class match and cut-stack order

**Files:**
- Create: `src/lib/admitCards/layout.ts`
- Test: `src/lib/admitCards/layout.test.ts`

**Interfaces:**
- Consumes: `ExamView` from `src/lib/exams/types.ts`, `shortClassLabel` from `src/lib/exams/labels.ts`, `weekdayName` from `src/lib/exams/dates.ts`.
- Produces:
  ```ts
  export type SubjectRow = { date: string /* YYYY-MM-DD */; dateText: string /* DD-MM-YYYY */; day: string; subjects: string /* "GK / DRAWING" */ };
  export function subjectRows(exam: ExamView, className: string): SubjectRow[];
  export function timingFor(exam: ExamView, className: string): string | null; // the timeText of the block holding the class
  export function matchClass(workbookClass: string, examClasses: string[]): string | null;
  export function cutStackPages<T>(items: T[]): (T | null)[][]; // pages of 4: [TL, TR, BL, BR]
  ```

- [ ] **Step 1: Write failing tests:**
  - `subjectRows`: slots for `Class 10` on `2026-12-10` HINDI, and on `2026-12-12` GK then DRAWING (in exam.slots order), plus another class's slot. Expect 2 rows. The second row is `{ dateText: "12-12-2026", day: "Saturday", subjects: "GK / DRAWING" }`. Rows are sorted by date, and subjects are upper-cased.
  - `timingFor`: returns the block's `timeText`, or `null` for a class in no block.
  - `matchClass`: `("10th", ["Class 9","Class 10"])` → `"Class 10"`. `("KGI", ["LKG","UKG"])` → `"LKG"`. `("KGII", ["LKG","UKG"])` → `"UKG"`. `("NURSERY", ["Nursery"])` → `"Nursery"`. `("13th", ["Class 10"])` → `null`. Key = `shortClassLabel(x)` lower-cased with non-alphanumerics stripped, with `nursery` aliased to `nur`.
  - `cutStackPages`: 59 items (values 1..59) → 15 pages. Page 0 = `[1,16,31,46]`, page 1 = `[2,17,32,47]`, page 14 = `[15,30,45,null]`. 8 items → `[[1,3,5,7],[2,4,6,8]]`. 0 items → `[]`. 1 item → `[[1,null,null,null]]`.

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** `cutStackPages`: `P = ceil(n/4)`, position k on page p = `items[k*P + p] ?? null`.
- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** `feat(admit-cards): subject rows, class match and cut-stack order`

### Task 6: Pre-print checks and photo lookup

**Files:**
- Create: `src/lib/admitCards/checks.ts`
- Test: `src/lib/admitCards/checks.test.ts`

**Interfaces:**
- Consumes: `Student`, `RowIssue` (Task 4); `subjectRows` (Task 5); `ExamView`.
- Produces:
  ```ts
  export function photoIndex(fileNames: string[]): Map<string, string>; // lowercase base name (no ext) -> original name; only .jpg/.jpeg/.png
  export function photoFor(student: Student, index: Map<string, string>): string | null;
  export type Issue = { level: "block" | "warn"; code: "DRAFT" | "NO_PAPERS" | "MIXED_CLASSES" | "DUPLICATE_ROLL" | "NO_ROLL" | "NO_NAME" | "NO_DOB" | "NO_PHOTO" | "NO_SIGNATURE" | "NO_STUDENTS"; message: string; rows?: number[] };
  export function checkAdmitCards(input: { exam: ExamView; className: string | null; students: Student[]; classValues: string[]; rowIssues: RowIssue[]; photos: Map<string, string> | null; signatureMissing: boolean }): { issues: Issue[]; matchedPhotos: number; canPrint: boolean };
  ```
  `canPrint` is true only when there are no `block` issues.

  | Condition | Level | Code |
  |---|---|---|
  | `exam.status === "DRAFT"` | block | `DRAFT`, message `Mark the date sheet circulated first` |
  | `className` is null, or `subjectRows` is empty | block | `NO_PAPERS` |
  | `classValues.length > 1` | block | `MIXED_CLASSES`, message `This file mixes classes: …` |
  | Same roll on two or more rows | block | `DUPLICATE_ROLL`, with the rows listed |
  | `NO_ROLL` row | block | |
  | `NO_NAME` | block | |
  | Zero students | block | `NO_STUDENTS` |
  | `NO_DOB` | warn | |
  | No photo (only when `photos` is not null) | warn | `NO_PHOTO`, message lists the rolls |
  | `signatureMissing` | warn | `NO_SIGNATURE` |

- [ ] **Step 1: Write failing tests:**
  - A draft exam → `canPrint false`, with a `DRAFT` issue.
  - Duplicate roll on rows 5 and 9 → a `DUPLICATE_ROLL` issue with `rows: [5,9]`.
  - Two class values → `MIXED_CLASSES`.
  - A class with no slots → `NO_PAPERS`.
  - A picked folder with 0 matches for 3 students → a `NO_PHOTO` warn naming all 3 rolls, `matchedPhotos: 0`, `canPrint: true`.
  - `photoFor` matches `DSC06607.JPG` and `dsc06607.jpeg` for key `dsc06607`, and ignores `Thumbs.db`.
  - `signatureMissing` → a `NO_SIGNATURE` warn.
  - A clean input → `issues: []`, `canPrint: true`.

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run, expect PASS.**
- [ ] **Step 5: Commit** `feat(admit-cards): pre-print checks and photo lookup`

### Task 7: Admit Cards page (upload, checks, preview, print)

**Files:**
- Create: `src/app/exams/[id]/admit-cards/page.tsx` (page shell, file inputs, checks panel; follow `src/app/exams/[id]/print/page.tsx` for loading and gating)
- Create: `src/components/admitCards/AdmitCard.tsx` (one card)
- Create: `src/components/admitCards/AdmitSheets.tsx` (pages of 4 + print CSS)

**Interfaces:**
- Consumes: everything from Tasks 3–6; `GET /api/exams/[id]` → `ExamView`; `GET /api/settings/signature` → `{ fileName: string | null }` (render the signature with the same URL the date sheet print uses); `/api/me` role → `isSuperAdmin`.
- Produces: `AdmitCard({ student, rows, timing, examName, classLabel, photoUrl, signatureUrl })`, where `signatureUrl` is null for a blank line, and `AdmitSheets({ pages })`.

- [ ] **Step 1: Build the page.**
  - Non-Super-Admins see `EmptyState` "You don't have access".
  - A Draft exam shows a banner with `Mark the date sheet circulated first` and a link to `/exams/${id}`; both inputs are disabled.
  - Toolbar (hidden in print):
    - **Upload class sheet**: `<input type="file" accept=".xlsx">`, read via `file.arrayBuffer()` → `readFirstSheet` → `parseStudents`.
    - **Choose Photos folder**: `<input type="file" webkitdirectory multiple>`. Index `files[i].name` with `photoIndex`. Create object URLs only for the students' matched files, and revoke them on unmount or when a new file is picked.
    - **Class** `<select>` over the exam's block classes, preset by `matchClass(classValues[0], …)`.
  - Checks panel: a headline `N students · M of N photos matched`, blocking issues in rose, warnings in amber, each with its rows or rolls.
  - **Print / Save PDF** is disabled unless `canPrint`. On click, refetch the exam; if it is now Draft, show the block and don't print. Otherwise call `window.print()`.
  - Preview = `AdmitSheets` rendered on screen, scaled to fit.
  - On a parse error, toast the error message and keep the previous state.

- [ ] **Step 2: Build the card** to the spec's layout B.
  - Double-rule border, fixed size: one quarter of 297×210 mm, so each card is 148.5×105 mm including its padding.
  - Header: logo, `SCHOOL_PRINT_NAME` upper-cased, `examName` upper-cased, and `ADMIT CARD · School Code ${SCHOOL_CODE} · ${timing}`.
  - Details table: Class (`classValue` as written) | **Roll No.** (larger) | Enrol No. | Date of Birth, then Student and Father rows. The photo box (about 26×32 mm) is on the right; if there is no photo it is an empty bordered box.
  - Subject | Date | Day table. Rows flex to fill the remaining height. The font steps from 11px to 9.5px when there are more than 7 rows.
  - Footer: `CENTRE: ${SCHOOL_PRINT_NAME.toUpperCase()} ${SCHOOL_LOCATION.toUpperCase()}` and either the signature image or a blank line over `PRINCIPAL`. There is no student signature line.
  - Font: Times New Roman.

- [ ] **Step 3: Build the sheets.** `cutStackPages(students)` → one 297×210 mm sheet per page, as a 2×2 grid with faint dashed cut guides between quarters (a `null` slot renders empty). Add `<style>{"@page { size: A4 landscape; margin: 0 }"}</style>` plus `print-color-adjust: exact`. Each sheet uses `break-after: page`.

- [ ] **Step 4: Verify in the browser** (`preview_start`). Write a synthetic 9-student workbook to the scratchpad with Python `openpyxl`, using names `TEST STUDENT 1..9`, two blank DSC_NOs, and one duplicate roll. Then:
  - A Draft exam is blocked.
  - Circulate it, upload the file: the duplicate blocks printing.
  - Fix the duplicate and re-upload. Pick a folder of 3 synthetic jpgs: `3 of 9 photos matched`.
  - The preview shows 3 sheets; sheet 1 holds students #1, #4, #7 in TL/TR/BL with BR empty, and sheet 3 holds #3, #6, #9 (9 cards on 12 spots).
  - The print dialog preview (or `emulateMedia print` screenshot) shows exactly 3 landscape pages.
  - Run `npx tsc --noEmit`, `npm run lint` and `npx vitest run src/lib/admitCards`.

- [ ] **Step 5: Commit** `feat(admit-cards): admit card page with checks and cut-stack print`

### Task 8: Whole-feature verification

- [ ] **Step 1:** Run `npm test` (the full suite) and `npm run build`. Both must pass.
- [ ] **Step 2:** In the browser, run the full flow once with a real class: pick the real `Student_Data` workbook and Photos folder locally, but don't commit or screenshot real student data into the repo. Confirm the cut order by reading the roll numbers on pages 1 and 2.
- [ ] **Step 3:** Commit any fixes. Never commit `.superpowers/` (add it to `.gitignore` in this commit if it's missing).
