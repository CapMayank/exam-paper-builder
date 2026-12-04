# Exam Seating Arrangement Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a per-exam Seating module that has five parts: class roll ranges, rooms drawn visually, sitting-group arrangements with numbered revisions, a class-mixing generator with drag editing, and four kinds of printout.

**Architecture:** The seating logic is pure TypeScript in `src/lib/seating/`, covering geometry, pattern, walk order, generation, checks and lists. It runs in the browser so changes preview instantly, and it's unit-tested with vitest. Persistence uses four Prisma models plus thin API routes in the existing `route()` style. The UI is one app page `/exams/[id]/seating`, with print pages under `/exams/[id]/seating/print/…`.

**Tech Stack:** Next.js 16 (read `node_modules/next/dist/docs/` first), React 19, Prisma 6 + SQLite (`npx prisma db push`), Zod, vitest, Tailwind, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-04-exam-seating-design.md`

## Global Constraints

- Store roll numbers only, never student names or personal data.
- No new dependencies. Dragging uses pointer events.
- Access is limited to the exam roles. API routes use `{ roles: ["ADMIN", "EXAM_CELL"] }` (Super Admin is implied). Pages use `useExamsGate()`.
- Rolls are strings of digits (`"1001"`, `"7720701001"`). Compare them by length and then lexically. Expand ranges with BigInt. Never use `Number` for a 10-digit roll.
- Every print shows the exam name, the arrangement name, **`Rev N`**, and the print date. The school header comes from `src/lib/constants.ts`.
- Within a room, each class's rolls must be consecutive along its lane in walk order. Pins and manual moves show up as exceptions.
- Every seat counts as a neighbour of the seats beside it, front and back, across tables. No two same-class neighbours are allowed unless the leftover rule permits it, and in that case it's flagged.
- Tables have 1–6 seats, with `examSeats ≤ seats`.
- Rooms belong to an exam. Each revision keeps a snapshot of the room layouts it used.
- A class belongs to at most one arrangement in an exam.
- Schema changes go through `npx prisma db push` and then `npx prisma generate`. Never run `migrate dev`.

## Review Focus

1. **Free-mode tables slightly out of line** (y off by a few px): they must still group into the same row and column, so mixing and walk order don't scramble. Pinned by the `gridOf tolerates jitter` test in Task 2.
2. **Unequal class sizes in a room** (48 vs 59): when one lane's class runs out, the next class in that lane's queue takes over, and it's never a same-class neighbour. Pinned by the `lane takeover` test in Task 5.
3. **Ranges that mix roll lengths, or overlap between classes**: enrolment rejects them, with the class names in the message. Pinned in Task 1.
4. **A room edited after a revision is printed**: the old revision still prints from its snapshot. Pinned by the `revision keeps snapshot` API test in Task 8.
5. **Seats needed exceed seats available**: generation still returns a result. It lists the unseated rolls, and printing is blocked. Pinned in Tasks 5 and 6.

---

## File Structure

```
prisma/schema.prisma                         + SeatingClass, SeatingRoom, SeatingArrangement, SeatingRevision; Exam relations
src/lib/seating/types.ts                     shared types (below)
src/lib/seating/rolls.ts                     roll compare, range expansion, enrolment validation
src/lib/seating/geometry.ts                  row builder → tables, seat points, grid (row/tableCol/col), exam seats, neighbours
src/lib/seating/pattern.ts                   lane index for each usable seat (checkerboard / rotation)
src/lib/seating/walk.ts                      walk order of seats (5 walks × 4 corners)
src/lib/seating/generate.ts                  distribution + lane filling + pins + leftover + keep-apart
src/lib/seating/checks.ts                    blocking errors and warnings, repeat-neighbour count
src/lib/seating/lists.ts                     class-wise and room-wise ranges with exceptions, absentee groups
src/lib/seating/server.ts                    Prisma CRUD, same-time rule, revisions
src/lib/schemas.ts                           + seating Zod schemas
src/app/api/exams/[id]/seating/…             routes (Task 9)
src/app/(app)/exams/[id]/page.tsx            + "Seating" button
src/app/(app)/exams/[id]/seating/page.tsx    tabs: Enrolment · Rooms · Arrangements
src/components/seating/*.tsx                 EnrolmentTable, RoomEditor, RoomCanvas, ArrangementPanel, OptionsForm, SeatEditor, ChecksPanel
src/app/exams/[id]/seating/print/[arrangementId]/page.tsx   print page, ?kind=class|room|layout|absentee&rev=N
```

## Shared types (`src/lib/seating/types.ts`, created in Task 1)

```ts
export type Roll = string;                       // digits only
export type ClassRange = { className: string; from: Roll; to: Roll; excluded: Roll[]; extra: Roll[] };
export type Table = { id: string; x: number; y: number; rot: 0 | 90; seats: number; examSeats: number; blocked: number[] };
export type RowSpec = { tables: { seats: number; examSeats?: number }[] };
export type RoomLayout = { mode: "rows" | "free"; rows: RowSpec[]; tables: Table[] };
export type Room = { id: string; name: string; boardSide: "top" | "bottom" | "left" | "right"; doorSide: string | null; layout: RoomLayout };
export type SeatRef = string;                    // `${tableId}:${seatIndex}`
export type Walk = "row" | "rowSnake" | "col" | "colSnake" | "table";
export type Corner = "frontLeft" | "frontRight" | "backLeft" | "backRight";
export type RollOrder = { walk: Walk; corner: Corner; descending: boolean };
export type ClassPlacement = { mode: "inOrder" | "spread" | "onlyRooms"; roomIds: string[] };
export type RoomRule = { allowedClasses: string[] | null; maxSeats: number | null; skip: boolean };
export type GenOptions = {
  lanes: 2 | 3 | 4;
  pairing: "auto" | string[][];                  // manual: one queue of classNames per lane
  order: RollOrder;
  classOrder: Record<string, Partial<RollOrder>>;
  placement: Record<string, ClassPlacement>;
  roomRules: Record<string, RoomRule>;
  roomOrder: string[];
  leftover: "onePerTable" | "gapSeat" | "allowSame";
  startClass: string | null;
};
export type Pin = { roll: Roll; roomId: string; seat: SeatRef };
export type KeepApart = [Roll, Roll];
export type Assignment = Record<string, Record<SeatRef, Roll>>;   // roomId → seat → roll
export type GenResult = { seats: Assignment; unseated: Roll[]; relaxed: string[] };
export type Problem = { level: "error" | "warning"; code: string; message: string; rooms?: string[]; seats?: SeatRef[]; rolls?: Roll[] };
```

---

### Task 1: Rolls and enrolment

**Files:**
- Create: `src/lib/seating/types.ts` (types above), `src/lib/seating/rolls.ts`
- Test: `src/lib/seating/rolls.test.ts`

**Interfaces:**
- Produces: `compareRoll(a: Roll, b: Roll): number`, `expandClass(c: ClassRange): Roll[]` (sorted, deduped), `validateEnrolment(cs: ClassRange[]): Problem[]`, `rollClassMap(cs: ClassRange[]): Map<Roll, string>`

- [ ] **Step 1: Write failing tests**

```ts
it("compares 10-digit rolls without Number", () => {
  expect(compareRoll("7720701002", "7720701010")).toBeLessThan(0);
  expect(compareRoll("999", "1001")).toBeLessThan(0);
});
it("expands a range minus excluded plus extra", () => {
  expect(expandClass({ className: "10", from: "7720701001", to: "7720701004", excluded: ["7720701002"], extra: ["7720701099"] }))
    .toEqual(["7720701001", "7720701003", "7720701004", "7720701099"]);
});
it("rejects mixed lengths and overlaps, naming classes", () => {
  const p = validateEnrolment([
    { className: "Class 6", from: "1001", to: "1050", excluded: [], extra: [] },
    { className: "Class 7", from: "1040", to: "1090", excluded: [], extra: [] },
    { className: "Class 8", from: "1001", to: "77207", excluded: [], extra: [] },
  ]);
  expect(p.map((x) => x.code)).toEqual(expect.arrayContaining(["OVERLAP", "LENGTH_MISMATCH"]));
  expect(p.find((x) => x.code === "OVERLAP")!.message).toMatch(/Class 6.*Class 7/);
});
it("rejects from > to and non-digits", () => { /* codes FROM_AFTER_TO, NOT_DIGITS */ });
```

- [ ] **Step 2: Run `npx vitest run src/lib/seating/rolls.test.ts`.** Expected: FAIL (module not found).
- [ ] **Step 3: Implement `rolls.ts`.** Use BigInt for the range loop. Cap a single range at 2,000 rolls (error code `RANGE_TOO_BIG`).
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(seating): roll ranges and enrolment checks`.

