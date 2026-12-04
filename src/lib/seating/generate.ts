import { neighbours, seatPoint, usableSeats } from "./geometry";
import { laneOf } from "./pattern";
import { compareRoll, expandClass, rollClassMap } from "./rolls";
import { walkSeats } from "./walk";
import type { Assignment, ClassRange, ClassPlacement, GenOptions, GenResult, KeepApart, Pin, Roll, Room, RollOrder, RoomRule, SeatRef, Table } from "./types";

export function defaultOptions(classes: string[], roomIds: string[]): GenOptions {
  return {
    lanes: 2,
    pairing: "auto",
    order: { walk: "col", corner: "frontLeft", descending: false },
    classOrder: {},
    placement: Object.fromEntries(classes.map((c): [string, ClassPlacement] => [c, { mode: "inOrder", roomIds: [] }])),
    roomRules: {},
    roomOrder: [...roomIds],
    leftover: "onePerTable",
    startClass: null,
  };
}

type Input = { classes: ClassRange[]; rooms: Room[]; options: GenOptions; pins: Pin[]; keepApart: KeepApart[] };
type RoomCtx = { room: Room; tables: Table[]; avail: Set<SeatRef>; laneSeats: SeatRef[][] };

const NO_RULE: RoomRule = { allowedClasses: null, maxSeats: null, skip: false };
const FIRST: Pick<RollOrder, "walk" | "corner"> = { walk: "row", corner: "frontLeft" };

/**
 * Auto pairing (deterministic): the start class goes first, the rest follow by student count (largest first;
 * ties: shorter then lower first roll, then name). Each class is dealt into the queue with the fewest
 * students so far (ties: lowest lane number). Manual queues are used as given; unlisted classes join the lightest queue.
 */
function buildQueues(input: Input, size: Map<string, number>, first: Map<string, Roll>): string[][] {
  const { classes, options } = input;
  const names = classes.map((c) => c.className);
  const queues: string[][] = Array.from({ length: options.lanes }, () => []);
  const load = (q: string[]) => q.reduce((n, c) => n + (size.get(c) ?? 0), 0);
  const lightest = () => queues.reduce((b, q) => (load(q) < load(b) ? q : b), queues[0]);
  const placed = new Set<string>();
  if (options.pairing !== "auto") {
    options.pairing.forEach((q, i) => q.forEach((c) => {
      if (names.includes(c) && !placed.has(c)) { placed.add(c); queues[i % options.lanes].push(c); }
    }));
  }
  const rest = names.filter((c) => !placed.has(c)).sort((a, b) =>
    (a === options.startClass ? 0 : 1) - (b === options.startClass ? 0 : 1) ||
    (options.pairing === "auto" ? (size.get(b) ?? 0) - (size.get(a) ?? 0) : 0) ||
    compareRoll(first.get(a) ?? "", first.get(b) ?? "") || a.localeCompare(b));
  for (const c of rest) lightest().push(c);
  return queues;
}

