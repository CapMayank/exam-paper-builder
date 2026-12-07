# Manual Seating Sheets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Teachers type in a seating plan they already have (room, class, roll range) and print the class-wise list, room-wise list and absentee sheet.

**Architecture:** Rows are saved as JSON on a new `SeatingManualSheet` table. A pure function turns the rows into the `{ classes, rooms, seats }` that the existing sheet components take, so the sheets are reused unchanged.

**Tech Stack:** Next.js 16, React 19, Prisma 6 (SQLite, `prisma db push`), Zod, vitest, Tailwind.

**Spec:** docs/superpowers/specs/2026-12-07-manual-seating-sheets-design.md

## Global Constraints
- Limits: one row's range at most `MAX_RANGE` (2000) rolls; all rows together at most `MAX_TOTAL` (10000); at most 500 rows per sheet; sheet name 1–120 chars.
- Roles: `["ADMIN", "EXAM_CELL"]`, same as the rest of seating. Each change writes an audit entry.
- Store only roll numbers, never student names.
- Plain copy: "Manual sheets", "sheet", "Leave out". No "arrangement", "revision", "rev".
- `prisma db push` only. Never `migrate`, never data-loss flags. Never stage `prisma/*.db`.

## Review Focus
- A class split over several rooms prints as separate ranges per room, with leave-outs shown as "except".
- A roll typed in two rows (same or different class) is refused on the client and the server.
- Rolls with leading zeros (e.g. `0901`) keep their zeros on every sheet.
- Rooms print in first-appearance order; classes in first-appearance order.
- Saving an empty sheet (no rows) works; printing it shows an empty-state message, not a crash.

---

### Task 1: Rows → sheet data, and the checks

**Files:** Create `src/lib/seating/manual.ts`, `src/lib/seating/manual.test.ts`; Modify `src/lib/schemas.ts`.

**Produces:**
- `type ManualRow = { room: string; className: string; from: Roll; to: Roll; leaveOut: Roll[] }`
- `manualProblems(rows: ManualRow[]): { row: number; message: string }[]` (row = index; `-1` for whole-sheet problems)
- `manualToSeating(rows: ManualRow[]): { classes: ClassRange[]; rooms: Room[]; seats: Assignment }`
- `parseRolls(text: string): Roll[]` (split on commas/whitespace, drop empties)
- `seatingManualSheetSchema` (Zod: `{ name, rows }`)

Conversion: a class's rolls = the union of its rows' from..to ranges (leave-outs included, so they show as "except"); express it as `ClassRange { from: min, to: min, excluded: [], extra: allRolls }`. Rooms get ids `m0, m1…` in first-appearance order with an empty layout. Seats: each row's range minus leave-outs, keyed `s0, s1…` per room.

- [ ] Tests: split class → two room-wise rows with correct from/to/count; leave-out appears in `except` and not in absentee rolls; leading zeros kept; each check (empty field, non-digits, from>to, digit mismatch, range >2000, total >10000, leave-out outside range, roll in two rows) yields a problem on the right row.
- [ ] Run `npx vitest run src/lib/seating/manual.test.ts`, see fail, implement, see pass.

### Task 2: Storage and API

**Files:** Modify `prisma/schema.prisma` (model `SeatingManualSheet { id, examId, name, rowsJson, createdAt, updatedAt }`, relation to Exam with cascade delete, index on examId); Create `src/lib/seating/manualServer.ts`, `src/app/api/exams/[id]/seating/manual/route.ts` (GET list, POST create), `src/app/api/exams/[id]/seating/manual/[sheetId]/route.ts` (GET, PUT, DELETE), `src/lib/seating/manualServer.api.test.ts`.

**Produces:** `listManualSheets(examId)`, `getManualSheet(examId, id)`, `createManualSheet(examId, input, user)`, `updateManualSheet(examId, id, input, user)`, `deleteManualSheet(examId, id, user)`; type `ManualSheet = { id; name; rows: ManualRow[]; updatedAt: string }`. Create/update run `manualProblems` and throw 400 with the joined messages.

- [ ] `npx prisma db push` (no flags), `npx prisma generate`.
- [ ] API test: create → list → update → get → delete round trip; a sheet of another exam returns 404; a duplicate roll returns 400.

### Task 3: Manual sheets tab

**Files:** Create `src/components/seating/ManualSheetsTab.tsx`; Modify `src/app/(app)/exams/[id]/seating/page.tsx` (add tab `manual`, label "Manual sheets").

- List of sheets with New sheet; editor table (Room, Class, Roll from, Roll to, Leave out, row actions copy/delete), Add row, Save, Delete sheet (confirm), three Print links (open in new tab). Room/Class inputs use `<datalist>` suggestions from `view.rooms` / `view.classes`. Problems from `manualProblems` shown under their row; Save disabled while any exist.

### Task 4: Manual print page

**Files:** Create `src/app/exams/[id]/seating/print/manual/[sheetId]/page.tsx`.

- Loads the sheet, builds data with `manualToSeating`, shows kind picker (class, room, absentee only) and the existing title/invigilator controls, header `exam name · sheet name`. Reuses `ClassListSheet`, `RoomListSheet`, `AbsenteeSheets`, `PRINT_CSS`.

### Task 5: Verify and commit
- [ ] Browser: on test exam `cmx06zj7b002luosspalsi1no`, create a sheet, enter rows, save, print each kind.
- [ ] `npx vitest run`, `npx tsc --noEmit`, eslint on changed files; commit on `feat/exam-seating`.
