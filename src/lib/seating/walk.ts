import { gridOf } from "./geometry";
import type { Corner, RollOrder, SeatRef, Table } from "./types";

/** Order seats for handing out rolls. Corner flips apply first (back* reverses rows, *Right reverses tableCol and col). */
export function walkSeats(tables: Table[], seats: SeatRef[], order: Pick<RollOrder, "walk" | "corner">): SeatRef[] {
  const grid = gridOf(tables);
  const corner: Corner = order.corner;
  const flipRow = corner.startsWith("back");
  const flipCol = corner.endsWith("Right");

  const cells = [...grid.values()];
  const maxRow = Math.max(0, ...cells.map((c) => c.row));
  const maxTc = Math.max(0, ...cells.map((c) => c.tableCol));
  const maxColInRow = new Map<number, number>();
  for (const c of cells) maxColInRow.set(c.row, Math.max(maxColInRow.get(c.row) ?? 0, c.col));

  type K = { row: number; tc: number; col: number; local: number };
  const keyed = new Map<SeatRef, K>();
  for (const [s, c] of grid) {
    keyed.set(s, {
      row: flipRow ? maxRow - c.row : c.row,
      tc: flipCol ? maxTc - c.tableCol : c.tableCol,
      col: flipCol ? maxColInRow.get(c.row)! - c.col : c.col,
      local: 0,
    });
  }
  // column index inside a tableCol, counted per row from that tableCol's first seat in the row
  const first = new Map<string, number>();
  for (const k of keyed.values()) {
    const id = `${k.row}:${k.tc}`;
    first.set(id, Math.min(first.get(id) ?? Infinity, k.col));
  }
  for (const k of keyed.values()) k.local = k.col - first.get(`${k.row}:${k.tc}`)!;
  // one sequential number per seat column across the room, in (tableCol, local) order
  const pairs = [...new Set([...keyed.values()].map((k) => `${k.tc}:${k.local}`))]
    .map((id) => id.split(":").map(Number))
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const colNo = new Map(pairs.map(([tc, local], n) => [`${tc}:${local}`, n]));
  for (const k of keyed.values()) k.local = colNo.get(`${k.tc}:${k.local}`)!;

  const cmp = (a: SeatRef, b: SeatRef): number => {
    const p = keyed.get(a)!, q = keyed.get(b)!;
    switch (order.walk) {
      case "row": return p.row - q.row || p.col - q.col;
      case "rowSnake": return p.row - q.row || (p.row % 2 ? q.col - p.col : p.col - q.col);
      case "col": return p.tc - q.tc || p.row - q.row || p.col - q.col;
      case "colSnake": {
        if (p.local !== q.local) return p.local - q.local;
        return p.local % 2 ? q.row - p.row : p.row - q.row;
      }
      case "table": return p.row - q.row || p.tc - q.tc || p.col - q.col;
    }
  };
  return seats.filter((s) => keyed.has(s)).sort(cmp);
}
