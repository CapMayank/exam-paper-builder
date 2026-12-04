import { buildRows, ROW_GAP, SEAT_H, SEAT_W, TABLE_GAP_X, usableSeats } from "@/lib/seating/geometry";
import type { RoomLayout, RowSpec, Table } from "@/lib/seating/types";

export const MAX_SEATS = 6;
export const GRID = 10;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n) || lo));
export const snap = (n: number) => Math.round(n / GRID) * GRID;

/** Seats that count for the exam: blocked seats removed, capped at each table's exam seats. */
export const roomSeatCount = (tables: Table[]): number => tables.reduce((s, t) => s + usableSeats(t).length, 0);

export const tableSize = (t: Table) => (t.rot === 90 ? { w: SEAT_W, h: t.seats * SEAT_H } : { w: t.seats * SEAT_W, h: SEAT_H });

export type Bounds = { minX: number; minY: number; maxX: number; maxY: number };
export function tableBounds(tables: Table[]): Bounds {
  if (!tables.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  let b: Bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const t of tables) {
    const { w, h } = tableSize(t);
    b = { minX: Math.min(b.minX, t.x), minY: Math.min(b.minY, t.y), maxX: Math.max(b.maxX, t.x + w), maxY: Math.max(b.maxY, t.y + h) };
  }
  return b;
}

export type Box = { x: number; y: number; w: number; h: number };
const PAD = 70;
/** The SVG viewBox for a room: all tables plus room for the walls and labels; free mode adds a roomy drag area. */
export function canvasBox(tables: Table[], free: boolean): Box {
  const b = tableBounds(tables);
  const x = Math.min(0, b.minX) - PAD;
  const y = Math.min(0, b.minY) - PAD;
  const w = Math.max(b.maxX + PAD - x, free ? 800 : 320);
  const h = Math.max(b.maxY + PAD - y, free ? 480 : 200);
  return { x, y, w, h };
}

