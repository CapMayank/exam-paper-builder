import { compareRoll, expandClass } from "./rolls";
import type { Assignment, ClassRange, Room, Roll } from "./types";

/** `list` is set when the rolls are scattered (shuffled over the rooms): every roll here, short runs joined, e.g. "603, 611–612, 640". */
export type RangeRow = { className: string; roomId: string; roomName: string; from: Roll; to: Roll; count: number; except: Roll[]; also: Roll[]; list?: string };

const mainText = (r: Pick<RangeRow, "from" | "to" | "except" | "also">): string => {
  let s = r.from === r.to ? r.from : `${r.from}–${r.to}`;
  if (r.except.length) s += ` (except ${r.except.join(", ")})`;
  if (r.also.length) s += ` · also ${r.also.join(", ")}`;
  return s;
};

/**
 * Main run = the longest stretch of the class's rolls (in class order) seated in the room.
 * A hole is bridged (so those rolls become exceptions) when it is no longer than the
 * stretches on either side of it. Ties go to the earliest run.
 */
function rowFor(c: ClassRange, order: Roll[], room: Room, seats: Assignment): RangeRow | null {
  const here = new Set(Object.values(seats[room.id] ?? {}));
  const idx: number[] = [];
  order.forEach((r, i) => { if (here.has(r)) idx.push(i); });
  if (!idx.length) return null;

  // consecutive segments
  const segs: { start: number; end: number; n: number }[] = [];
  for (const i of idx) {
    const last = segs[segs.length - 1];
    if (last && i === last.end + 1) { last.end = i; last.n++; } else segs.push({ start: i, end: i, n: 1 });
  }
  // bridge small holes
  const runs: { start: number; end: number; n: number; lastSeg: number }[] = [];
  for (const s of segs) {
    const cur = runs[runs.length - 1];
    if (cur && s.start - cur.end - 1 <= Math.min(cur.lastSeg, s.n)) {
      cur.end = s.end; cur.n += s.n; cur.lastSeg = s.n;
    } else runs.push({ start: s.start, end: s.end, n: s.n, lastSeg: s.n });
  }
  let best = runs[0];
  for (const r of runs) if (r.n > best.n) best = r;

  const except = order.slice(best.start, best.end + 1).filter((r) => !here.has(r));
  const also = idx.filter((i) => i < best.start || i > best.end).map((i) => order[i]);
  const row: RangeRow = {
    className: c.className, roomId: room.id, roomName: room.name,
    from: order[best.start], to: order[best.end], count: idx.length, except, also,
  };
  // Scattered rolls (e.g. 603, 611, 640): more exceptions than half the rolls here, so list them instead.
  const list = segs.map((g) => (g.n === 1 ? order[g.start] : g.n === 2 ? `${order[g.start]}, ${order[g.end]}` : `${order[g.start]}–${order[g.end]}`)).join(", ");
  if (except.length + also.length > idx.length / 2) {
    return { ...row, from: order[idx[0]], to: order[idx[idx.length - 1]], except: [], also: [], list };
  }
  return row;
}

function rows(classes: ClassRange[], rooms: Room[], seats: Assignment, by: "class" | "room"): RangeRow[] {
  const orders = classes.map((c) => expandClass(c));
  const out: RangeRow[] = [];
  const outer = by === "class" ? classes.length : rooms.length;
  const inner = by === "class" ? rooms.length : classes.length;
  for (let a = 0; a < outer; a++) {
    for (let b = 0; b < inner; b++) {
      const ci = by === "class" ? a : b, ri = by === "class" ? b : a;
      const row = rowFor(classes[ci], orders[ci], rooms[ri], seats);
      if (row) out.push(row);
    }
  }
  return out;
}

export const classWise = (classes: ClassRange[], rooms: Room[], seats: Assignment): RangeRow[] => {
  const idx = new Map(classes.map((c, i) => [c.className, i]));
  return rows(classes, rooms, seats, "class").sort((a, b) => idx.get(a.className)! - idx.get(b.className)! || compareRoll(a.from, b.from));
};
export const roomWise = (classes: ClassRange[], rooms: Room[], seats: Assignment): RangeRow[] => rows(classes, rooms, seats, "room");

export function absenteeGroups(classes: ClassRange[], rooms: Room[], seats: Assignment) {
  const orders = classes.map((c) => new Set(expandClass(c)));
  const out: { roomId: string; roomName: string; groups: { className: string; rolls: Roll[] }[]; total: number }[] = [];
  for (const room of rooms) {
    const here = Object.values(seats[room.id] ?? {});
    const groups = classes
      .map((c, i) => ({ className: c.className, rolls: here.filter((r) => orders[i].has(r)).sort(compareRoll) }))
      .filter((g) => g.rolls.length);
    const total = groups.reduce((n, g) => n + g.rolls.length, 0);
    if (total) out.push({ roomId: room.id, roomName: room.name, groups, total });
  }
  return out;
}

export function formatRange(r: RangeRow): string {
  return r.list ?? mainText(r);
}
