import type { RowSpec, SeatRef, Table } from "./types";

export const SEAT_W = 40;
export const SEAT_H = 40;
export const TABLE_GAP_X = 30;
export const ROW_GAP = 40;

export type GridCell = { row: number; tableCol: number; col: number; tableId: string; seat: number };

const ref = (t: Table, i: number): SeatRef => `${t.id}:${i}`;

/** Lay out rows of tables front (small y) to back, left to right; each row is centred on the widest. */
export function buildRows(rows: RowSpec[], prev: Table[] = []): Table[] {
  const widths = rows.map((r) => r.tables.reduce((s, c) => s + c.seats * SEAT_W, 0) + Math.max(0, r.tables.length - 1) * TABLE_GAP_X);
  const maxW = Math.max(0, ...widths);
  const used = new Set(prev.slice(0, rows.reduce((n, r) => n + r.tables.length, 0)).map((p) => p.id));
  let next = 1;
  const genId = () => {
    while (used.has(`t${next}`)) next++;
    const id = `t${next++}`;
    used.add(id);
    return id;
  };
  const out: Table[] = [];
  rows.forEach((r, ri) => {
    let x = (maxW - widths[ri]) / 2;
    const y = ri * (SEAT_H + ROW_GAP);
    for (const c of r.tables) {
      const p = prev[out.length];
      out.push({
        id: p ? p.id : genId(),
        x, y, rot: 0,
        seats: c.seats,
        examSeats: c.examSeats ?? c.seats,
        blocked: p ? [...p.blocked] : [],
      });
      x += c.seats * SEAT_W + TABLE_GAP_X;
    }
  });
  return out;
}

/**
 * Seat indexes in use: blocked seats are removed first; if more than examSeats remain,
 * examSeats of them are picked evenly spread (first and last included, rounding half up:
 * 4 seats / 3 exam -> [0, 2, 3]).
 */
export function usableSeats(t: Table): number[] {
  const free: number[] = [];
  for (let i = 0; i < t.seats; i++) if (!t.blocked.includes(i)) free.push(i);
  const n = t.examSeats;
  if (free.length <= n) return free;
  if (n <= 0) return [];
  if (n === 1) return [free[0]];
  const m = free.length;
  return Array.from({ length: n }, (_, k) => free[Math.round((k * (m - 1)) / (n - 1))]);
}

/** Centre of seat i. Table x/y is its top-left corner. */
export function seatPoint(t: Table, i: number): { x: number; y: number } {
  return t.rot === 90
    ? { x: t.x + SEAT_W / 2, y: t.y + i * SEAT_H + SEAT_H / 2 }
    : { x: t.x + i * SEAT_W + SEAT_W / 2, y: t.y + SEAT_H / 2 };
}

function cluster(values: number[], tol: number): number[] {
  // returns the cluster rank for each value (same order as input)
  const order = values.map((v, i) => i).sort((a, b) => values[a] - values[b]);
  const rank = new Array<number>(values.length);
  let r = -1;
  let start = -Infinity;
  for (const i of order) {
    if (values[i] - start > tol) { r++; start = values[i]; }
    rank[i] = r;
  }
  return rank;
}

/**
 * tableCol per table: the reference row (most tables; tie -> widest, then frontmost) gets 0..n-1 by x;
 * every other table takes the column of the nearest reference table centre.
 */
function tableCols(tables: Table[], tcx: number[]): number[] {
  if (!tables.length) return [];
  const rowOf = cluster(tables.map((t) => t.y), SEAT_H / 2);
  const rows = new Map<number, number[]>();
  tables.forEach((_, i) => rows.set(rowOf[i], [...(rows.get(rowOf[i]) ?? []), i]));
  const width = (idx: number[]) => Math.max(...idx.map((i) => tcx[i])) - Math.min(...idx.map((i) => tcx[i]));
  const ref = [...rows.entries()].sort(
    ([ra, a], [rb, b]) => b.length - a.length || width(b) - width(a) || ra - rb,
  )[0][1].slice().sort((a, b) => tcx[a] - tcx[b]);
  return tcx.map((x) => {
    let best = 0;
    ref.forEach((ri, k) => { if (Math.abs(tcx[ri] - x) < Math.abs(tcx[ref[best]] - x)) best = k; });
    return best;
  });
}

export function gridOf(tables: Table[]): Map<SeatRef, GridCell> {
  const seats: { t: Table; i: number; x: number; y: number }[] = [];
  for (const t of tables) for (const i of usableSeats(t)) seats.push({ t, i, ...seatPoint(t, i) });

  const rowRank = cluster(seats.map((s) => s.y), SEAT_H / 2);
  const tcx = tables.map((t) => (t.rot === 90 ? t.x + SEAT_W / 2 : t.x + (t.seats * SEAT_W) / 2));
  const tcRank = tableCols(tables, tcx);

  const byRow = new Map<number, number[]>();
  seats.forEach((_, k) => byRow.set(rowRank[k], [...(byRow.get(rowRank[k]) ?? []), k]));

  const out = new Map<SeatRef, GridCell>();
  for (const [row, ks] of byRow) {
    ks.sort((a, b) => seats[a].x - seats[b].x || a - b);
    ks.forEach((k, col) => {
      const s = seats[k];
      out.set(ref(s.t, s.i), { row, tableCol: tcRank[tables.indexOf(s.t)], col, tableId: s.t.id, seat: s.i });
    });
  }
  return out;
}

const FRONT_TOL = 15;

/** Symmetric neighbour map: front/behind links use real distance (not row rank), so rotated or off-grid tables keep links. Original:: adjacent seats in a row (across tables too), and seats in adjacent rows within SEAT_W*0.75 horizontally. */
export function neighbours(tables: Table[]): Map<SeatRef, SeatRef[]> {
  const grid = gridOf(tables);
  const tById = new Map(tables.map((t) => [t.id, t]));
  const items = [...grid.entries()].map(([r, c]) => {
    const p = seatPoint(tById.get(c.tableId)!, c.seat);
    return { r, c, x: p.x, y: p.y };
  });
  const sets = new Map<SeatRef, Set<SeatRef>>(items.map((a) => [a.r, new Set<SeatRef>()]));
  const link = (a: SeatRef, b: SeatRef) => { sets.get(a)!.add(b); sets.get(b)!.add(a); };
  for (let a = 0; a < items.length; a++) {
    for (let b = a + 1; b < items.length; b++) {
      const p = items[a], q = items[b];
      const dr = Math.abs(p.c.row - q.c.row);
      if (dr === 0 && Math.abs(p.c.col - q.c.col) === 1) link(p.r, q.r);
      else if (dr !== 0 && Math.abs(p.y - q.y) <= SEAT_H + ROW_GAP + FRONT_TOL && Math.abs(p.x - q.x) <= SEAT_W * 0.75) link(p.r, q.r);
    }
  }
  return new Map([...sets].map(([k, v]) => [k, [...v]]));
}
