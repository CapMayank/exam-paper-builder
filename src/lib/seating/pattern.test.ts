import { describe, it, expect } from "vitest";
import { buildRows, gridOf, neighbours } from "./geometry";
import { laneOf } from "./pattern";
import type { Table } from "./types";

const lanesAsRows = (tables: Table[], k: 2 | 3 | 4) => {
  const g = gridOf(tables);
  const lane = laneOf(tables, k);
  const rows: string[][] = [];
  for (const [s, c] of g) (rows[c.row] ??= [])[c.col] = String.fromCharCode(65 + lane.get(s)!);
  return rows.map((r) => r.join(""));
};
const rows = (...n: number[]) => buildRows(n.map((seats) => ({ tables: [{ seats }] })));

describe("laneOf", () => {
  it("2 lanes, 3-seat tables: A B A / B A B", () => expect(lanesAsRows(rows(3, 3), 2)).toEqual(["ABA", "BAB"]));
  it("2 lanes, 4-seat tables: ABAB / BABA", () => expect(lanesAsRows(rows(4, 4), 2)).toEqual(["ABAB", "BABA"]));
  it("3 lanes, 3-seat tables: ABC / BCA / CAB", () => expect(lanesAsRows(rows(3, 3, 3), 3)).toEqual(["ABC", "BCA", "CAB"]));
  it("no two neighbours share a lane", () => {
    const full = { tables: [{ seats: 3 }, { seats: 3 }, { seats: 3 }] };
    const layouts = [
      buildRows([{ tables: [{ seats: 2 }, { seats: 2 }] }, { tables: [{ seats: 2 }, { seats: 2 }] }, { tables: [{ seats: 2 }, { seats: 2 }] }]),
      buildRows([full, full, full]),
      buildRows([{ tables: [{ seats: 2 }, { seats: 3 }] }, { tables: [{ seats: 3 }, { seats: 2 }] }]),
    ];
    for (const t of layouts) {
      const lane = laneOf(t, 2);
      for (const [s, ns] of neighbours(t)) for (const n of ns) expect(lane.get(s)).not.toBe(lane.get(n));
    }
  });
  it("a short centred front row is shifted to fit (3 lanes); with 2 lanes one seat can touch two seats in front", () => {
    const full = { tables: [{ seats: 3 }, { seats: 3 }, { seats: 3 }] };
    const t = buildRows([{ tables: [{ seats: 1 }, { seats: 1 }] }, full, full]);
    const lane = laneOf(t, 3);
    for (const [s, ns] of neighbours(t)) for (const n of ns) expect(lane.get(s)).not.toBe(lane.get(n));
  });
});
