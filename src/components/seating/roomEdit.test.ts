import { describe, expect, it } from "vitest";
import { checkEnrolment, type EnrolRow } from "./enrolment";
import {
  addFreeTable, addFrontTable, addRowOfTables, addSmallTable, duplicateTable, seatIndexAt, setTableSeats, tidyUp, applyRows, canvasBox, fillRows, isCustomLayout, moveRow, patchTable, roomSeatCount, rotateTable, rowPosition, snap, toggleBlocked,
} from "./roomEdit";

const row = (className: string, from: string, to: string, excluded = "", extra = ""): EnrolRow => ({ key: className, className, from, to, excluded, extra });

describe("room editing", () => {
  it("4 x 3 x 3 with 2 exam seats reads 24 seats", () => {
    const rows = fillRows(4, 3, 3, 2);
    expect(roomSeatCount(applyRows(rows, []))).toBe(24);
  });
  it("clamps exam seats to seats", () => {
    expect(fillRows(1, 1, 2, 5)[0].tables[0]).toEqual({ seats: 2, examSeats: 2 });
  });
  it("blocked seats reduce the count and survive a rebuild", () => {
    const rows = fillRows(1, 2, 3, 3);
    const t = toggleBlocked(applyRows(rows, []), "t1:1");
    expect(roomSeatCount(t)).toBe(5);
    expect(applyRows(rows, t)[0].blocked).toEqual([1]);
    expect(toggleBlocked(t, "t1:1")[0].blocked).toEqual([]);
  });
  it("shrinking a table drops blocked seats beyond it", () => {
    const rows = fillRows(1, 1, 4, 4);
    const t = toggleBlocked(applyRows(rows, []), "t1:3");
    expect(applyRows(patchTable(rows, 0, 0, { seats: 2 }), t)[0].blocked).toEqual([]);
  });
  it("small table gets its own front row before the existing rows", () => {
    const out = addSmallTable(fillRows(2, 2, 3, 3));
    expect(out).toHaveLength(3);
    expect(out[0].tables).toEqual([{ seats: 2, examSeats: 2 }]);
    expect(out[1].tables).toHaveLength(2);
    expect(addSmallTable([])[0].tables[0].seats).toBe(2);
  });
  it("moves rows", () => {
    const rows = [{ tables: [{ seats: 1 }] }, { tables: [{ seats: 2 }] }, { tables: [{ seats: 3 }] }];
    expect(moveRow(rows, 0, 2).map((r) => r.tables[0].seats)).toEqual([2, 3, 1]);
  });
  it("detects hand-moved layouts", () => {
    const rows = fillRows(2, 2, 3, 3);
    const tables = applyRows(rows, []);
    expect(isCustomLayout({ mode: "rows", rows, tables })).toBe(false);
    expect(isCustomLayout({ mode: "free", rows, tables: rotateTable(tables, "t1") })).toBe(true);
    expect(isCustomLayout({ mode: "free", rows, tables: addFreeTable(tables, { x: 3, y: 3 }) })).toBe(true);
    expect(isCustomLayout({ mode: "free", rows, tables: tables.map((t, i) => (i === 0 ? { ...t, x: t.x + 10 } : t)) })).toBe(true);
    expect(isCustomLayout({ mode: "rows", rows: [], tables: [] })).toBe(false);
  });
  it("maps a table id back to its row", () => {
    const rows = fillRows(2, 2, 3, 3);
    const layout = { mode: "rows" as const, rows, tables: applyRows(rows, []) };
    expect(rowPosition(layout, "t3")).toEqual([1, 0]);
    expect(rowPosition({ ...layout, tables: addFreeTable(layout.tables, { x: 0, y: 0 }) }, "t3")).toBeNull();
  });
  it("snaps to 10 and new ids never collide", () => {
    expect(snap(14)).toBe(10);
    expect(snap(15)).toBe(20);
    expect(addFreeTable([], { x: 44, y: 51 })[0]).toMatchObject({ id: "t1", x: 40, y: 50 });
  });
  it("canvas box covers tables and has a minimum free area", () => {
    const tables = applyRows(fillRows(2, 2, 3, 3), []);
    const box = canvasBox(tables, false);
    expect(box.x).toBeLessThan(0);
    expect(canvasBox([], true).w).toBeGreaterThanOrEqual(800);
  });
});

describe("enrolment checks", () => {
  it("counts live and totals (10-digit rolls are safe)", () => {
    const c = checkEnrolment([row("6", "7720601001", "7720601048"), row("10", "7720701001", "7720701059")]);
    expect(c.counts).toEqual([48, 59]);
    expect(c.total).toBe(107);
    expect(c.ok).toBe(true);
  });
  it("allows different classes to use different roll lengths", () => {
    const c = checkEnrolment([row("Class 6", "1001", "1048"), row("Class 10", "7720701001", "7720701059")]);
    expect(c.ok).toBe(true);
    expect(c.messages).toEqual([null, null]);
    expect(c.counts).toEqual([48, 59]);
  });
  it("blocks a class whose first and last roll differ in length, and only that row", () => {
    const c = checkEnrolment([row("Class 6", "1001", "1048"), row("Class 8", "9998", "10002")]);
    expect(c.ok).toBe(false);
    expect(c.messages[0]).toBeNull();
    expect(c.messages[1]).toMatch(/same number of digits/);
    expect(c.counts[1]).toBeNull();
  });
  it("applies excluded and extra", () => {
    expect(checkEnrolment([row("6", "1001", "1010", "1003, 1004", "2000")]).counts).toEqual([9]);
  });
  it("flags empty, reversed and overlapping rows against the right class", () => {
    const c = checkEnrolment([row("6", "1010", "1001"), row("7", "", ""), row("8", "5001", "5010"), row("9", "5005", "5020")]);
    expect(c.ok).toBe(false);
    expect(c.messages[0]).toMatch(/after the last roll/);
    expect(c.messages[1]).toMatch(/first and last/);
    expect(c.messages[2]).toMatch(/share roll numbers/);
    expect(c.messages[3]).toMatch(/share roll numbers/);
    expect(c.counts[0]).toBeNull();
  });
  it("flags a repeated class name", () => {
    const c = checkEnrolment([row("6", "1", "5"), row("6", "10", "15")]);
    expect(c.messages[1]).toMatch(/listed twice/);
  });
  it("does not confuse class 1 with class 10", () => {
    const c = checkEnrolment([row("1", "5001", "5010"), row("10", "5005", "5020"), row("2", "9001", "9005")]);
    expect(c.messages[2]).toBeNull();
  });
});

