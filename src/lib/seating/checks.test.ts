import { describe, it, expect } from "vitest";
import { checkArrangement, repeatNeighbours } from "./checks";
import { buildRows } from "./geometry";
import type { Assignment, ClassRange, Room } from "./types";

const mkRoom = (id: string, name: string, rows: { seats: number }[][]): Room => ({
  id, name, boardSide: "top", doorSide: null,
  layout: { mode: "rows", rows: [], tables: buildRows(rows.map((r) => ({ tables: r }))) },
});
const cls = (className: string, from: string, to: string): ClassRange => ({ className, from, to, excluded: [], extra: [] });
// one row of three 1-seat tables: t1:0, t2:0, t3:0 side by side
const r1 = mkRoom("r1", "Room 1", [[{ seats: 1 }, { seats: 1 }, { seats: 1 }]]);
const r2 = mkRoom("r2", "Room 2", [[{ seats: 1 }, { seats: 1 }, { seats: 1 }]]);
const A = cls("A", "1001", "1003");
const B = cls("B", "2001", "2003");
const base = (seats: Assignment, extra: Partial<Parameters<typeof checkArrangement>[0]> = {}) =>
  checkArrangement({ classes: [A, B], rooms: [r1, r2], seats, keepApart: [], pins: [], ...extra });
const good: Assignment = { r1: { "t1:0": "1001", "t2:0": "2001", "t3:0": "1002" }, r2: { "t1:0": "2002", "t2:0": "1003", "t3:0": "2003" } };

describe("checkArrangement", () => {
  it("clean arrangement has no problems", () => {
    expect(base(good)).toEqual([]);
  });
  it("UNSEATED lists missing rolls", () => {
    const seats: Assignment = { ...good, r2: { "t1:0": "2002", "t2:0": "1003" } };
    const p = base(seats);
    expect(p).toEqual([{ level: "error", code: "UNSEATED", message: "1 student is not seated: 2003", rolls: ["2003"] }]);
  });
  it("UNSEATED plural wording", () => {
    const p = base({ r1: { "t1:0": "1001" } });
    expect(p.find((x) => x.code === "UNSEATED")!.message).toBe("5 students are not seated: 1002, 1003, 2001, 2002, 2003");
  });
  it("DUPLICATE names the rooms", () => {
    const seats: Assignment = { r1: { "t1:0": "1001", "t2:0": "2001", "t3:0": "1002" }, r2: { "t1:0": "1001", "t2:0": "2002", "t3:0": "1003" } };
    const p = base(seats).filter((x) => x.code === "DUPLICATE");
    expect(p).toEqual([{ level: "error", code: "DUPLICATE", message: "Roll 1001 is seated twice (Room 1, Room 2)", rolls: ["1001"], rooms: ["r1", "r2"] }]);
  });
  it("NOT_ENROLLED", () => {
    const seats: Assignment = { ...good, r1: { ...good.r1, "t2:0": "9999" } };
    const p = base(seats).filter((x) => x.code === "NOT_ENROLLED");
    expect(p).toEqual([{ level: "error", code: "NOT_ENROLLED", message: "Roll 9999 is seated in Room 1 but is not enrolled in any class", rolls: ["9999"], rooms: ["r1"], seats: ["t2:0"] }]);
  });
  it("SEAT_MISSING for unknown table, blocked seat and seat beyond examSeats", () => {
    const room = mkRoom("r3", "Room 3", [[{ seats: 2 }]]);
    room.layout.tables[0].blocked = [1];
    const p = checkArrangement({
      classes: [cls("A", "1", "3")], rooms: [room], keepApart: [], pins: [],
      seats: { r3: { "t1:0": "1", "t1:1": "2", "t9:0": "3" } },
    }).filter((x) => x.code === "SEAT_MISSING");
    expect(p).toEqual([{ level: "error", code: "SEAT_MISSING", message: "Room 3: 2 seats no longer exist or are blocked (rolls 2, 3)", rooms: ["r3"], seats: ["t1:1", "t9:0"], rolls: ["2", "3"] }]);
  });
  it("SAME_CLASS_NEIGHBOURS: one warning per room listing every offending seat", () => {
    const seats: Assignment = { r1: { "t1:0": "1001", "t2:0": "1002", "t3:0": "2001" }, r2: { "t1:0": "2002", "t2:0": "1003", "t3:0": "2003" } };
    const p = base(seats);
    expect(p).toEqual([{ level: "warning", code: "SAME_CLASS_NEIGHBOURS", message: "Room 1: 2 seats sit next to a student of the same class (class A)", rooms: ["r1"], seats: ["t1:0", "t2:0"], rolls: ["1001", "1002"] }]);
  });
  it("SAME_CLASS_NEIGHBOURS catches the 1-seat front table over 3-seat tables clash", () => {
    const room = mkRoom("r4", "Room 4", [[{ seats: 1 }], [{ seats: 3 }, { seats: 3 }]]);
    // 1-seat front table over two 3-seat tables: the seats either side of the gap (t2:2, t3:0) are row neighbours across tables
    const classes = [cls("A", "1", "3"), cls("B", "4", "4")];
    const p = checkArrangement({
      classes, rooms: [room], keepApart: [], pins: [],
      seats: { r4: { "t1:0": "4", "t2:2": "1", "t3:0": "2", "t2:0": "3" } },
    }).filter((x) => x.code === "SAME_CLASS_NEIGHBOURS");
    expect(p).toEqual([{ level: "warning", code: "SAME_CLASS_NEIGHBOURS", message: "Room 4: 2 seats sit next to a student of the same class (class A)", rooms: ["r4"], seats: ["t2:2", "t3:0"], rolls: ["1", "2"] }]);
  });
  it("KEEP_APART when neighbours in the same room", () => {
    const p = base(good, { keepApart: [["1001", "2001"], ["1001", "1003"]] }).filter((x) => x.code === "KEEP_APART");
    expect(p).toEqual([{ level: "warning", code: "KEEP_APART", message: "1001 and 2001 are seated next to each other in Room 1", rooms: ["r1"], rolls: ["1001", "2001"], seats: ["t1:0", "t2:0"] }]);
  });
  it("PIN_DROPPED for missing room, missing seat and non-enrolled roll", () => {
    const p = base(good, { pins: [
      { roll: "1001", roomId: "gone", seat: "t1:0" },
      { roll: "1001", roomId: "r1", seat: "t9:0" },
      { roll: "5555", roomId: "r1", seat: "t1:0" },
      { roll: "1001", roomId: "r1", seat: "t1:0" },
    ] }).filter((x) => x.code === "PIN_DROPPED");
    expect(p.map((x) => x.message)).toEqual([
      "The pin for roll 1001 was dropped: its room no longer exists",
      "The pin for roll 1001 was dropped: seat t9:0 no longer exists in Room 1",
      "The pin for roll 5555 was dropped: the roll is not enrolled",
    ]);
    expect(p.every((x) => x.level === "warning")).toBe(true);
  });
  it("PIN_MOVED when the pinned roll is not on the pin's seat", () => {
    const p = base(good, { pins: [
      { roll: "1001", roomId: "r1", seat: "t1:0" },
      { roll: "1003", roomId: "r1", seat: "t3:0" },
    ] }).filter((x) => x.code === "PIN_MOVED");
    expect(p).toEqual([{
      level: "warning", code: "PIN_MOVED", rolls: ["1003"], rooms: ["r1", "r2"], seats: ["t3:0"],
      message: "Roll 1003 is pinned to seat t3:0 in Room 1 but sits in Room 2",
    }]);
  });
});

