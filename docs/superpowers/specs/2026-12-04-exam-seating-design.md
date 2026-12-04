# Exam Seating Arrangement Builder — Design

Date: 2026-12-04
Status: approved 2026-12-04

## Intent and why

For every exam (e.g. *Half Yearly Dec 2026*) the school has to seat students across classrooms so that
neighbours write different papers, then print lists for the notice board, layouts for each room door,
and blank absentee sheets for invigilators. Today this is done by hand. The app already holds the
exam and its date sheet (`Exam` → `ExamBlock` → `ExamSlot`), so seating belongs beside it.

The builder must be **very visual**: rooms are drawn the way they really are (rows of tables, small
front tables, odd tables in corners), and the arrangement is shown and edited on that drawing.

## Goals

1. **Enrolment** per exam: for each class, a roll-number range (with exclusions and extra rolls);
   shows the student count per class and in total.
2. **Rooms** per exam, built visually: rows of tables plus free placement; each table has a real
   seat count, an *exam seats* count, and blocked seats. Running summary: seats built vs needed.
3. **Arrangements** (sitting groups): one per set of classes that write at the same time. Each
   starts from a date-sheet block's classes and can be edited. Each picks the rooms it uses.
4. **Generate** a seating with classes mixed so no two neighbours share a class, with the
   customization options below.
5. **Revisions**: re-generate an arrangement 1–2+ times during the exam to break up neighbours.
   Each is kept as Rev 1, Rev 2…; one is *current*. Show how many neighbour pairs repeat from the
   previous revision.
6. **Manual edits** on the room drawing: drag a seat onto another to swap, onto an empty seat to move.
7. **Prints**, per arrangement revision:
   1. Class-wise consolidated list: Class | Roll from | Roll to | Room.
   2. Room-wise consolidated list: Room | Class | Roll from | Roll to.
   3. Room-wise seating layout (the drawing with roll numbers).
   4. Room-wise blank absentee sheet.

## Non-goals

- No student names or personal data. Seating works on roll numbers only (same principle as admit cards).
- No attendance recording. The absentee sheet is blank, filled on paper.
- No date-ranged revisions ("valid from"). Revisions are numbered only; their purpose is to change
  neighbours.
- No invigilator duty allocation.
- No automatic sync when the date sheet changes later (an arrangement copies the block's classes
  once; a warning shows if they now differ — see Checks).

## Anti-goals (failure even if it "works")

- Two students of the same class sitting next to each other without the screen flagging it.
- A roll number seated twice, or a student in the enrolment not seated, without a blocking error.
- A printout that doesn't say which revision it is, so an old sheet gets followed.
- Two arrangements that sit at the same time using the same room.
- Room building so fiddly that drawing 15 rooms takes longer than doing seating by hand.

## Constraints

- Next.js 16 app — read `node_modules/next/dist/docs/` before writing code (AGENTS.md).
- Prisma + existing API style: `route(handler, { roles: ["ADMIN", "EXAM_CELL"] })` in
  `src/app/api/exams/[id]/…`, logic in `src/lib/…`, Zod schemas in `src/lib/schemas.ts`.
