# Current exam switcher — design

Date: 2026-12-02 · Status: draft for approval

## Why

Blueprints and Papers list every exam type of the year together (the exam-type filter starts on "All"). A paper's
printed heading comes from its **blueprint's** exam type first (`resolvePaperExamType`, `src/lib/constants.ts:782`),
so building an Annual paper from a Half-Yearly blueprint prints "Half-Yearly Examination". The school wants every
screen to default to the exam being prepared, so the wrong blueprint or paper is not picked by mistake.

## Goals

- One **current exam** for the whole school, chosen by Admin / Exam Cell.
- Blueprints, Papers and the New-paper blueprint picker start on the current exam's type and year.
- A paper can no longer be built from another exam's blueprint; reuse happens by copying the blueprint into the
  current exam.

## Non-goals

- Linking blueprints or papers to a specific `Exam` row. The school runs **one exam per type per year**, so
  exam type + academic session identifies the exam.
- Changing Printables, Worksheets, Questions or Books (they carry no exam type).
- Changing how `resolvePaperExamType` decides the printed heading.

## Anti-goals

- Teachers' screens silently staying on the old exam after Exam Cell switches (the reason the setting is
  school-wide, not per device).
- Locking anyone out of looking at an older exam's work.
- A school with no exams, or no current exam, behaving any differently from today.

## Approaches considered

- **A. School setting (picked).** Store the current exam's id in the existing `SchoolSetting` key/value table
  (key `currentExamId`). No migration; exactly one value; mirrors the year switcher.
- **B. `isCurrent` flag on `Exam`.** Needs a migration and a guard against two current exams. Rejected for the
  migration on live data and the extra invariant.
- Per-device switcher like the year switcher — rejected: teachers would not follow when Exam Cell switches.

## Behaviour

### The current exam

- Stored as `SchoolSetting { key: "currentExamId", value: <Exam.id> }`.
- If the key is missing, or points at a deleted exam, there is **no current exam**: everything behaves as today.
- Only `ADMIN`, `SUPER_ADMIN` and `EXAM_CELL` can set or clear it.
- Set from two places:
  - **New exam form** (`ExamDetailsModal`): tick box "Make this the current exam for everyone", ticked by default.
  - **Exams list**: a "Make current" action on each exam; the current one shows a "Current" badge.

### The switcher

- Shown next to the year switcher in the app shell: `[ 2026–27 ▾ ] [ Annual ▾ ]`, on the same surfaces
  `AcademicSessionSelector` appears.
- Lists that year's exams (and others, grouped by year); marks the school's current one.
- Picking an exam is a **personal, temporary** override: kept in `sessionStorage`, so it lasts until the tab is
  closed, then the user is back on the school's current exam. It never changes the school setting.
- Picking an exam also sets the year (`setSession(exam.academicSession)`), so year and exam never disagree.
- Changing the year by hand to one the active exam does not belong to clears the personal override for that view
  (active exam becomes "none" unless the school's current exam is in that year).
- When the school's current exam changes, users without an override follow it on their next load.

### Blueprints page

- The exam-type filter starts on the active exam's type (instead of "All"); the year already follows the year
  switcher. The user can still choose "All" or another type.
- Remembered filters in `sessionStorage` (`exam-builder:blueprint-filters`) must not override the active exam on
  first arrival after the active exam changes.

### Papers page

- Same: the exam filter and session filter start on the active exam; still widenable by hand.

### New paper (blueprint picker)

- Lists only blueprints of the active exam's type and year — no "show others".
- When the chosen class/subject has none: *"No Annual blueprint for Class 6 Hindi yet."* with
  **Copy from <other exam>** (one button per other exam type that has a blueprint for that book this year, or the
  latest previous year) and **Create new**.
- **Copy** creates a new blueprint with the active exam's type and year (extend the rollover route with an optional
  target exam type), then selects it in the picker.
- With no active exam, the picker behaves as today.

### Mapping, edge cases and enforcement

- **Identity:** `Exam.examType` and `Blueprint.examType` use the same `EXAM_TYPES` values, so an exam's blueprints
  and papers are those whose type (via `resolvePaperExamType` for papers) and `academicSession` match it. Nothing
  enforces one exam per type per year; if two exist, both show the same blueprints and papers — acceptable.
- **Empty lists:** when the active exam has no blueprints/papers yet, the page shows its empty list (not a fallback
  to "All", which would bring the mixing back), with a hint: *"No Annual blueprints yet"* and the copy / create
  actions.
- **Enforcement is in the UI only.** The New-paper picker hides other exams' blueprints; the paper create/update
  API is unchanged. Teachers only build papers through the picker, and server checks would complicate legitimate
  work on older exams.
- **Existing papers** are untouched, including any already built from a mismatched blueprint. Opening or editing
  an older exam's paper works as today.
- **Copy source:** for the chosen book, one **Copy from <type>** button per other exam type, using that type's most
  recently updated blueprint for the book in the active year, or else in the latest earlier year. The buttons only
  appear when the active exam has no blueprint for that book, so a copy never duplicates one.
- **Switcher visibility:** wherever the year switcher shows, for every role (the app has no student or parent
  roles). The personal override survives reloads in the same tab.
- **Make current / clear:** both ask for confirmation (*"Everyone will now work on Annual 2026–27"*) and are written
  to the audit log. The Exams list has **Clear current exam** next to the current one.

## Decided by the user

- Switcher next to the year switcher (A).
- School-wide setting with personal temporary switching.
- One exam per type per year — type + year is the identity.
- Other exams' blueprints are hidden in New paper; reuse is by copying.
- Exam Cell chooses when an exam becomes current (tick box on create, "Make current" later).
- Storage in `SchoolSetting` (approach A).

## Claude's calls (correct if wrong)

- Picking an exam sets the year.
- Tick box on the New exam form is ticked by default.
- Only Blueprints, Papers and New paper change.
- Deleted current exam → falls back to no current exam.
- Personal override lives in `sessionStorage` (tab lifetime).
- Empty list instead of falling back to "All".
- Blocking other exams' blueprints is UI-only; existing papers untouched.
- Copy source = the most recently updated blueprint of each other type for that book.
- Make current / clear are confirmed and audited; a Clear action exists.

## Left to the builder

- API shape for reading/setting the current exam (e.g. `GET/PUT /api/settings/current-exam`).
- Client context: a provider beside `AcademicSessionProvider` exposing `{ schoolCurrentExam, activeExam,
  setActiveExam, makeCurrent }`.
- Exact switcher UI, following `AcademicSessionSelector`.
- Tests for: no current exam = unchanged behaviour; filters default to the active exam; picker hides other types;
  copy sets the target type and year; non-Exam-Cell users cannot set the school's current exam.