describe("repeatNeighbours", () => {
  const rooms = [r1];
  const a: Assignment = { r1: { "t1:0": "1", "t2:0": "2", "t3:0": "3" } };
  it("identical assignment is 100%", () => {
    expect(repeatNeighbours(rooms, a, a)).toEqual({ pairs: 2, total: 2, percent: 100 });
  });
  it("shifted assignment is lower", () => {
    const b: Assignment = { r1: { "t1:0": "2", "t2:0": "1", "t3:0": "3" } }; // pairs 1-2, 1-3 ; prev 1-2, 2-3
    expect(repeatNeighbours(rooms, a, b)).toEqual({ pairs: 1, total: 2, percent: 50 });
  });
  it("rounds to 1 decimal and handles empty", () => {
    const c: Assignment = { r1: { "t1:0": "1", "t2:0": "2", "t3:0": "9" } };
    expect(repeatNeighbours(rooms, a, c).percent).toBe(50);
    expect(repeatNeighbours(rooms, a, {})).toEqual({ pairs: 0, total: 0, percent: 0 });
  });
  it("uses prevRooms for the previous layout", () => {
    const wide = [mkRoom("r1", "Room 1", [[{ seats: 1 }, { seats: 1 }]])];
    const prev: Assignment = { r1: { "t1:0": "1", "t2:0": "2" } };
    expect(repeatNeighbours([r1], prev, a, wide)).toEqual({ pairs: 1, total: 2, percent: 50 });
  });
});

describe("ROOM_CLASH (F4)", () => {
  it("errors when another same-time arrangement uses a room of the revision", () => {
    const p = base(good, { taken: new Map([["r2", "Class 7 sitting"]]) });
    expect(p).toEqual([{ level: "error", code: "ROOM_CLASH", rooms: ["r2"], message: 'Room 2 is also used by "Class 7 sitting" at the same time' }]);
  });
});
