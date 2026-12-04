import { gridOf, neighbours } from "./geometry";
import type { SeatRef, Table } from "./types";

/**
 * Class lane of every usable seat: (row + col + offset) % lanes. The offset is 0 for a regular grid;
 * a row that is offset against the row in front of it (a short centred row) gets the shift with the
 * fewest same-lane neighbours (ties keep 0). Seats beside each other in a row always differ.
 */
export function laneOf(tables: Table[], lanes: 2 | 3 | 4): Map<SeatRef, number> {
  const grid = gridOf(tables);
  const nb = neighbours(tables);
  const out = new Map<SeatRef, number>();
  const byRow = new Map<number, SeatRef[]>();
  for (const [s, c] of grid) byRow.set(c.row, [...(byRow.get(c.row) ?? []), s]);
  for (const row of [...byRow.keys()].sort((a, b) => a - b)) {
    const seats = byRow.get(row)!;
    let best = 0;
    let bestBad = Infinity;
    for (let o = 0; o < lanes && bestBad > 0; o++) {
      let bad = 0;
      for (const s of seats) {
        const lane = (row + grid.get(s)!.col + o) % lanes;
        for (const n of nb.get(s) ?? []) if (out.get(n) === lane) bad++;
      }
      if (bad < bestBad) { bestBad = bad; best = o; }
    }
    for (const s of seats) out.set(s, (row + grid.get(s)!.col + best) % lanes);
  }
  return out;
}
