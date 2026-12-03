# Current Exam Switcher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A school-wide "current exam" that Blueprints, Papers and the New-paper picker default to, so papers are not built from another exam's blueprint.

**Architecture:** The current exam id is one `SchoolSetting` row (`currentExamId`), read and set through `/api/current-exam`. A client `CurrentExamProvider` (inside `AcademicSessionProvider`) combines it with a per-tab override in `sessionStorage` to give the *active* exam; pages read `useCurrentExam().active`. The rules (which exam is active, which blueprints belong to it, what can be copied) are pure functions with unit tests.

**Tech Stack:** Next.js 16 app router (read `node_modules/next/dist/docs/` before touching routing — AGENTS.md), React client components, Prisma (SQLite), zod, vitest (node env, real dev DB in API tests).

**Spec:** `docs/superpowers/specs/2026-12-02-current-exam-switcher-design.md`

## Global Constraints

- No Prisma schema change / migration. Storage is `SchoolSetting { key: "currentExamId" }`.
- Only `ADMIN`, `SUPER_ADMIN`, `EXAM_CELL` may set or clear the current exam (`route(..., { roles: ["ADMIN", "EXAM_CELL"] })` already admits `SUPER_ADMIN`). Every signed-in user may read it.
- Missing key or key pointing at a deleted exam = no current exam = today's behaviour everywhere.
- Personal override: `sessionStorage` key `exam-builder:active-exam` (tab lifetime). Never writes the school setting.
- Picking an exam calls `setSession(exam.academicSession)`.
- Copy text, verbatim: tick box "Make this the current exam for everyone"; confirm "Everyone will now work on {name} {session}"; empty picker "No {Type label} blueprint for {className} {subject} yet."; buttons "Copy from {Type label}", "Create new", "Make current", "Clear current exam"; badge "Current".
- Exam type labels come from `EXAM_TYPE_LABEL` (`src/lib/constants.ts`). Sessions are compared with `normalizeSession`.
- Only Blueprints, Papers (list + New-paper modal), Exams list/modal and the app shell change. The paper create/update APIs are not changed (enforcement is UI-only).

## Review Focus

1. Current exam deleted while users have it active → switcher and pages fall back to "no exam" without errors (test in Task 1 and Task 2).
2. User changes the year by hand to one the active exam is not in → active becomes the school's current exam if it is in that year, else none (test in Task 2).
3. Returning to Blueprints with remembered filters from a *previous* active exam → type filter resets to the new active exam; remembered filters under the same exam are kept (Task 5 manual check, rule tested in Task 2 via `filterExamTypeOnArrival`).
4. Copy from an earlier year when the active year has no book for that class+subject → no copy button for that source, "Create new" still shown (test in Task 2).
5. Teacher calling `PUT /api/current-exam` → 403 (test in Task 1).

---

### Task 1: Current-exam setting — server + API

**Files:**
- Create: `src/lib/exams/currentExam.ts`
- Create: `src/app/api/current-exam/route.ts`
- Modify: `src/lib/schemas.ts` (add `currentExamSchema`; add optional `makeCurrent` to `examCreateSchema` ~line 376)
- Modify: `src/lib/exams/server.ts:115` (`createExam` honours `makeCurrent`)
- Test: `src/lib/exams/currentExam.api.test.ts` (same mocking style as `src/lib/exams/api.test.ts`)

**Interfaces:**
- Produces (in `src/lib/exams/currentExam.ts`):
  - `type ExamOption = { id: string; name: string; examType: ExamType; academicSession: string }`
  - `getCurrentExamState(): Promise<{ current: ExamOption | null; exams: ExamOption[] }>` — `exams` sorted by session desc, then `EXAM_TYPES` order.
  - `setCurrentExam(examId: string | null, user: SessionUser): Promise<{ current: ExamOption | null }>` — 404 `HttpError` for an unknown id; `null` deletes the row; writes `recordAudit(user, "EXAM_UPDATE", "SYSTEM", examId, { currentExam: examId ? name : "cleared" })`.
- Produces: `GET /api/current-exam` (any signed-in user) → `{ current, exams }`; `PUT /api/current-exam` body `{ examId: string | null }` (ADMIN, EXAM_CELL) → `{ current }`.
- Produces: `POST /api/exams` accepts `makeCurrent?: boolean` (default `false` at the API; the form defaults it to true).

- [ ] **Step 1: Write failing tests** in `currentExam.api.test.ts`:
  - `GET returns current null when no setting` → `json.current === null`.
  - `exam cell sets current, teacher reads it` → PUT as examCell `{ examId }` 200; GET as teacher → `current.id === examId`, `current.examType === "ANNUAL"`.
  - `teacher cannot set` → PUT as teacher → status 403.
  - `unknown id is 404` → PUT `{ examId: "nope" }` → 404.
  - `deleted current exam reads as none` → set, `prisma.exam.delete`, GET → `current === null`.
  - `clear` → PUT `{ examId: null }` → GET `current === null`.
  - `create with makeCurrent` → POST /api/exams `{ name, examType: "HALF_YEARLY", academicSession: "2026–27", makeCurrent: true }` → GET `current.id === created.id`; without `makeCurrent` the current exam is unchanged.
  - `afterAll` deletes the `currentExamId` row and created exams/users.