### Task 2: Room geometry

**Files:**
- Create: `src/lib/seating/geometry.ts`
- Test: `src/lib/seating/geometry.test.ts`

**Interfaces:**
- Consumes: types from Task 1.
- Produces:
  - `SEAT_W = 40`, `SEAT_H = 40`, `TABLE_GAP_X = 30`, `ROW_GAP = 40` (px on the room canvas)
  - `buildRows(rows: RowSpec[], prev?: Table[]): Table[]` places tables left to right and front to back, and reuses `prev` ids/blocked by index
  - `usableSeats(t: Table): number[]`
  - `seatPoint(t: Table, i: number): { x: number; y: number }`
  - `gridOf(tables: Table[]): Map<SeatRef, { row: number; tableCol: number; col: number; tableId: string; seat: number }>` for usable seats only
  - `neighbours(tables: Table[]): Map<SeatRef, SeatRef[]>`

- [ ] **Step 1: Write failing tests**

```ts
it("usableSeats spreads exam seats and skips blocked", () => {
  expect(usableSeats({ id: "t", x: 0, y: 0, rot: 0, seats: 3, examSeats: 2, blocked: [] })).toEqual([0, 2]);
  expect(usableSeats({ id: "t", x: 0, y: 0, rot: 0, seats: 4, examSeats: 4, blocked: [1] })).toEqual([0, 2, 3]);
});
it("gridOf: 2 rows × 2 tables × 3 seats → rows 0..1, cols 0..5, tableCol 0..1", () => { /* buildRows then gridOf */ });
it("gridOf tolerates jitter: tables 7px off line still share row and tableCol", () => { /* move one table y+7, x+5 */ });
it("neighbours: same-table side seats, nearest seat on the next table, same col in the row behind", () => {
  // 1 row × 2 tables × 2 seats + a row behind: seat t1:1 neighbours t1:0, t2:0, and the seat behind it
});
it("a rotated (90°) table's seats run down the y axis", () => {});
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.** Rows are found by clustering seat-centre `y` values within `SEAT_H / 2`. `col` is the rank of a seat's x within its row. `tableCol` is found by clustering table-centre x values across the whole room within `SEAT_W`. Two seats are neighbours when they're in the same row with adjacent `col`, or in adjacent rows with centres within `SEAT_W * 0.75` horizontally.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(seating): room geometry, grid and neighbours`.