export function generate(input: Input): GenResult {
  const { classes, rooms, options, pins, keepApart } = input;
  const seats: Assignment = {};
  const relaxed: string[] = [];
  const byId = new Map(rooms.map((r) => [r.id, r]));

  // Rolls per class (pinned rolls are placed first and left out of the runs).
  const pinned = new Set<Roll>();
  for (const p of pins) {
    if (!byId.has(p.roomId)) continue;
    (seats[p.roomId] ??= {})[p.seat] = p.roll;
    pinned.add(p.roll);
  }
  const rollClass = rollClassMap(classes);
  const orderOf = (c: string): RollOrder => ({ ...options.order, ...options.classOrder[c] });
  const rolls = new Map<string, Roll[]>();
  for (const c of classes) {
    const r = expandClass(c).filter((x) => !pinned.has(x));
    rolls.set(c.className, orderOf(c.className).descending ? r.reverse() : r);
  }
  const size = new Map([...rolls].map(([c, r]) => [c, r.length]));
  const first = new Map(classes.map((c) => [c.className, expandClass(c)[0]]));
  const queues = buildQueues(input, size, first);

  // Rooms: usable seats minus pinned seats, capped by maxSeats, grouped by lane.
  const ctxs: RoomCtx[] = [];
  for (const id of options.roomOrder) {
    const room = byId.get(id);
    const rule = options.roomRules[id] ?? NO_RULE;
    if (!room || rule.skip || ctxs.some((x) => x.room.id === id)) continue;
    const tables = room.layout.tables;
    seats[id] ??= {};
    let free = tables.flatMap((t) => usableSeats(t).map((i) => `${t.id}:${i}`)).filter((s) => !(s in seats[id]));
    if (rule.maxSeats != null) free = walkSeats(tables, free, FIRST).slice(0, Math.max(0, rule.maxSeats));
    const lane = laneOf(tables, options.lanes);
    const laneSeats: SeatRef[][] = Array.from({ length: options.lanes }, () => []);
    for (const s of free) laneSeats[lane.get(s) ?? 0].push(s);
    ctxs.push({ room, tables, avail: new Set(free), laneSeats });
  }

  const allowedIn = (c: string, ctx: RoomCtx): boolean => {
    const rule = options.roomRules[ctx.room.id] ?? NO_RULE;
    if (rule.allowedClasses && !rule.allowedClasses.includes(c)) return false;
    const pl = options.placement[c];
    return !pl || pl.mode === "inOrder" || !pl.roomIds.length || pl.roomIds.includes(ctx.room.id);
  };
  const put = (ctx: RoomCtx, seat: SeatRef, roll: Roll) => { seats[ctx.room.id][seat] = roll; ctx.avail.delete(seat); };
  const take = (ctx: RoomCtx, c: string, from: SeatRef[], n: number): SeatRef[] => {
    const o = orderOf(c);
    const picked = walkSeats(ctx.tables, from.filter((s) => ctx.avail.has(s)), o).slice(0, n);
    const left = rolls.get(c)!;
    for (const s of picked) put(ctx, s, left.shift()!);
    return picked;
  };

  // Fill each lane: classes in queue order, each taking its quota from the lane's free seats.
  ctxs.forEach((ctx, ri) => {
    queues.forEach((queue, lane) => {
      for (const c of queue) {
        const left = rolls.get(c)!.length;
        const free = ctx.laneSeats[lane].filter((s) => ctx.avail.has(s));
        if (!left || !free.length) continue;
        if (!allowedIn(c, ctx)) continue;
        let quota = free.length;
        if (options.placement[c]?.mode === "spread") {
          const remaining = ctxs.slice(ri).filter((x) => allowedIn(c, x)).reduce((n, x) => n + x.laneSeats[lane].length, 0);
          quota = Math.ceil((left * ctx.laneSeats[lane].length) / Math.max(1, remaining));
        }
        take(ctx, c, free, Math.min(quota, left));
      }
    });
    if (options.leftover === "onePerTable") enforceOnePerTable(ctx, seats[ctx.room.id], rolls, rollClass, pinned, orderOf);
  });

  // Leftovers: onePerTable / gapSeat leave the seats empty; allowSame lets other classes use them.
  if (options.leftover === "allowSame") {
    for (const ctx of ctxs) {
      const used: string[] = [];
      for (const c of queues.flat()) {
        if (!rolls.get(c)!.length || !allowedIn(c, ctx) || !ctx.avail.size) continue;
        if (take(ctx, c, [...ctx.avail], rolls.get(c)!.length).length) used.push(c);
      }
      if (used.length) {
        relaxed.push(used.length === 1
          ? `Same-class neighbours allowed in ${ctx.room.name} (Class ${used[0]}) to seat everyone`
          : `Same-class neighbours allowed in ${ctx.room.name} (Classes ${used.join(", ")}) to seat everyone`);
      }
    }
  }

  resolveKeepApart(ctxs, seats, classes, pinned, keepApart, relaxed);

  const unseated = queues.flat().flatMap((c) => rolls.get(c)!);
  for (const p of pins) if (!byId.has(p.roomId)) unseated.push(p.roll);
  return { seats, unseated, relaxed };
}

/**
 * onePerTable: a table holding only one class may hold at most one of its students (a table shared with
 * another class is fine). Extras are taken off and returned to the front of their class so later rooms (or unseated) get them.
 */