- [ ] **Step 2: Run** `npx vitest run src/lib/exams/currentExam.api.test.ts` → FAIL (module/route missing).
- [ ] **Step 3: Implement** the module, schema (`currentExamSchema = z.object({ examId: z.string().min(1).nullable() })`), route, and `createExam` calling `setCurrentExam(exam.id, user)` when `input.makeCurrent` (strip `makeCurrent` before `prisma.exam.create`).
- [ ] **Step 4: Run** the test file → PASS; also `npx vitest run src/lib/exams/api.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(exams): school-wide current exam setting and API`.

### Task 2: Pure rules

**Files:**
- Create: `src/lib/exams/currentExamRules.ts`
- Modify: `src/lib/types.ts:62` (add `updatedAt?: string` and `book.academicSession?: string` to `Blueprint` if the list API already returns them — check `/api/blueprints` response; add to `blueprintInclude` select if not)
- Test: `src/lib/exams/currentExamRules.test.ts`

**Interfaces:**
- Consumes: `ExamOption` from Task 1.
- Produces:
  - `resolveActiveExam(a: { schoolCurrent: ExamOption | null; overrideId: string | null; exams: ExamOption[]; session: string }): ExamOption | null` — override if it exists in `exams` and is in `session`; else `schoolCurrent` if in `session`; else `null`.
  - `blueprintsForExam<T extends { examType: string; academicSession?: string }>(bps: T[], exam: ExamOption | null): T[]` — `null` exam returns `bps` unchanged.
  - `copySources(a: { blueprints: Blueprint[]; exam: ExamOption; className: string; subject: string; booksInExamYear: { id: string; className: string; subject: string }[] }): { examType: ExamType; source: Blueprint; targetBookId: string }[]` — one entry per other exam type, most recent `updatedAt`; same-year sources preferred over earlier years; earlier-year sources target the exam-year book with the same className+subject and are dropped if there is none; empty if the exam already has a blueprint for that class+subject.
  - `filterExamTypeOnArrival(stored: { exam?: string; examId?: string } | null, active: ExamOption | null): string` — `active` and `stored.examId === active.id` → `stored.exam`; `active` otherwise → `active.examType`; no active → `stored?.exam ?? "ALL"`.