### Task 3: Mixing pattern

**Files:**
- Create: `src/lib/seating/pattern.ts`
- Test: `src/lib/seating/pattern.test.ts`

**Interfaces:**
- Consumes: `gridOf`, `neighbours` (Task 2).
- Produces: `laneOf(tables: Table[], lanes: 2 | 3 | 4): Map<SeatRef, number>`, where lane = `(row + col) % lanes`

- [ ] **Step 1: Write failing tests**

```ts
const lanesAsRows = (tables, k) => /* render rows of lane letters A,B,C… by grid */;
it("2 lanes, 3-seat tables: A B A / B A B", () => expect(lanesAsRows(buildRows([{tables:[{seats:3}]},{tables:[{seats:3}]}]), 2)).toEqual(["ABA", "BAB"]));
it("2 lanes, 4-seat tables: ABAB / BABA", () => {});
it("3 lanes, 3-seat tables: ABC / BCA / CAB", () => {});
it("no two neighbours share a lane for 2-seat, 3-seat and mixed rows", () => {
  for (const t of [/* several layouts incl. a short front row */]) for (const [s, ns] of neighbours(t)) for (const n of ns) expect(laneOf(t, 2).get(s)).not.toBe(laneOf(t, 2).get(n));
});
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `laneOf`. If a free-placed layout still produces a same-lane neighbour, leave it. Task 6's check reports it.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(seating): class lanes pattern`.

### Task 4: Walk order

**Files:**
- Create: `src/lib/seating/walk.ts`
- Test: `src/lib/seating/walk.test.ts`

**Interfaces:**
- Consumes: `gridOf` (Task 2).
- Produces: `walkSeats(tables: Table[], seats: SeatRef[], order: Pick<RollOrder, "walk" | "corner">): SeatRef[]`

The sort keys apply after flipping row for `back*` corners and flipping tableCol/col for `*Right` corners:
- `row`: (row, col)
- `rowSnake`: (row, odd rows → −col)
- `col`: (tableCol, row, col)
- `colSnake`: (tableCol, odd tableCols → −row, col)
- `table`: (row, tableCol, col)

- [ ] **Step 1: Write the failing test. The user's example is the key test.**

```ts
it("column walk zig-zags a lane down one column of 2-seat tables (user's example)", () => {
  const t = buildRows([{ tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }]);
  const lane = laneOf(t, 2);
  const laneA = [...lane].filter(([, l]) => l === 0).map(([s]) => s);
  const g = gridOf(t);
  expect(walkSeats(t, laneA, { walk: "col", corner: "frontLeft" }).map((s) => [g.get(s)!.row, g.get(s)!.col]))
    .toEqual([[0, 0], [1, 1], [2, 0]]);
});
it("rowSnake reverses odd rows; frontRight starts at the right", () => {});
it("colSnake goes down column 0 then up column 1", () => {});
it("backLeft starts from the last row", () => {});
it("table walk finishes a table's seats before the next table", () => {});
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `walkSeats`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(seating): roll walk orders`.