- Access: the exam roles (`useExamsGate` / `canManageExams`: Admin, Super Admin, Exam Cell).
  *(Designer's call, matches the date sheet.)*
- No new dependencies. Dragging uses pointer events; the room drawing is SVG or absolutely
  positioned HTML.
- Prints follow the date-sheet / admit-card print pages: full-screen route under
  `src/app/exams/[id]/…`, `@page` CSS, browser print dialog. School text from `src/lib/constants.ts`.
- Roll numbers can be 4 digits (`1001`) or 10 digits (`7720701001`); store as strings of digits,
  compare numerically (BigInt-safe or as digit strings of equal length).

## Approaches considered

**Room layout model** (the core choice):

| | Approach | Trade-off | Picked? |
|---|---|---|---|
| A | Rows of tables | Fast to build, reliable neighbours, neat prints; odd tables snap to rows | Partly |
| B | Free placement on a floor plan | Matches odd rooms; slower to build, neighbours by distance, 2–3× the work | Partly |
| C | Grid of seat squares | Quickest; no notion of a table, so exam-seats-per-table doesn't fit | No |

**Picked: A + B on one model.** Every table has a position. The *row builder* places tables in
rows ("4 rows × 3 tables × 3 seats", then edit any row/table). A *free mode* lets the user drag,
rotate and add tables anywhere. Neighbours and fill order are always derived from positions, so
everything downstream works the same in both modes.

**Seating rule** (asked of the user): A — classes mixed on each table (picked) over one class per
table alternating, or straight fill.

**Architecture** (designer's call): data saved per exam in the database; generator is a pure
TypeScript module run in the browser for instant preview; saves via API routes; prints as print pages.

## The how, as decided

### Where it lives
A **Seating** button on the exam page (`src/app/(app)/exams/[id]/page.tsx`) beside Admit Cards,
opening `/exams/[id]/seating` (app shell page, not a print page). Tabs or steps:
**Enrolment → Rooms → Arrangements**. Prints open in new tabs under `/exams/[id]/seating/print/…`.

### 1. Enrolment
One row per class (class list from the exam's date-sheet classes, plus "add class"):
`Class | Roll from | Roll to | Excluded rolls | Extra rolls | Count`. Count = range size − excluded
in range + extra. Total at the bottom. Validation: from ≤ to, same digit length, no roll in two classes.

### 2. Rooms (per exam)
- Room fields: name/number, board position (which wall), door position (optional), notes.
- **Row builder:** rows front to back; each row is a list of tables; each table has `seats`
  (real size, 1–6), `examSeats` (≤ seats, default = seats), `blocked` seat indexes. Quick fill:
  rows × tables × seats. Add/remove/reorder rows; click a table to edit; "small table" preset.
- **Free mode:** drag tables anywhere on the room canvas (snap to a light grid), rotate 0/90°,
  add a table anywhere. Switching back to rows doesn't destroy positions; the row builder only
  re-places tables when the user edits the rows.
- Copy a room ("Room 12 is like Room 11"), and copy all rooms from a previous exam
  *(designer's call: saves rebuilding 15 rooms every exam)*.
- **Summary bar** always visible: total exam seats built vs students enrolled (and per arrangement
  on that tab), shortfall/surplus in colour.

### 3. Arrangements (sitting groups)
- Create from a date-sheet block (copies its classes) or blank; edit the class list.
- Pick rooms used (order matters, drag to reorder). Two arrangements whose date-sheet blocks share a
  date and time (or that the user marks "same time") may not share a room — blocking error.
  *(Designer's call: arrangements from different blocks with different timing may reuse rooms.)*
- Summary: seats in chosen rooms vs students in chosen classes.

### 4. Generator options (per revision)
**Where classes go**
- Per class: *fill rooms in order* | *spread evenly across all rooms* | *only these rooms*.
- Per room: allowed classes, max seats used, skip this revision.
- Room fill order (drag).

**How tables are used**
- Table `examSeats` and blocked seats (from the room; can be overridden per arrangement).
- Fill direction: row-wise | column-wise | snake; start front or back.

**Mixing**
- Pairing: auto, or manual pairs/groups (6↔9, 7↔10).
- Leftover rule when one class runs out: one per table | leave a gap seat | allow same-class
  neighbours.

**Students**
- Pins: a roll fixed to a seat; respected by every generation and kept across revisions.
- Keep-apart pairs: rolls that must not be neighbours.

**Revision**
- Start class, reverse roll order, different pairing, room order.

**Rule:** within each room, each class's rolls are consecutive in fill order, so lists can say
*from–to*. Manual moves and pins that break a run appear as exceptions in the lists
(e.g. `Class 10 · 001–024 (except 007) · also 041`).

**Neighbours** (used by mixing, keep-apart, repeat count): seats adjacent on the same table, and the
nearest seat on tables directly left/right and directly in front/behind, from positions.
*(Builder's call: the exact distance thresholds.)*

### 5. Revisions
- Rev N stores: the options used + every seat assignment. Generating creates a new draft revision;
  "Make current" switches. Older revisions are read-only and printable.
- Shows "same neighbours as Rev N−1: x pairs (y%)". Target under ~10%.

### 6. Visual editor
- Each room drawn as it is; seats coloured by class with legend; roll shown on the seat.
- Drag seat → seat swaps; seat → empty seat moves. Click a seat: pin/unpin, see roll + class.
- Live checks panel: same-class neighbours (red outline on both seats), keep-apart violations,
  unseated students, duplicates, room over cap.
- Search box: type a roll, the seat highlights and the view jumps to its room.

### 7. Checks (blocking before print)
- Every enrolled roll seated exactly once (in each arrangement that includes its class).
- No room used by two arrangements at the same time.
- Seats needed > seats available in chosen rooms.
Warnings: same-class neighbours, keep-apart violations, the arrangement's classes no longer match
its date-sheet block.

### 8. Prints
All carry exam name, arrangement name, **Rev N**, and print date; school header from constants.
1. **Class-wise list:** Class | Roll from | Roll to | Room | Count, classes in order, exceptions listed.
2. **Room-wise list:** Room | Class | Roll from | Roll to | Count, plus room total.
3. **Room layout:** one room per page (A4, landscape if wide), board at top, tables as drawn, roll
   on each seat, class colour (toggle off for B/W printers → class shown as a short label).
4. **Absentee sheet:** one room per page; rolls grouped by class in a grid, each with a tick/cross
   box; "Present __ / Absent __ / Total __"; invigilator name and signature lines; date and paper blank.
Print options: class colours on/off, show door/board, invigilator lines on/off, custom title.

### Data (designer's call; builder may refine)
- `SeatingRoll` or JSON on exam: enrolment per class `{ className, from, to, excluded[], extra[] }`.
- `SeatingRoom { id, examId, name, position, boardSide, doorSide, layoutJson }` where layoutJson =
  `{ mode: "rows"|"free", rows: [...], tables: [{ id, x, y, rot, seats, examSeats, blocked[] }] }`.
- `SeatingArrangement { id, examId, name, blockId?, classesJson, roomIdsJson, sameTimeAsJson, currentRevisionId }`.
- `SeatingRevision { id, arrangementId, number, optionsJson, seatsJson, createdAt, createdById }`
  where seatsJson maps `roomId/tableId/seatIndex → roll`. Pins and keep-apart live on the arrangement
  so they carry across revisions.
All cascade-delete with the exam.

## Decisions from the user after the builder check

1. **Rooms belong to each exam**, not to a school-wide library. Furniture may be rearranged between
   exams, and an old exam's layouts and prints must stay as they were. "Copy all rooms from a previous
   exam" (then adjust) covers the rebuild effort.

## Decisions from the builder check (designer's calls)

- **Lanes:** within a room, each class gets a "lane" of seats (its colour in the mixing pattern).
  Its rolls are laid along that lane by a **roll order**, so *from–to* stays true while classes
  stay mixed. *(Order options decided with the user, below.)*
- **Roll order** is set for the arrangement and can be overridden for each class. It also changes
  per revision.
  - Walk: *row-wise* (across each row) | *row snake* (across, then back) | *column-wise* (down
    each column) | *column snake* (down, then up) | *table by table* (finish each table's lane
    seats before moving on).
  - Start corner: front-left | front-right | back-left | back-right.
  - Direction: ascending | descending rolls.
  - Across rooms, the run carries on in room order, or with *spread evenly* each room gets its
    own consecutive slice.
  - **Worked example from the user** (2-seat tables, one column of tables, column-wise from the
    front, two classes in a checkerboard):
    ```
    649         7720701001
    7720701002  650
    651         7720701003
    ```
    The classes swap sides every row. Each class's lane zig-zags between the two seats, and its
    rolls still run 649, 650, 651 … and …001, …002, …003 in walk order.
  - **Bigger tables:** 3- and 4-seat tables are normal (up to 6 is allowed). With two classes the
    pattern alternates across the table and flips every row: `A B A` / `B A B`, and
    `A B A B` / `B A B A`. With three classes on 3-seat tables it rotates: `A B C` / `B C A` /
    `C A B`. Same-class seats are never side by side or one behind the other.
  - The room drawing can show the path as faint arrows with numbered steps (a toggle on screen,
    and optionally in the layout print), so the person checking can see how the rolls run.
- **Pins** reserve their seat before generation; the class's run skips that seat. A pinned roll
  that is outside the run shows as an exception in the lists.
- **One class only** (in an arrangement or a room limited to one class): no blocking error. The
  leftover rule applies, and a warning says that mixing wasn't possible.
- **Exam seats:** when `examSeats < seats`, the first unblocked seats are used, spread apart (the
  1st and 3rd of a 3-seat bench for 2 exam seats). Clicking a seat in the room editor toggles
  used/blocked by hand.
- **Same time:** arrangements made from blocks share a time when the blocks have the same
  `timeText` and overlapping dates. Those values are read live, not copied. Blank arrangements
  use a symmetric "same time as" link. It's enforced when picking rooms (taken rooms are
  disabled, with the reason) and again in the pre-print check.
- **A class belongs to one arrangement.** Adding it to a second one is refused. Revisions
  cover reshuffles.
- **Revisions snapshot the room layouts they used**, so editing a room later never breaks an old
  revision or its prints. Manual edits are allowed on the draft and on the current revision.
  Superseded revisions are read-only. Regenerating uses the latest room layouts.
- **Pins or keep-apart pointing at a removed seat or roll** are dropped from that generation, with a
  warning that lists them.
- **Enrolment prefill:** copy the previous exam's enrolment as a starting point. There's no other
  source of rolls.

## Left to the builder

- Neighbour distance thresholds and the placement algorithm (greedy colouring with lanes per class is
  expected to be enough; ~1,000 students, ~20 rooms).
- Exact visual styling of the editor and prints (follow app conventions).
- How the generator reports that options can't all be met (must say which rule was relaxed).