- [ ] **Step 1: Write failing tests**, one `describe` per function, covering: override wins; override in another session ignored; deleted override id falls back to school current; school current in another session → null; `blueprintsForExam(null)` identity; type+session filter with `"2026-27"` vs `"2026–27"` matching; copy prefers same year; copy picks newest of two same-type sources; earlier-year source without an exam-year book is dropped; no sources when the exam already has one; the three `filterExamTypeOnArrival` branches.
- [ ] **Step 2: Run** `npx vitest run src/lib/exams/currentExamRules.test.ts` → FAIL.
- [ ] **Step 3: Implement** the four functions.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(exams): rules for the active exam and blueprint copy sources`.

### Task 3: Client provider + switcher in the app shell

**Files:**
- Create: `src/lib/currentExam.tsx` (`"use client"`)
- Create: `src/components/CurrentExamSelector.tsx`
- Modify: `src/components/AppShell.tsx:219` (wrap children in `CurrentExamProvider` inside `AcademicSessionProvider`), `:299` and `:309` (render `<CurrentExamSelector />` beside each `AcademicSessionSelector`, same `compact`/`tone` props)

**Interfaces:**
- Consumes: `GET/PUT /api/current-exam` (Task 1), `resolveActiveExam` (Task 2), `useAcademicSession()`.
- Produces: `useCurrentExam(): { ready: boolean; schoolCurrent: ExamOption | null; active: ExamOption | null; exams: ExamOption[]; setActive(id: string | null): void; makeCurrent(id: string | null): Promise<void>; reload(): Promise<void> }`.
  - `setActive(id)` writes/clears `sessionStorage["exam-builder:active-exam"]` and calls `setSession(exam.academicSession)`.
  - `makeCurrent` PUTs, then `reload()`, and clears the personal override.
- [ ] **Step 1: Implement** provider and selector. Selector follows `AcademicSessionSelector`'s dropdown pattern: lists `exams` grouped by session, "Current" badge on `schoolCurrent`, check on `active`; renders nothing when `exams` is empty.
- [ ] **Step 2: Verify** `npx tsc --noEmit` → no errors; `npm run lint` → no new errors.
- [ ] **Step 3: Verify in preview** (`preview_start` name `dev`): as an Exam Cell user with two exams, switcher shows both; picking one changes the year switcher; reload keeps the pick; a new tab shows the school's current exam.
- [ ] **Step 4: Commit** `feat(exams): current exam switcher in the app shell`.

### Task 4: Exams page — make current, clear, tick box

**Files:**
- Modify: `src/components/exams/ExamDetailsModal.tsx` (`ExamDetails` gains `makeCurrent?: boolean`; new prop `showMakeCurrent?: boolean` renders the tick box, default checked, only on create)
- Modify: `src/app/(app)/exams/page.tsx` (pass `showMakeCurrent` on create and send `makeCurrent`; after create call `reload()`; "Current" badge on the row whose id is `schoolCurrent?.id`; "Make current" on other rows, "Clear current exam" on the current row, both through `useConfirm` with the Global Constraints copy, then `makeCurrent(id | null)`)

**Interfaces:**
- Consumes: `useCurrentExam()` (Task 3), `makeCurrent` on `POST /api/exams` (Task 1).
- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify** `npx tsc --noEmit`; preview: create an exam with the box ticked → badge moves and the switcher follows; unticked → badge stays; Make current / Clear ask first; Audit trail (`/exams/audit`) shows the entries.
- [ ] **Step 3: Commit** `feat(exams): make current and clear from the exams list`.

### Task 5: Blueprints and Papers default to the active exam

**Files:**
- Modify: `src/app/(app)/blueprints/page.tsx:123-157` — wait for `useCurrentExam().ready`; initial `examTypeFilter = filterExamTypeOnArrival(stored, active)`; store `examId: active?.id` in the `FILTER_KEY` blob; when `active?.id` changes on the page, set the filter to `active.examType`. When the filtered list is empty and an active exam exists, empty-state text "No {Type label} blueprints yet".
- Modify: `src/app/(app)/papers/page.tsx:43,60-62` — `examFilter` follows `active?.examType ?? "ALL"` whenever `active?.id` changes (session already follows the year switcher).

**Interfaces:**
- Consumes: `useCurrentExam()`, `filterExamTypeOnArrival`.
- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify** `npx tsc --noEmit`; preview with Annual current: Blueprints opens on Annual; choosing "All" still works and survives leaving and returning; switching the exam resets it; Papers opens on Annual papers; with no current exam both pages open on "All" as before.
- [ ] **Step 3: Commit** `feat(exams): blueprints and papers open on the active exam`.

### Task 6: New-paper picker — only the active exam, copy across

**Files:**
- Modify: `src/lib/schemas.ts:485` (`rolloverBlueprintsSchema` gains `targetExamType: z.enum(EXAM_TYPES).optional()`)
- Modify: `src/app/api/blueprints/rollover/route.ts` (created blueprint uses `targetExamType ?? src.examType`)
- Modify: `src/app/(app)/papers/page.tsx:96-135,214-230` and the modal markup — `modalFilteredBlueprints` = `blueprintsForExam(…, active)`; `openCreate` picks its default from that list; when it is empty for a chosen class+subject, show the empty text and one "Copy from {Type}" button per `copySources(...)` entry plus "Create new" (link to `/blueprints/setup?className=…&subject=…`). Copy POSTs `/api/blueprints/rollover` with `{ sourceBlueprintIds: [source.id], targetAcademicSession: active.academicSession, targetExamType: active.examType, targetBookIdMap: { [source.bookId]: targetBookId } }`, reloads blueprints and selects the new one. Books for `booksInExamYear` come from `GET /api/books?session={active.academicSession}`.
- Test: extend an existing rollover test if one exists (`grep -rl "rollover/route" src`), else add `src/lib/blueprint-rollover-exam-type.test.ts`.

**Interfaces:**
- Consumes: `blueprintsForExam`, `copySources` (Task 2), `useCurrentExam()` (Task 3).
- [ ] **Step 1: Write failing test** `rollover sets targetExamType` → rollover a HALF_YEARLY blueprint with `targetExamType: "ANNUAL"` → created row `examType === "ANNUAL"`; without it, the type is copied unchanged.
- [ ] **Step 2: Run** → FAIL. **Step 3:** implement schema + route. **Step 4:** run → PASS.
- [ ] **Step 5: Implement the picker changes.**
- [ ] **Step 6: Verify** `npx tsc --noEmit`; preview with Annual current: picker lists only Annual blueprints; a class/subject with only a Half-Yearly blueprint shows the empty text and "Copy from Half-Yearly"; copying creates an Annual blueprint, selects it, and the created paper's print heading reads "Annual Examination"; with no current exam the picker behaves as before.
- [ ] **Step 7: Commit** `feat(papers): new paper only offers the active exam's blueprints`.

### Task 7: Full check

- [ ] **Step 1:** `npm test` → all pass (the three pre-existing modified kindergarten snapshots are not part of this work; leave them alone).
- [ ] **Step 2:** `npx tsc --noEmit` and `npm run lint` → clean.
- [ ] **Step 3:** Preview as a Teacher: switcher visible, no Make current buttons (Exams page is gated anyway), Blueprints/Papers default to the current exam.