### Task 5: Generator

**Files:**
- Create: `src/lib/seating/generate.ts`
- Test: `src/lib/seating/generate.test.ts`

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces:
  - `defaultOptions(classes: string[], roomIds: string[]): GenOptions`
  - `generate(input: { classes: ClassRange[]; rooms: Room[]; options: GenOptions; pins: Pin[]; keepApart: KeepApart[] }): GenResult`

**Algorithm.** Tests pin the behaviour; this is the intended shape:
1. **Queues.** With `pairing === "auto"`, sort the classes (putting `startClass` first) and deal them into `lanes` queues so each queue's student total is as even as possible (largest first, into the smallest queue). A manual pairing gives the queues directly.
2. **Rolls.** Each class's rolls are `expandClass`, minus pinned rolls, reversed if that class's `descending` is set.
3. **Rooms.** Go through `roomOrder`, skipping rooms whose rule has `skip`. In each room, take the usable seats minus pinned seats, capped by `maxSeats` (drop seats from the end of the `row` walk). Group them by `laneOf`.
4. **Quotas.** `inOrder` classes take as many seats as they can. `spread` classes get `ceil(rollsLeft × roomLaneSeats / remainingLaneSeatsInAllowedRooms)` seats per room. `onlyRooms` and `allowedClasses` keep a class out of the other rooms, so the next class in that queue fills its place.
5. **Filling.** Fill each lane's seats in `walkSeats` order (using that class's own walk and corner) from the head of the lane's queue. When a class runs out, the next class in the same queue continues from the next seat. The lane of a class that sits in several rooms carries on in room order, so each room gets a consecutive slice.
6. **Leftovers.** If one lane's queue is empty while others still have students: `onePerTable` and `gapSeat` leave those seats empty (`gapSeat` also leaves a blank seat next to each extra student). `allowSame` lets another lane's class use them, adding `"same-class neighbours allowed"` to `relaxed`.
7. **Keep-apart.** For each pair that ends up as neighbours, swap one of the two rolls with the nearest same-class seat in the same room that resolves it. If none does, add `"keep-apart … not resolved"` to `relaxed`.
8. **Unseated.** Rolls with no seat go into `unseated`.

- [ ] **Step 1: Write the failing tests**

```ts
it("two classes in one room alternate and each runs consecutively", () => { /* 6: 1001–1006, 10: 7720701001–006, 2 rows × 3 tables × 2 seats → every neighbour differs; lane A rolls ascend in walk order */ });
it("user's example reproduces exactly", () => {
  // 3 rows × 1 table × 2 seats, classes X 649–651 and 10 7720701001–003, walk col frontLeft
  // expect rows: ["649","7720701001"], ["7720701002","650"], ["651","7720701003"]
});
it("lane takeover: when class 6 runs out, class 7 continues in its lane, never same-class neighbours", () => {});
it("inOrder fills Room 1 before Room 2; spread puts ~equal share of class 10 in each room", () => {});
it("onlyRooms keeps class 12 in R1 only; allowedClasses keeps class 6 out of R2", () => {});
it("pins: pinned roll sits on its seat, run skips that seat, pinned roll not seated twice", () => {});
it("maxSeats and skip are respected", () => {});
it("descending and startClass change the result", () => {});
it("onePerTable leaves seats empty when only one class remains; allowSame fills them and reports relaxed", () => {});
it("keep-apart pair is not seated as neighbours", () => {});
it("more students than seats → unseated lists the overflow, nothing thrown", () => {});
it("is deterministic for the same input", () => {});
```

- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement** `generate` and `defaultOptions`. The defaults are `lanes: 2`, `order: { walk: "col", corner: "frontLeft", descending: false }`, `leftover: "onePerTable"`, `inOrder` for every class, and `roomOrder` = the given roomIds.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(seating): generator`.

### Task 6: Checks and repeat neighbours

**Files:**
- Create: `src/lib/seating/checks.ts`
- Test: `src/lib/seating/checks.test.ts`

**Interfaces:**
- Produces:
  - `checkArrangement(input: { classes: ClassRange[]; rooms: Room[]; seats: Assignment; keepApart: KeepApart[]; pins: Pin[] }): Problem[]`
  - `repeatNeighbours(rooms: Room[], prev: Assignment, next: Assignment): { pairs: number; total: number; percent: number }`

**Problem codes:**
- Errors: `UNSEATED`, `DUPLICATE`, `NOT_ENROLLED`, `SEAT_MISSING` (an assigned seat no longer exists or is blocked)
- Warnings: `SAME_CLASS_NEIGHBOURS`, `KEEP_APART`, `PIN_DROPPED`

- [ ] **Step 1: Write failing tests**, one per code, plus `repeatNeighbours` (an identical assignment gives 100%; a shifted one gives a lower value).
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.** Neighbour pairs are unordered roll pairs taken from `neighbours`.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(seating): arrangement checks`.

