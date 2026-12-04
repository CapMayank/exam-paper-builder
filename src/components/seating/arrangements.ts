import { defaultOptions } from "@/lib/seating/generate";
import { sameTime } from "@/lib/seating/sameTime";
import { expandClass } from "@/lib/seating/rolls";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import type { Assignment, ClassRange, ClassPlacement, GenOptions, GenResult, KeepApart, Pin, Room, Roll } from "@/lib/seating/types";
import { roomSeatCount } from "./roomEdit";

/** A generated result that is not saved yet. Kept in page state per arrangement. */
export type Draft = { options: GenOptions; seats: Assignment; relaxed: string[]; unseated: Roll[]; basedOn: number | null; signature: string };

export const toDraft = (options: GenOptions, r: GenResult, basedOn: number | null, signature: string): Draft => ({
  options, seats: r.seats, relaxed: r.relaxed, unseated: r.unseated, basedOn, signature,
});

/** Stable text of everything a generation depends on. A draft whose signature differs from the current one is stale. */
export function inputSignature(i: { classes: string[]; ranges: ClassRange[]; rooms: Room[]; pins: Pin[]; keepApart: KeepApart[]; options: GenOptions }): string {
  return JSON.stringify([
    i.classes,
    i.ranges.map((c) => [c.className, c.from, c.to, c.excluded, c.extra]),
    i.rooms.map((r) => [r.id, r.boardSide, r.layout]),
    i.pins.map((p) => [p.roll, p.roomId, p.seat]),
    i.keepApart,
    i.options,
  ]);
}

/** The arrangement's rooms, in the order picked. Rooms that no longer exist are dropped. */
export const arrangementRooms = (arr: ArrangementView, rooms: Room[]): Room[] =>
  arr.roomIds.map((id) => rooms.find((r) => r.id === id)).filter((r): r is Room => !!r);

export const classRanges = (arr: ArrangementView, enrolment: ClassRange[]): ClassRange[] =>
  enrolment.filter((c) => arr.classes.includes(c.className));

export function studentCount(classes: ClassRange[]): number {
  return classes.reduce((n, c) => {
    try {
      return n + expandClass(c).length;
    } catch {
      return n;
    }
  }, 0);
}

export const seatCount = (rooms: Room[]) => rooms.reduce((n, r) => n + roomSeatCount(r.layout.tables), 0);

/** Classes of the arrangement's date-sheet block that it lacks, and classes it has that the block does not. */
export function blockDifference(arr: ArrangementView, view: SeatingView): { missing: string[]; extra: string[] } | null {
  const block = arr.blockId ? view.blocks.find((b) => b.id === arr.blockId) : null;
  if (!block) return null;
  const missing = block.classes.filter((c) => !arr.classes.includes(c));
  const extra = arr.classes.filter((c) => !block.classes.includes(c));
  return missing.length || extra.length ? { missing, extra } : null;
}

/** Rooms already used by another arrangement at the same time, with that arrangement's name. */
export function takenRooms(arr: ArrangementView, view: SeatingView): Map<string, string> {
  const out = new Map<string, string>();
  for (const o of view.arrangements) {
    if (o.id === arr.id || !sameTime(arr, o, view.blocks)) continue;
    for (const r of o.roomIds) if (!out.has(r)) out.set(r, o.name);
  }
  return out;
}

/** Make roomOrder, placement and pairing agree with the arrangement's current classes and rooms. */
export function normalizeOptions(opts: GenOptions, classes: string[], roomIds: string[]): GenOptions {
  const roomOrder = [...roomIds]; // the arrangement's visible room order is the single source of truth
  const placement: Record<string, ClassPlacement> = {};
  for (const c of classes) {
    const p = opts.placement[c];
    placement[c] = p ? { mode: p.mode, roomIds: p.roomIds.filter((r) => roomIds.includes(r)) } : { mode: "inOrder", roomIds: [] };
  }
  // never more lanes than the mixing cards offer for this many classes (2 is always allowed)
  const lanes = Math.min(opts.lanes, Math.max(2, Math.min(4, classes.length))) as GenOptions["lanes"];
  const kept = opts.pairing === "auto" ? "auto" : opts.pairing.map((q) => q.filter((c) => classes.includes(c)));
  const pairing = kept !== "auto" && lanes !== opts.lanes ? resizeQueues(kept, lanes) : kept;
  return {
    ...opts,
    lanes,
    placement,
    roomOrder,
    pairing,
    startClass: opts.startClass && classes.includes(opts.startClass) ? opts.startClass : null,
    roomRules: Object.fromEntries(Object.entries(opts.roomRules).filter(([id]) => roomIds.includes(id))),
  };
}

/** Last used options: the current revision's, else the defaults. */
export function lastOptions(arr: ArrangementView): GenOptions {
  const cur = arr.revisions.find((r) => r.id === arr.currentRevisionId) ?? arr.revisions[arr.revisions.length - 1];
  const base = cur && cur.options && cur.options.order ? cur.options : defaultOptions(arr.classes, arr.roomIds);
  return normalizeOptions(base, arr.classes, arr.roomIds);
}

/** Manual pairing editor: one queue per lane, padded to `lanes`, classes not listed shown in the last "unplaced" list. */
export function manualQueues(pairing: GenOptions["pairing"], lanes: number): string[][] {
  const q = pairing === "auto" ? [] : pairing.map((x) => [...x]);
  while (q.length < lanes) q.push([]);
  return q.slice(0, lanes);
}

/** Move a class into `lane` (at the end), removing it from every other queue. */
export function moveToLane(queues: string[][], cls: string, lane: number): string[][] {
  return queues.map((q, i) => {
    const rest = q.filter((c) => c !== cls);
    return i === lane ? [...rest, cls] : rest;
  });
}

/** Seats per class, for the legend. */
export function classCounts(classes: ClassRange[], rooms: Room[], seats: Assignment): Record<string, number> {
  const owner = new Map<Roll, string>();
  for (const c of classes) {
    try {
      for (const r of expandClass(c)) owner.set(r, c.className);
    } catch {
      /* invalid range: skip */
    }
  }
  const out: Record<string, number> = Object.fromEntries(classes.map((c) => [c.className, 0]));
  for (const r of rooms) for (const roll of Object.values(seats[r.id] ?? {})) {
    const c = owner.get(roll);
    if (c) out[c]++;
  }
  return out;
}

export function ownerOfRoll(classes: ClassRange[]): Map<Roll, string> {
  const m = new Map<Roll, string>();
  for (const c of classes) {
    try {
      for (const r of expandClass(c)) m.set(r, c.className);
    } catch {
      /* skip */
    }
  }
  return m;
}

/** Deal classes across `lanes` queues in order: the starting point when switching to manual pairing. */
export const dealQueues = (classes: string[], lanes: number): string[][] => {
  const q = manualQueues("auto", lanes);
  classes.forEach((c, i) => q[i % lanes].push(c));
  return q;
};

/** Change the lane count; classes of removed lanes go to the end of the last remaining one. */
export function resizeQueues(queues: string[][], lanes: number): string[][] {
  const kept = queues.slice(0, lanes).map((q) => [...q]);
  while (kept.length < lanes) kept.push([]);
  for (const q of queues.slice(lanes)) kept[lanes - 1].push(...q);
  return kept;
}

/** Swap item i with its neighbour (d = -1 up, +1 down). */
export function shift<T>(list: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Unsaved work on an arrangement, kept in page state: the form options and the generated draft. */
export type Work = { options: GenOptions; draft: Draft | null };