describe("one-canvas editing", () => {
  const room = () => applyRows(fillRows(2, 3, 3, 3), []); // 2 rows x 3 tables of 3 seats, ids t1..t6, width 420
  it("adds a row behind the last row, centred", () => {
    const out = addRowOfTables(room(), 2, 3);
    expect(out.slice(0, 6)).toEqual(room());
    const added = out.slice(6);
    expect(added.map((t) => t.id)).toEqual(["t7", "t8"]);
    expect(added.every((t) => t.y === 160 && t.rot === 0 && t.seats === 3 && t.examSeats === 3)).toBe(true);
    // 2 tables x 120 + 30 gap = 270 wide inside 420: starts at 75, snapped to 80
    expect(added.map((t) => t.x)).toEqual([80, 230]);
  });
  it("adds the first row of an empty room at the origin", () => {
    expect(addRowOfTables([], 1, 2).map((t) => [t.id, t.x, t.y])).toEqual([["t1", 0, 0]]);
  });
  it("moves the room right together when the new row is wider", () => {
    const small = addRowOfTables([], 1, 2); // 80 wide
    const out = addRowOfTables(small, 2, 3); // 270 wide
    expect(out[0]).toMatchObject({ id: "t1", x: 90 });
    expect(out.slice(1).map((t) => t.x)).toEqual([0, 150]);
  });
  it("adds a small table in front, centred, shifting the room down together", () => {
    const base = room();
    const out = addFrontTable(base, 2);
    const added = out[out.length - 1];
    expect(added).toMatchObject({ id: "t7", seats: 2, examSeats: 2, x: 170, y: 0 });
    expect(out.slice(0, 6).map((t) => [t.id, t.x, t.y - 80])).toEqual(base.map((t) => [t.id, t.x, t.y]));
  });
  it("does not shift anything when there is space above", () => {
    const moved = room().map((t) => ({ ...t, y: t.y + 200 }));
    const out = addFrontTable(moved, 1);
    expect(out.slice(0, 6)).toEqual(moved);
    expect(out[6]).toMatchObject({ y: 120, seats: 1 });
  });
  it("new tables take the next unused id, not one derived from position", () => {
    const t = room().filter((x) => x.id !== "t2");
    expect(addRowOfTables(t, 1, 3)[5].id).toBe("t2");
    expect(addRowOfTables(t, 2, 3).slice(5).map((x) => x.id)).toEqual(["t2", "t7"]);
    expect(addFreeTable(t, { x: 0, y: 0 })[5].id).toBe("t2");
  });
  it("duplicates beside a table, or below when taken, with its own id", () => {
    const t = duplicateTable(room(), "t3");
    expect(t[6]).toMatchObject({ id: "t7", x: 450, y: 0 });
    const lone = duplicateTable(addRowOfTables([], 1, 3), "t1");
    expect(lone[1]).toMatchObject({ id: "t2", x: 150, y: 0 });
    const crowded = duplicateTable(room(), "t1"); // beside t1 is t2
    expect(crowded[6]).toMatchObject({ id: "t7", x: 0, y: 80 });
    const blocked = toggleBlocked(room(), "t1:1");
    expect(duplicateTable(blocked, "t1")[6].blocked).toEqual([1]);
  });
  it("tidy up snaps rows and columns to the grid and keeps ids", () => {
    const messy = [
      { id: "a", x: 3, y: 4, rot: 0 as const, seats: 3, examSeats: 3, blocked: [1] },
      { id: "b", x: 157, y: 11, rot: 0 as const, seats: 3, examSeats: 3, blocked: [] },
      { id: "c", x: 21, y: 93, rot: 0 as const, seats: 3, examSeats: 3, blocked: [] },
    ];
    const out = tidyUp(messy);
    expect(out.map((t) => t.id)).toEqual(["a", "b", "c"]);
    expect(out.map((t) => [t.x, t.y])).toEqual([[0, 10], [160, 10], [20, 90]]);
    expect(out[0].blocked).toEqual([1]);
    expect(tidyUp(out)).toEqual(out);
  });
  it("sets seats, trimming blocked seats and exam seats", () => {
    const t = toggleBlocked(room(), "t1:2");
    const out = setTableSeats(t, "t1", 2, 5);
    expect(out[0]).toMatchObject({ seats: 2, examSeats: 2, blocked: [] });
    expect(out[1]).toEqual(t[1]);
  });
  it("finds the seat under a point", () => {
    const t = room()[0];
    expect(seatIndexAt(t, { x: 50, y: 10 })).toBe(1);
    expect(seatIndexAt({ ...t, rot: 90 }, { x: 10, y: 85 })).toBe(2);
    expect(seatIndexAt(t, { x: 999, y: 0 })).toBe(2);
  });
});