### Task 7: Lists

**Files:**
- Create: `src/lib/seating/lists.ts`
- Test: `src/lib/seating/lists.test.ts`

**Interfaces:**
- Produces:
  - `type RangeRow = { className: string; roomId: string; roomName: string; from: Roll; to: Roll; count: number; except: Roll[]; also: Roll[] }`
  - `classWise(classes: ClassRange[], rooms: Room[], seats: Assignment): RangeRow[]`, ordered by class order, then room order
  - `roomWise(...)`: the same rows ordered by room, then class
  - `absenteeGroups(classes, rooms, seats): { roomId: string; roomName: string; groups: { className: string; rolls: Roll[] }[]; total: number }[]`
  - `formatRange(r: RangeRow): string`, for example `"7720701001–7720701024 (except 7720701007) · also 7720701041"`

- [ ] **Step 1: Write failing tests**. Cover a clean range, a pinned roll from another run (`also`), a roll moved out (`except`), rolls sorted within each absentee group, and `count` equal to the number of seats actually held.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.** `from` and `to` are the min and max of the main run, meaning the longest consecutive stretch of the class's enrolled rolls in that room. `except` holds enrolled rolls inside [from, to] that are seated elsewhere. `also` holds rolls outside the run.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** with `feat(seating): class-wise, room-wise and absentee lists`.

### Task 8: Data models and server logic

**Files:**
- Modify: `prisma/schema.prisma`. Add the models below, and add `seatingClasses SeatingClass[] seatingRooms SeatingRoom[] seatingArrangements SeatingArrangement[]` to `Exam`.
- Create: `src/lib/seating/server.ts`
- Test: `src/lib/seating/server.api.test.ts`, following the pattern in `src/lib/exams/lock.api.test.ts` (it mocks `@/lib/session` and calls route handlers)

```prisma
model SeatingClass { id String @id @default(cuid()) examId String position Int className String rollFrom String rollTo String excludedJson String @default("[]") extraJson String @default("[]")
  exam Exam @relation(fields: [examId], references: [id], onDelete: Cascade) @@unique([examId, className]) }
model SeatingRoom { id String @id @default(cuid()) examId String position Int name String boardSide String @default("top") doorSide String? layoutJson String @default("{\"mode\":\"rows\",\"rows\":[],\"tables\":[]}")
  exam Exam @relation(fields: [examId], references: [id], onDelete: Cascade) }
model SeatingArrangement { id String @id @default(cuid()) examId String name String blockId String? classesJson String @default("[]") roomIdsJson String @default("[]") sameTimeAsJson String @default("[]") pinsJson String @default("[]") keepApartJson String @default("[]") currentRevisionId String?
  exam Exam @relation(fields: [examId], references: [id], onDelete: Cascade) revisions SeatingRevision[] }
model SeatingRevision { id String @id @default(cuid()) arrangementId String number Int optionsJson String roomsSnapshotJson String seatsJson String createdAt DateTime @default(now()) createdById String
  arrangement SeatingArrangement @relation(fields: [arrangementId], references: [id], onDelete: Cascade) @@unique([arrangementId, number]) }
```

