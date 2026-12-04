import { describe, it, expect } from "vitest";
import { buildRows, gridOf } from "./geometry";
import { laneOf } from "./pattern";
import { walkSeats } from "./walk";
import type { Table } from "./types";

const rc = (t: Table[], seats: string[]) => { const g = gridOf(t); return seats.map((s) => [g.get(s)!.row, g.get(s)!.col]); };
const all = (t: Table[]) => [...gridOf(t).keys()];
const grid = (rows: number, tables: number, seats: number) =>
  buildRows(Array.from({ length: rows }, () => ({ tables: Array.from({ length: tables }, () => ({ seats })) })));

describe("walkSeats", () => {
  it("column walk zig-zags a lane down one column of 2-seat tables (user's example)", () => {
    const t = buildRows([{ tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }, { tables: [{ seats: 2 }] }]);
    const lane = laneOf(t, 2);
    const laneA = [...lane].filter(([, l]) => l === 0).map(([s]) => s);
    expect(rc(t, walkSeats(t, laneA, { walk: "col", corner: "frontLeft" }))).toEqual([[0, 0], [1, 1], [2, 0]]);
  });
  it("rowSnake reverses odd rows; frontRight starts at the right", () => {
    const t = grid(2, 1, 3);
    expect(rc(t, walkSeats(t, all(t), { walk: "rowSnake", corner: "frontLeft" }))).toEqual([[0, 0], [0, 1], [0, 2], [1, 2], [1, 1], [1, 0]]);
    expect(rc(t, walkSeats(t, all(t), { walk: "row", corner: "frontRight" })).slice(0, 3)).toEqual([[0, 2], [0, 1], [0, 0]]);
  });
  it("colSnake goes down column 0 then up column 1", () => {
    const t = grid(3, 1, 2);
    expect(rc(t, walkSeats(t, all(t), { walk: "colSnake", corner: "frontLeft" }))).toEqual([[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]]);
  });
  it("backLeft starts from the last row", () => {
    const t = grid(3, 1, 2);
    expect(rc(t, walkSeats(t, all(t), { walk: "row", corner: "backLeft" }))[0]).toEqual([2, 0]);
  });
  it("table walk finishes a table's seats before the next table", () => {
    const t = grid(2, 2, 2);
    const g = gridOf(t);
    const ids = walkSeats(t, all(t), { walk: "table", corner: "frontLeft" }).map((s) => g.get(s)!.tableId);
    expect(ids).toEqual([t[0].id, t[0].id, t[1].id, t[1].id, t[2].id, t[2].id, t[3].id, t[3].id]);
  });
  it("colSnake is one continuous snake over 2 tableCols of 2-seat tables", () => {
    const t = grid(3, 2, 2);
    expect(rc(t, walkSeats(t, all(t), { walk: "colSnake", corner: "frontLeft" }))).toEqual([
      [0, 0], [1, 0], [2, 0],
      [2, 1], [1, 1], [0, 1],
      [0, 2], [1, 2], [2, 2],
      [2, 3], [1, 3], [0, 3],
    ]);
  });
  it("col walk from frontRight goes down the rightmost column first", () => {
    const t = grid(2, 2, 1);
    expect(rc(t, walkSeats(t, all(t), { walk: "col", corner: "frontRight" }))).toEqual([[0, 1], [1, 1], [0, 0], [1, 0]]);
  });
  it("colSnake from backLeft starts at the back of column 0 and goes forward", () => {
    const t = grid(2, 1, 2);
    expect(rc(t, walkSeats(t, all(t), { walk: "colSnake", corner: "backLeft" }))).toEqual([[1, 0], [0, 0], [0, 1], [1, 1]]);
  });
  it("table walk from backLeft starts with the back-left table", () => {
    const t = grid(2, 2, 2);
    const g = gridOf(t);
    const ids = walkSeats(t, all(t), { walk: "table", corner: "backLeft" }).map((s) => g.get(s)!.tableId);
    expect(ids).toEqual([t[2].id, t[2].id, t[3].id, t[3].id, t[0].id, t[0].id, t[1].id, t[1].id]);
  });
  it("colSnake keeps alternating across tableCols of odd width (3-seat tables)", () => {
    const t = grid(2, 2, 3);
    expect(rc(t, walkSeats(t, all(t), { walk: "colSnake", corner: "frontLeft" }))).toEqual([
      [0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [1, 2],
      [1, 3], [0, 3], [0, 4], [1, 4], [1, 5], [0, 5],
    ]);
  });
});