function enforceOnePerTable(
  ctx: RoomCtx, assigned: Record<SeatRef, Roll>, rolls: Map<string, Roll[]>, rollClass: Map<Roll, string>,
  pinned: Set<Roll>, orderOf: (c: string) => RollOrder,
) {
  const byTable = new Map<string, SeatRef[]>();
  for (const s of Object.keys(assigned)) byTable.set(s.slice(0, s.lastIndexOf(":")), [...(byTable.get(s.slice(0, s.lastIndexOf(":"))) ?? []), s]);
  const back = new Map<string, Roll[]>();
  for (const seatsOnTable of byTable.values()) {
    const classesHere = new Set(seatsOnTable.map((s) => rollClass.get(assigned[s]) ?? `#${assigned[s]}`));
    if (classesHere.size !== 1 || seatsOnTable.length < 2) continue;
    const c = rollClass.get(assigned[seatsOnTable[0]]);
    if (!c) continue;
    const movable = walkSeats(ctx.tables, seatsOnTable, orderOf(c)).filter((s) => !pinned.has(assigned[s]));
    const keep = seatsOnTable.length - movable.length >= 1 ? 0 : 1;
    for (const s of movable.slice(keep)) {
      back.set(c, [...(back.get(c) ?? []), assigned[s]]);
      delete assigned[s];
      ctx.avail.add(s);
    }
  }
  for (const [c, r] of back) {
    r.sort(compareRoll);
    if (orderOf(c).descending) r.reverse();
    rolls.get(c)!.unshift(...r);
  }
}

/** Swap a roll of a keep-apart pair with the nearest same-class roll in its room that separates the pair. */
function resolveKeepApart(ctxs: RoomCtx[], seats: Assignment, classes: ClassRange[], pinned: Set<Roll>, pairs: KeepApart[], relaxed: string[]) {
  const cm = rollClassMap(classes);
  const partners = new Map<Roll, Roll[]>();
  for (const [a, b] of pairs) {
    partners.set(a, [...(partners.get(a) ?? []), b]);
    partners.set(b, [...(partners.get(b) ?? []), a]);
  }
  const nbOf = new Map(ctxs.map((c) => [c.room.id, neighbours(c.tables)]));
  const seatOf = (room: string, roll: Roll) => Object.keys(seats[room]).find((s) => seats[room][s] === roll);
  const clashes = (room: string, seat: SeatRef): boolean => {
    const mine = partners.get(seats[room][seat]);
    return !!mine && (nbOf.get(room)!.get(seat) ?? []).some((n) => mine.includes(seats[room][n]));
  };
  const dist = (ctx: RoomCtx, a: SeatRef, b: SeatRef) => {
    const pt = (s: SeatRef) => {
      const i = s.lastIndexOf(":");
      return seatPoint(ctx.tables.find((t) => t.id === s.slice(0, i))!, Number(s.slice(i + 1)));
    };
    const p = pt(a), q = pt(b);
    return (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
  };
  const tryMove = (ctx: RoomCtx, roll: Roll): boolean => {
    const room = ctx.room.id;
    const from = seatOf(room, roll)!;
    const cands = Object.keys(seats[room])
      .filter((s) => s !== from && !pinned.has(seats[room][s]) && cm.get(seats[room][s]) === cm.get(roll))
      .sort((a, b) => dist(ctx, from, a) - dist(ctx, from, b) || a.localeCompare(b));
    for (const to of cands) {
      const other = seats[room][to];
      seats[room][to] = roll; seats[room][from] = other;
      if (!clashes(room, to) && !clashes(room, from)) return true;
      seats[room][to] = other; seats[room][from] = roll;
    }
    return false;
  };
  const adjacent = (room: string, a: Roll, b: Roll) => {
    const sa = seatOf(room, a), sb = seatOf(room, b);
    return !!sa && !!sb && (nbOf.get(room)!.get(sa) ?? []).includes(sb);
  };
  for (const ctx of ctxs) {
    const room = ctx.room.id;
    for (const [a, b] of pairs) {
      if (!adjacent(room, a, b)) continue;
      if (!pinned.has(a) && tryMove(ctx, a)) continue;
      if (!pinned.has(b)) tryMove(ctx, b);
    }
    for (const [a, b] of pairs) {
      if (adjacent(room, a, b)) relaxed.push(`Keep-apart ${a} / ${b} could not be resolved in ${ctx.room.name}`);
    }
  }
}