**Interfaces:**
- Produces, in `server.ts` (each takes `user: SessionUser` where it writes, and throws `HttpError` 400/404/409):
  - `loadSeating(examId): Promise<SeatingView>`, where `SeatingView = { classes: ClassRange[]; rooms: Room[]; arrangements: ArrangementView[]; blocks: { id; title; timeText; dates: string[]; classes: string[] }[] }` and `ArrangementView = { id; name; blockId; classes: string[]; roomIds: string[]; sameTimeAs: string[]; pins: Pin[]; keepApart: KeepApart[]; currentRevisionId; revisions: { id; number; createdAt; options: GenOptions; rooms: Room[]; seats: Assignment }[] }`
  - `saveEnrolment(examId, classes: ClassRange[], user)`: replaces all rows and rejects when `validateEnrolment` returns errors
  - `prefillEnrolmentFromExam(examId, fromExamId, user)`
  - `createRoom`, `updateRoom(examId, roomId, patch)`, `deleteRoom` (refused with 409 while a draft or current revision uses it), `copyRoom`, `copyRoomsFromExam(examId, fromExamId, user)`
  - `createArrangement(examId, { name, blockId?, classes }, user)`: refuses a class that's already in another arrangement (409, the message names both)
  - `updateArrangement(examId, id, patch)`: covers classes, roomIds, sameTimeAs (kept symmetric on both sides), pins and keepApart. It refuses roomIds that a same-time arrangement already uses (409, naming the room and the arrangement).
  - `sameTime(a, b, blocks): boolean`: true when both have blocks with the same `timeText` and overlapping dates (read live), or when they're linked in `sameTimeAs`
  - `saveRevision(examId, arrangementId, { options, seats }, user)`: creates Rev N+1 with `roomsSnapshotJson` = the current layouts of the rooms it uses
  - `updateRevisionSeats(…, revisionId, seats)`: only allowed on the newest revision or the current one, otherwise 409 `"Older revisions are read-only"`
  - `makeCurrent(…, revisionId)`

