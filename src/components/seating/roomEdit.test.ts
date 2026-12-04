import { describe, expect, it } from "vitest";
import { checkEnrolment, type EnrolRow } from "./enrolment";
import {
  addFreeTable, addSmallTable, applyRows, canvasBox, fillRows, isCustomLayout, moveRow, patchTable, roomSeatCount, rotateTable, rowPosition, snap, toggleBlocked,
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