export const newTableId = (tables: Table[]): string => {
  // max + 1, never a freed id: arrangement pins are keyed by table id
  let max = 0;
  for (const t of tables) {
    const m = /^t(\d+)$/.exec(t.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `t${max + 1}`;
};

export const splitSeatRef = (ref: string): { tableId: string; seat: number } => {
  const i = ref.lastIndexOf(":");
  return { tableId: ref.slice(0, i), seat: Number(ref.slice(i + 1)) };
};

/** Click on a seat: used <-> blocked. */
export function toggleBlocked(tables: Table[], ref: string): Table[] {
  const { tableId, seat } = splitSeatRef(ref);
  return tables.map((t) => {
    if (t.id !== tableId) return t;
    const blocked = t.blocked.includes(seat) ? t.blocked.filter((s) => s !== seat) : [...t.blocked, seat].sort((a, b) => a - b);
    return { ...t, blocked };
  });
}

export const rotateTable = (tables: Table[], id: string): Table[] => tables.map((t) => (t.id === id ? { ...t, rot: t.rot === 90 ? 0 : 90 } : t));

export function addFreeTable(tables: Table[], at: { x: number; y: number }, seats = 3): Table[] {
  return [...tables, { id: newTableId(tables), x: Math.max(0, snap(at.x)), y: Math.max(0, snap(at.y)), rot: 0, seats, examSeats: seats, blocked: [] }];
}

export const removeFreeTable = (tables: Table[], id: string): Table[] => tables.filter((t) => t.id !== id);

// ---- one-canvas editing: every table is placed by x/y, ids never come from position ----

const shift = (tables: Table[], dx: number, dy: number): Table[] => (dx || dy ? tables.map((t) => ({ ...t, x: t.x + dx, y: t.y + dy })) : tables);

/** Seat index under a point (room coordinates) of a table, clamped to the table. */
export function seatIndexAt(t: Table, p: { x: number; y: number }): number {
  const i = Math.floor(t.rot === 90 ? (p.y - t.y) / SEAT_H : (p.x - t.x) / SEAT_W);
  return Math.min(t.seats - 1, Math.max(0, i));
}

/**
 * A new row of `count` tables behind the last row, centred on the tables already there.
 * Existing tables keep their ids and positions, except that everything moves right together
 * when the new row is wider than the room so far.
 */
export function addRowOfTables(tables: Table[], count: number, seats: number, examSeats = seats): Table[] {
  const n = clamp(count, 1, 8);
  const s = clamp(seats, 1, MAX_SEATS);
  const e = clamp(examSeats, 0, s);
  const width = n * s * SEAT_W + (n - 1) * TABLE_GAP_X;
  const b = tableBounds(tables);
  const y = tables.length ? snap(b.maxY + ROW_GAP) : 0;
  const x0 = tables.length ? snap((b.minX + b.maxX) / 2 - width / 2) : 0;
  const dx = Math.max(0, -x0);
  const base = shift(tables, dx, 0);
  const out = [...base];
  for (let i = 0; i < n; i++) {
    out.push({ id: newTableId(out), x: Math.max(0, x0) + i * (s * SEAT_W + TABLE_GAP_X), y, rot: 0, seats: s, examSeats: e, blocked: [] });
  }
  return out;
}

/**
 * A small table (1 or 2 seats) centred in front of the first row. If that needs room above
 * y = 0 the whole room moves down together, so relative positions and ids are untouched.
 */
export function addFrontTable(tables: Table[], seats: 1 | 2 = 2): Table[] {
  const t0 = { seats, examSeats: seats, blocked: [] as number[], rot: 0 as const };
  if (!tables.length) return [{ id: "t1", x: 0, y: 0, ...t0 }];
  const b = tableBounds(tables);
  const w = seats * SEAT_W;
  const x = Math.max(0, snap((b.minX + b.maxX) / 2 - w / 2));
  const y = snap(b.minY - SEAT_H - ROW_GAP);
  const dy = Math.max(0, -y);
  const base = shift(tables, 0, dy);
  return [...base, { id: newTableId(base), x, y: Math.max(0, y), ...t0 }];
}

const overlaps = (a: Table, b: Table) => {
  const p = tableSize(a);
  const q = tableSize(b);
  return a.x < b.x + q.w && b.x < a.x + p.w && a.y < b.y + q.h && b.y < a.y + p.h;
};

/** A copy of a table (blocked seats too) beside it, or below it when the space beside is taken. */
export function duplicateTable(tables: Table[], id: string): Table[] {
  const t = tables.find((x) => x.id === id);
  if (!t) return tables;
  const { w, h } = tableSize(t);
  const copy = { ...t, id: newTableId(tables), blocked: [...t.blocked] };
  const beside = { ...copy, x: snap(t.x + w + TABLE_GAP_X) };
  const below = { ...copy, y: snap(t.y + h + ROW_GAP) };
  const free = (c: Table) => !tables.some((o) => overlaps(c, o));
  return [...tables, free(beside) ? beside : below];
}

/** Change seats and students per table; blocked seats past the new size are dropped. */
export function setTableSeats(tables: Table[], id: string, seats: number, examSeats: number): Table[] {
  const s = clamp(seats, 1, MAX_SEATS);
  const e = clamp(examSeats, 0, s);
  return tables.map((t) => (t.id === id ? { ...t, seats: s, examSeats: e, blocked: t.blocked.filter((b) => b < s) } : t));
}

/**
 * Tidy up: tables whose tops are within half a seat of each other share one row y, and
 * everything lands on the 10 px grid. Ids, seats and blocked seats are untouched.
 */
export function tidyUp(tables: Table[]): Table[] {
  const order = tables.map((_, i) => i).sort((a, b) => tables[a].y - tables[b].y);
  const rowY = new Map<number, number>();
  let group: number[] = [];
  const close = () => {
    if (!group.length) return;
    const y = snap(group.reduce((sum, i) => sum + tables[i].y, 0) / group.length);
    for (const i of group) rowY.set(i, y);
    group = [];
  };
  for (const i of order) {
    if (group.length && tables[i].y - tables[group[0]].y > SEAT_H / 2) close();
    group.push(i);
  }
  close();
  return tables.map((t, i) => ({ ...t, x: Math.max(0, snap(t.x)), y: Math.max(0, rowY.get(i) ?? snap(t.y)) }));
}

// ---- rows mode: edits on RowSpec[], then buildRows() lays them out ----

export function fillRows(rows: number, tablesPerRow: number, seats: number, examSeats: number): RowSpec[] {
  const s = clamp(seats, 1, MAX_SEATS);
  const e = clamp(examSeats, 0, s);
  const r = clamp(rows, 0, 40);
  const n = clamp(tablesPerRow, 0, 30);
  return Array.from({ length: r }, () => ({ tables: Array.from({ length: n }, () => ({ seats: s, examSeats: e })) }));
}

export function changeTableCount(rows: RowSpec[], ri: number, delta: 1 | -1): RowSpec[] {
  return rows.map((r, i) => {
    if (i !== ri) return r;
    if (delta < 0) return { tables: r.tables.slice(0, -1) };
    const last = r.tables[r.tables.length - 1] ?? { seats: 3, examSeats: 3 };
    return { tables: [...r.tables, { ...last }] };
  });
}

export function moveRow(rows: RowSpec[], from: number, to: number): RowSpec[] {
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return rows;
  const next = rows.slice();
  const [r] = next.splice(from, 1);
  next.splice(to, 0, r);
  return next;
}

export const addRow = (rows: RowSpec[]): RowSpec[] => [...rows, { tables: [] }];
export const removeRow = (rows: RowSpec[], ri: number): RowSpec[] => rows.filter((_, i) => i !== ri);

export function patchTable(rows: RowSpec[], ri: number, ti: number, patch: { seats?: number; examSeats?: number }): RowSpec[] {
  return rows.map((r, i) =>
    i !== ri
      ? r
      : {
          tables: r.tables.map((t, j) => {
            if (j !== ti) return t;
            const seats = clamp(patch.seats ?? t.seats, 1, MAX_SEATS);
            const examSeats = clamp(patch.examSeats ?? t.examSeats ?? t.seats, 0, seats);
            return { seats, examSeats };
          }),
        },
  );
}

export const removeRowTable = (rows: RowSpec[], ri: number, ti: number): RowSpec[] =>
  rows.map((r, i) => (i === ri ? { tables: r.tables.filter((_, j) => j !== ti) } : r));

/** A small (1 to 2 seat) table gets its own short front row (centred by buildRows), before the existing rows. */
export function addSmallTable(rows: RowSpec[], seats: 1 | 2 = 2): RowSpec[] {
  return [{ tables: [{ seats, examSeats: seats }] }, ...rows];
}

/** Lay the rows out, keeping ids and blocked seats by position; blocked seats past a shrunk table are dropped. */
export function applyRows(rows: RowSpec[], prev: Table[]): Table[] {
  return buildRows(rows, prev).map((t) => ({ ...t, blocked: t.blocked.filter((b) => b < t.seats) }));
}

/** True when the tables no longer match what the rows would produce (moved, rotated, added or removed by hand). */
export function isCustomLayout(layout: RoomLayout): boolean {
  const built = buildRows(layout.rows, layout.tables);
  if (built.length !== layout.tables.length) return layout.tables.length > 0 || built.length > 0;
  return built.some((b, i) => {
    const t = layout.tables[i];
    return b.x !== t.x || b.y !== t.y || t.rot !== 0 || b.seats !== t.seats;
  });
}

export const totalRowTables = (rows: RowSpec[]) => rows.reduce((n, r) => n + r.tables.length, 0);

/** tableId -> [row, index in row] for tables laid out by rows (null when the tables no longer match the rows). */
export function rowPosition(layout: RoomLayout, tableId: string): [number, number] | null {
  if (layout.tables.length !== totalRowTables(layout.rows)) return null;
  let k = layout.tables.findIndex((t) => t.id === tableId);
  if (k < 0) return null;
  for (let ri = 0; ri < layout.rows.length; ri++) {
    if (k < layout.rows[ri].tables.length) return [ri, k];
    k -= layout.rows[ri].tables.length;
  }
  return null;
}
