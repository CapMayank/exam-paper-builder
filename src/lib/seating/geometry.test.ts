import { describe, it, expect } from "vitest";
import { buildRows, usableSeats, seatPoint, gridOf, neighbours, SEAT_W, SEAT_H } from "./geometry";
import type { Table } from "./types";

const t = (o: Partial<Table>): Table => ({ id: "t", x: 0, y: 0, rot: 0, seats: 3, examSeats: 3, blocked: [], ...o });

describe("usableSeats", () => {
  it("spreads exam seats and skips blocked", () => {
    expect(usableSeats(t({ seats: 3, examSeats: 2 }))).toEqual([0, 2]);
    expect(usableSeats(t({ seats: 4, examSeats: 2 }))).toEqual([0, 3]);
    expect(usableSeats(t({ seats: 4, examSeats: 3 }))).toEqual([0, 2, 3]);
    expect(usableSeats(t({ seats: 4, examSeats: 4, blocked: [1] }))).toEqual([0, 2, 3]);
    expect(usableSeats(t({ seats: 4, examSeats: 2, blocked: [0] }))).toEqual([1, 3]);
  });
});

describe("buildRows", () => {
  it("places rows front to back, reuses prev ids/blocked, defaults examSeats", () => {
    const rows = [{ tables: [{ seats: 2 }, { seats: 3, examSeats: 2 }] }, { tables: [{ seats: 1 }] }];
    const out = buildRows(rows, [{ ...t({ id: "keep", seats: 2 }), blocked: [1] }]);
    expect(out.map((x) => x.id)[0]).toBe("keep");
    expect(out[0].blocked).toEqual([1]);
    expect(new Set(out.map((x) => x.id)).size).toBe(3);
    expect(out[1].examSeats).toBe(2);
    expect(out[2].examSeats).toBe(1);
    expect(out[2].y).toBe(out[0].y + SEAT_H + 40);
    expect(out[1].x).toBeGreaterThan(out[0].x + 2 * SEAT_W);
  });
  it("centres a short row", () => {
    const out = buildRows([{ tables: [{ seats: 2 }, { seats: 2 }] }, { tables: [{ seats: 2 }] }]);
    const wide = out[1].x + 2 * SEAT_W - out[0].x;
    expect(out[2].x + SEAT_W).toBeCloseTo(out[0].x + wide / 2, 5);
  });
});

describe("seatPoint", () => {
  it("a rotated (90°) table's seats run down the y axis", () => {
    const a = seatPoint(t({ rot: 90 }), 0);
    const b = seatPoint(t({ rot: 90 }), 2);
    expect(b.x).toBe(a.x);
    expect(b.y - a.y).toBe(2 * SEAT_H);
    const c = seatPoint(t({}), 2);
    expect(c.x - seatPoint(t({}), 0).x).toBe(2 * SEAT_W);
  });
});

describe("gridOf", () => {
  const two = () => buildRows([{ tables: [{ seats: 3 }, { seats: 3 }] }, { tables: [{ seats: 3 }, { seats: 3 }] }]);
  it("2 rows × 2 tables × 3 seats → rows 0..1, cols 0..5, tableCol 0..1", () => {
    const g = gridOf(two());
    expect(g.size).toBe(12);
    const v = [...g.values()];
    expect(new Set(v.map((s) => s.row))).toEqual(new Set([0, 1]));
    expect(new Set(v.map((s) => s.col))).toEqual(new Set([0, 1, 2, 3, 4, 5]));
    expect(new Set(v.map((s) => s.tableCol))).toEqual(new Set([0, 1]));
    expect(g.get("t2:0")).toMatchObject({ row: 0, tableCol: 1, col: 3, tableId: "t2", seat: 0 });
  });
  it("tolerates jitter: tables 7px off line still share row and tableCol", () => {
    const ts = two();
    const base = gridOf(ts);
    ts[1] = { ...ts[1], y: ts[1].y + 7, x: ts[1].x + 5 };
    const g = gridOf(ts);
    for (const [k, v] of base) expect(g.get(k)).toMatchObject({ row: v.row, tableCol: v.tableCol });
  });
  it("short centred front row joins the columns it stands in front of", () => {
    const full = { tables: [{ seats: 3 }, { seats: 3 }, { seats: 3 }] };
    const ts = buildRows([{ tables: [{ seats: 1 }, { seats: 1 }] }, full, full, full, full]);
    const g = gridOf(ts);
    const colsOf = (ids: string[]) => ids.map((id) => g.get(`${id}:0`)!.tableCol);
    for (let r = 0; r < 4; r++) {
      const ids = ts.slice(2 + r * 3, 5 + r * 3).map((x) => x.id);
      expect(colsOf(ids)).toEqual([0, 1, 2]);
    }
    for (const c of colsOf([ts[0].id, ts[1].id])) expect([0, 1, 2]).toContain(c);
  });
  it("only includes usable seats", () => {
    const g = gridOf([t({ seats: 3, blocked: [1] })]);
    expect([...g.keys()]).toEqual(["t:0", "t:2"]);
  });
});

describe("neighbours", () => {
  it("same-table side seats, nearest seat on the next table, same col in the row behind", () => {
    const ts = buildRows([{ tables: [{ seats: 2 }, { seats: 2 }] }, { tables: [{ seats: 2 }, { seats: 2 }] }]);
    const n = neighbours(ts);
    expect([...n.get("t1:1")!].sort()).toEqual(["t1:0", "t2:0", "t3:1"]);
  });
  it("is symmetric", () => {
    const ts = buildRows([{ tables: [{ seats: 3 }, { seats: 2 }] }, { tables: [{ seats: 2 }] }, { tables: [{ seats: 4 }] }]);
    const n = neighbours(ts);
    for (const [a, list] of n) for (const b of list) expect(n.get(b)).toContain(a);
  });
});

describe("neighbours robust to off-grid tables (F1)", () => {
  const linked = (n: Map<string, string[]>, a: string, b: string) => n.get(a)!.includes(b);
  it("free table half a row back keeps links between the real rows", () => {
    const ts = buildRows([{ tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }]);
    const extra: Table = { id: "m", x: 10, y: 40, rot: 0, seats: 1, examSeats: 1, blocked: [] };
    const n = neighbours([...ts, extra]);
    expect(linked(n, "t1:0", "t2:0")).toBe(true);
    expect(linked(n, "t2:0", "t3:0")).toBe(true);
  });
  it("rotated side table does not cut front/behind links", () => {
    const ts = buildRows([{ tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }]);
    const rot: Table = { id: "r", x: 300, y: 0, rot: 90, seats: 3, examSeats: 3, blocked: [] };
    const n = neighbours([...ts, rot]);
    expect(linked(n, "t1:0", "t2:0")).toBe(true);
    expect(linked(n, "r:0", "r:1")).toBe(true);
  });
  it("10px drift keeps rows linked", () => {
    const ts = buildRows([{ tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }]);
    ts[1] = { ...ts[1], y: ts[1].y + 10 };
    expect(linked(neighbours(ts), "t1:0", "t2:0")).toBe(true);
  });
});