- [ ] **Step 1: Write failing API tests.** Cover: enrolment round trip; overlap refused; a class refused in two arrangements; a same-time room conflict refused (two arrangements from blocks with the same timeText and overlapping dates); a room reused by different-time arrangements allowed; **revision keeps snapshot** (edit the room after saving Rev 1, and Rev 1's `rooms` is unchanged); editing an old revision refused; `makeCurrent`; deleting a room in use refused; copying rooms from another exam; cascade delete with the exam.
- [ ] **Step 2: Add the models, then run `npx prisma db push` and `npx prisma generate`.** Expected: "Your database is now in sync".
- [ ] **Step 3: Run the tests.** Expected: FAIL (route modules missing).
- [ ] **Step 4: Implement `server.ts`.** Writes must call the existing audit helper the same way `src/lib/exams/server.ts` does.
- [ ] **Step 5: Run the tests after Task 9 adds the routes.** Commit both tasks together with `feat(seating): data models, server and API`.

### Task 9: API routes and schemas

**Files:**
- Modify: `src/lib/schemas.ts`. Add `seatingEnrolmentSchema`, `seatingRoomSchema`, `seatingRoomPatchSchema`, `seatingArrangementCreateSchema`, `seatingArrangementPatchSchema`, `seatingRevisionSchema`, `seatingRevisionSeatsSchema`. Validate the layout too (seats 1–6, examSeats ≤ seats, rolls `/^\d{1,12}$/`).
- Create, each a one-line `route(…, { roles: ["ADMIN", "EXAM_CELL"] })` calling Task 8 functions (GET uses the default roles of `useExamsGate`'s `canManageExams`):
  - `src/app/api/exams/[id]/seating/route.ts`: GET `loadSeating`
  - `…/seating/enrolment/route.ts`: PUT, and POST `{ fromExamId }` for prefill
  - `…/seating/rooms/route.ts`: POST (create, or `{ copyFromExamId }`)
  - `…/seating/rooms/[roomId]/route.ts`: PATCH, DELETE, POST (copy)
  - `…/seating/arrangements/route.ts`: POST
  - `…/seating/arrangements/[arrId]/route.ts`: PATCH, DELETE
  - `…/seating/arrangements/[arrId]/revisions/route.ts`: POST
  - `…/seating/arrangements/[arrId]/revisions/[revId]/route.ts`: PATCH (seats), POST `{ makeCurrent: true }`
- Test: the Task 8 API tests, plus `rejects a Teacher with 403` and `rejects examSeats > seats with 400`.

- [ ] **Step 1: Add the two extra tests.**
- [ ] **Step 2: Implement the schemas and routes.**
- [ ] **Step 3: Run `npx vitest run src/lib/seating`.** Expected: all PASS.
- [ ] **Step 4: Run `npx tsc --noEmit` and `npm run lint`.** Expected: clean.
- [ ] **Step 5: Commit.**

### Task 10: Seating page and enrolment tab

**Files:**
- Modify: `src/app/(app)/exams/[id]/page.tsx`. Add a **Seating** link button beside Admit Cards (around line 146), for the exam roles, with a lucide `Armchair` icon.
- Create: `src/app/(app)/exams/[id]/seating/page.tsx` (gate, loads `SeatingView`, tabs **Enrolment · Rooms · Arrangements**, keeps the active tab in `?tab=`), and `src/components/seating/EnrolmentTable.tsx`.

**Interfaces:**
- Consumes: `api()` from `@/lib/client`, plus Task 1 `expandClass` and `validateEnrolment`.

- [ ] **Step 1: Build the enrolment table.** Show one row per class: Class | Roll from | Roll to | Excluded (comma list) | Extra | Count. Count updates live, and the total sits in the footer. Invalid rows get a red outline with the problem message. Include **Add class**, which lists the exam's date-sheet classes first. Include **Copy from exam…**, a select of other exams. **Save** is disabled while there are errors.
- [ ] **Step 2: Verify in the browser** (preview_start). Enter 6: 1001–1048 and 10: 7720701001–7720701059 and check the counts are 48 and 59 with a total of 107. Save, reload, and confirm the values persist.
- [ ] **Step 3: Commit.**

### Task 11: Room editor (rows + free placement)

**Files:**
- Create: `src/components/seating/RoomCanvas.tsx` (SVG drawing of a room. It takes `tables`, an optional `seatFill(seat) → { label, color }`, an optional `onTablePointer`, and `showPath`), `src/components/seating/RoomEditor.tsx`, and the Rooms tab in the seating page.

**Interfaces:**
- Consumes: `buildRows`, `usableSeats`, `seatPoint` (Task 2).
- Produces: `RoomCanvas` props `{ tables: Table[]; boardSide; doorSide; seatFill?: (s: SeatRef) => { label: string; color: string; outline?: "red" | "pin" } | null; mode: "view" | "rows" | "free" | "seats"; onChange?: (tables: Table[]) => void; onSeatPointer?: (s: SeatRef, e: PointerEvent) => void; path?: SeatRef[] }`. This is reused by Tasks 13 and 14.

- [ ] **Step 1: Build the room list.** It sits on the left with name, exam seats and a ⋯ menu (rename, copy, delete). It also has **Add room** and **Copy rooms from exam…**. The summary bar shows total exam seats against enrolled students, with the shortfall in red and the surplus in green.
- [ ] **Step 2: Build the rows mode.** A quick-fill form takes rows × tables × seats (+ exam seats). Each row is a strip with a −/+ for tables and a drag handle to reorder. Clicking a table opens a popover for seats, exam seats and delete. Include a **Small table** button that adds a 1–2 seat table to the front row. Changes call `buildRows(rows, prevTables)`.
- [ ] **Step 3: Build the free mode.** Tables can be dragged with pointer events and snap to a 10px grid. There's a rotate button, and **Add table** drops a table at the cursor. Switching modes keeps positions. Rows mode only rebuilds the layout when the rows are edited, and it confirms first if the room has free-moved tables.
- [ ] **Step 4: Build the seats mode.** Clicking a seat toggles it between used and blocked. The board side and door side are set with a select.
- [ ] **Step 5: Save.** Edits autosave with a 600ms debounce via PATCH, and a "Saved" indicator shows.
- [ ] **Step 6: Verify in the browser.** Build a 4 × 3 × 3 room with exam seats set to 2 and check it reads 24 seats. Drag one table, reload, and confirm it stays where it was moved. Copy the room. Take a screenshot.
- [ ] **Step 7: Commit.**

### Task 12: Arrangements, options and generate

**Files:**
- Create: `src/components/seating/ArrangementPanel.tsx`, `src/components/seating/OptionsForm.tsx`, and the Arrangements tab.

**Interfaces:**
- Consumes: `generate`, `defaultOptions` (Task 5), `checkArrangement`, `repeatNeighbours` (Task 6), and the server views.

- [ ] **Step 1: Build the arrangement list.** **New from block** picks a date-sheet block and copies its classes. **New blank** is also offered. Each card shows its classes, its rooms, seats against students, and its revisions as chips (Rev 1, Rev 2 ● current). Show a warning when the classes differ from the block's current classes.
- [ ] **Step 2: Build room picking.** Show rooms as checkboxes in a draggable order. Rooms taken by a same-time arrangement are disabled, with a tooltip naming that arrangement. For blank arrangements, add a **Same time as** multi-select.
- [ ] **Step 3: Build `OptionsForm`.** Every field of `GenOptions`, grouped as in spec §4 (Where classes go · How tables are used · Mixing · Students · Revision). The roll order is a walk select plus a corner picker (4 small buttons on a room thumbnail) plus an up/down toggle, with an override per class. Manual pairing has one queue per lane, and classes are dragged between the queues.
- [ ] **Step 4: Wire up Generate.** It runs `generate` in the browser and shows the result in the Task 13 editor as an **unsaved draft**. The `relaxed` messages and the checks appear above it, along with "Same neighbours as Rev N: x pairs (y%)". **Save as Rev N+1** POSTs the revision. **Make current** is on each revision chip.
- [ ] **Step 5: Verify in the browser.** Make an arrangement for classes 6 + 10 in two rooms. Generate, then check there are no same-class neighbours and 0 unseated. Change the walk to column snake, save as Rev 2, and check the repeat percentage shows.
- [ ] **Step 6: Commit.**

### Task 13: Visual seat editor

**Files:**
- Create: `src/components/seating/SeatEditor.tsx`, `src/components/seating/ChecksPanel.tsx`

**Interfaces:**
- Consumes: `RoomCanvas` (mode `"view"` with `seatFill` and `onSeatPointer`), `checkArrangement`, `walkSeats`.
- Produces: `SeatEditor` props `{ rooms: Room[]; classes: ClassRange[]; seats: Assignment; pins: Pin[]; readOnly: boolean; onChange(seats: Assignment): void; onPinsChange(pins: Pin[]): void }`.

- [ ] **Step 1: Show rooms as cards** in a grid, with a zoom control. Seats are coloured by class, using a fixed palette of 8 with a legend, and show the last 4 digits of the roll (the full roll is on hover).
- [ ] **Step 2: Add drag to swap or move.** Dragging seat→seat works within a room or across rooms. Dropping on an empty usable seat moves the student. A blocked seat refuses the drop.
- [ ] **Step 3: Add seat actions.** Clicking a seat opens a popover with the roll, class, **Pin here** or **Unpin**, and **Clear seat**.
- [ ] **Step 4: Build `ChecksPanel`.** Errors and warnings come from `checkArrangement`, and clicking one scrolls to and highlights its seats. Same-class neighbours get red outlines on the canvas.
- [ ] **Step 5: Add search and path arrows.** Typing a roll highlights its seat and scrolls to it. A **Show order** toggle passes `walkSeats` per lane as `path`, drawn as faint arrows with step numbers.
- [ ] **Step 6: Save edits.** Edits on a saved revision PATCH with a debounce. Read-only revisions show a lock and disable dragging.
- [ ] **Step 7: Verify in the browser.** Swap two seats and check the checks panel updates. Pin a roll, regenerate, and confirm it stays on its seat. Take a screenshot.
- [ ] **Step 8: Commit.**

### Task 14: Prints

**Files:**
- Create: `src/app/exams/[id]/seating/print/[arrangementId]/page.tsx`. Use a print layout like `src/app/exams/[id]/print/page.tsx`, with a toolbar that's hidden in print and `@page` CSS. Add a **Print** menu in `ArrangementPanel` with the 4 kinds for the current or selected revision.

**Query:** `?kind=class|room|layout|absentee&rev=<number>&colour=1&doorBoard=1&invigilator=1&title=…`

**Interfaces:**
- Consumes: `classWise`, `roomWise`, `absenteeGroups`, `formatRange` (Task 7), `RoomCanvas` (Task 11), and the revision's own `rooms` snapshot.

- [ ] **Step 1: Every page gets a header.** It shows the school logo and name, the exam name, arrangement name · **Rev N**, the custom title, and "Printed DD-MM-YYYY".
- [ ] **Step 2: Class-wise and room-wise lists.** These go on A4 portrait. The class-wise columns are Class | Roll from | Roll to | Room | Count. The room-wise columns are Room | Class | Roll from | Roll to | Count, with a room total. Exceptions go in a small line under the row.
- [ ] **Step 3: Layout.** Print one room per page. A wide room is A4 landscape (use `size` from the bounding box). The board is labelled. When `colour=0`, the class shows as a short label instead of a colour. The legend has counts.
- [ ] **Step 4: Absentee sheet.** Print one room per page, with rolls grouped by class in a 4-column grid, each with an empty box. Below go "Total __ Present __ Absent __", Date / Paper blanks, and the invigilator name and signature lines (when `invigilator=1`).
- [ ] **Step 5: Block printing on errors.** If `checkArrangement` returns errors for that revision, the page shows the errors and no print button.
- [ ] **Step 6: Verify in the browser.** Open each kind and check the print preview (screenshot) is one room per page with Rev N on it.
- [ ] **Step 7: Commit.**

### Task 15: Final verification

- [ ] **Step 1: Run `npm test`, `npx tsc --noEmit` and `npm run lint`.** Expected: all pass, with no new failures.
- [ ] **Step 2: Walk through the whole flow in the browser.** Set up enrolment for 3 classes, build 3 rooms (one in free mode), create 2 arrangements (one from each block), generate Rev 1, make a manual swap, generate Rev 2 with a different walk, make Rev 2 current, and print all 4 kinds. Take screenshots.
- [ ] **Step 3: Commit any fixes.**
