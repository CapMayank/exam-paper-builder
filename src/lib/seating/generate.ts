import { neighbours, seatPoint, usableSeats } from "./geometry";
import { laneOf } from "./pattern";
import { validPins } from "./pins";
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
  // Auto pairing: split the classes over the lanes as evenly as possible, so every lane runs out at about the
  // same time (a lane with more students than seats leaves its last class alone at the end, unseated).
  // Small cases are searched exhaustively; the first class stays in lane 0. Larger cases fall back to greedy.
  const L = options.lanes;
  if (options.pairing === "auto" && rest.length > 1 && L ** (rest.length - 1) <= 200_000) {
    const base = queues.map(load);
    const sz = rest.map((c) => size.get(c) ?? 0);
    const pick = new Array<number>(rest.length).fill(0);
    let best: number[] | null = null;
    let bestKey: [number, number] = [Infinity, Infinity];
    const loads = [...base];
    loads[0] += sz[0];
    const walk = (i: number) => {
      if (i === rest.length) {
        const key: [number, number] = [Math.max(...loads), loads.reduce((n, x) => n + x * x, 0)];
        if (key[0] < bestKey[0] || (key[0] === bestKey[0] && key[1] < bestKey[1])) { bestKey = key; best = [...pick]; }
        return;
      }
      for (let l = 0; l < L; l++) {
        loads[l] += sz[i];
        if (loads[l] < bestKey[0] || (loads[l] === bestKey[0])) { pick[i] = l; walk(i + 1); }
        loads[l] -= sz[i];
      }
    };
    walk(1);
    if (best) {
      const chosen: number[] = best;
      rest.forEach((c, i) => queues[chosen[i]].push(c));
      return queues;
    }
  }
  for (const c of rest) lightest().push(c);
  return queues;
}

/**
 * Seat everyone, using as few rooms at the end of the fill order as possible: when the other rooms have enough
 * seats, the last room is left out and its students go to the free seats of the rooms before it (it is tried
 * again with the next room, and so on). A room is only left out when nobody ends up without a seat and no extra
 * same-class neighbours or unresolved keep-apart pairs are needed; rooms with a pinned student are always used.
 */
export function generate(input: Input): GenResult {
  // the lane split depends only on the classes, not on the rooms, so it is worked out once and reused below
  const memo: { queues?: string[][] } = {};
  const base = generateIn(input, memo);
  if (base.unseated.length) return base;
  const { classes, rooms, options } = input;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const order = options.roomOrder.filter((id, i, all) => byId.has(id) && !options.roomRules[id]?.skip && all.indexOf(id) === i);
  const capacity = (id: string) => {
    const n = byId.get(id)!.layout.tables.reduce((k, t) => k + usableSeats(t).length, 0);
    const max = options.roomRules[id]?.maxSeats;
    return max == null ? n : Math.min(n, max);
  };
  const students = classes.reduce((n, c) => n + expandClass(c).length, 0);
  const pinnedRooms = new Set(input.pins.map((p) => p.roomId));
  // leaving a room out must not cost anything the teacher asked for: same-class neighbours or keep-apart pairs
  const cost = (r: GenResult) => r.relaxed.filter((m) => m.startsWith("Same-class") || m.startsWith("Keep-apart")).length;
  let best = base;
  for (let k = 1; k < order.length; k++) {
    const keep = order.slice(0, order.length - k);
    const drop = order.slice(order.length - k);
    if (drop.some((id) => pinnedRooms.has(id))) break;
    if (keep.reduce((n, id) => n + capacity(id), 0) < students) break;
    const r = generateIn({ ...input, options: { ...options, roomOrder: [...keep, ...options.roomOrder.filter((id) => options.roomRules[id]?.skip)] } }, memo);
    if (r.unseated.length || cost(r) > cost(base)) break;
    const names = drop.map((id) => byId.get(id)!.name);
    best = { ...r, relaxed: [...r.relaxed, `${names.join(", ")} ${names.length === 1 ? "is" : "are"} not needed: everyone fits in the other rooms`] };
  }
  return best;
}

function generateIn(input: Input, memo: { queues?: string[][] } = {}): GenResult {
  const { classes, rooms, options, keepApart } = input;
  const seats: Assignment = {};
  const relaxed: string[] = [];
  const byId = new Map(rooms.map((r) => [r.id, r]));

  // Rolls per class (pinned rolls are placed first and left out of the runs).
  const pinned = new Set<Roll>();
  const { valid: pins, dropped } = validPins(rooms, classes, input.pins);
  for (const d of dropped) relaxed.push(`Pin for roll ${d.pin.roll} ignored: ${d.why}`);
  for (const p of pins) {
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
  const queues = (memo.queues ??= buildQueues(input, size, first));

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
  const tableOf = (s: SeatRef) => s.slice(0, s.lastIndexOf(":"));
  // occ (onePerTable only): seat -> class from a tentative uncapped fill of this room. A table is "mixed" when
  // it holds another class there; only single-class tables are capped at one student of that class.
  const take = (ctx: RoomCtx, c: string, from: SeatRef[], n: number, occ?: Map<SeatRef, string>): SeatRef[] => {
    const o = orderOf(c);
    const room = seats[ctx.room.id];
    let order = walkSeats(ctx.tables, from.filter((s) => ctx.avail.has(s)), o);
    if (occ) {
      const mixed = (t: string) => [...occ].some(([s, k]) => tableOf(s) === t && k !== c);
      const mine = new Set(Object.keys(room).filter((s) => rollClass.get(room[s]) === c).map(tableOf));
      const picked: SeatRef[] = [];
      for (const s of order) {
        const t = tableOf(s);
        if (picked.length >= n) break;
        if (mine.has(t) && !mixed(t)) continue;
        picked.push(s);
        mine.add(t);
      }
      order = picked;
    }
    const picked = order.slice(0, n);
    const left = rolls.get(c)!;
    for (const s of picked) put(ctx, s, left.shift()!);
    return picked;
  };

  // Fill each lane: classes in queue order, each taking its quota from the lane's free seats.
  /**
   * Spread classes: instead of each class taking a block of tables one after another, the seats of the lane are
   * dealt out so every class's students are spread over the room. Returns false (and does nothing) when the lane holds a class filled in order.
   */
  const spreadLane = (ctx: RoomCtx, ri: number, lane: number, queue: string[], occ?: Map<SeatRef, string>): boolean => {
    if (queue.some((c) => options.placement[c]?.mode !== "spread")) return false;
    const free = walkSeats(ctx.tables, ctx.laneSeats[lane].filter((s) => ctx.avail.has(s)), options.order);
    // Fill the lane's seats in this room completely (no empty seats in the middle of the plan): the lane's classes
    // share them in proportion to the students each still has, so every class still reaches every room and the
    // empty seats collect in the last room(s).
    const eligible = queue.filter((c) => rolls.get(c)!.length && allowedIn(c, ctx));
    const laneLeft = eligible.reduce((n, c) => n + rolls.get(c)!.length, 0);
    const fill = Math.min(free.length, laneLeft);
    const want = new Map<string, number>();
    if (fill) {
      const exact = eligible.map((c) => (fill * rolls.get(c)!.length) / laneLeft);
      const base = exact.map(Math.floor);
      let spare = fill - base.reduce((n, x) => n + x, 0);
      const byRemainder = eligible.map((_, i) => i).sort((a, b) => exact[b] - base[b] - (exact[a] - base[a]) || a - b);
      for (const i of byRemainder) { if (!spare) break; base[i]++; spare--; }
      eligible.forEach((c, i) => { if (base[i] > 0) want.set(c, base[i]); });
    }
    const total = [...want.values()].reduce((n, x) => n + x, 0);
    if (!total) return true;
    // the first seats along the walk (any empty ones end up at the back), dealt to the classes in turn so each
    // class is spread over the room instead of sitting on tables one after another
    const slots = free.slice(0, total);
    const got = new Map<string, SeatRef[]>([...want.keys()].map((c) => [c, []]));
    slots.forEach((s, j) => {
      let best = "", score = -Infinity;
      for (const [c, q] of want) {
        if (got.get(c)!.length >= q) continue;
        const d = (q * (j + 1)) / total - got.get(c)!.length;
        if (d > score + 1e-9) { best = c; score = d; }
      }
      got.get(best)!.push(s);
    });
    for (const [c, q] of want) {
      const n = take(ctx, c, got.get(c)!, q, occ).length;
      // a seat refused (one per table) is made up from the lane's other free seats
      if (n < q) take(ctx, c, ctx.laneSeats[lane].filter((s) => ctx.avail.has(s)), q - n, occ);
    }
    return true;
  };

  const fillRoom = (ctx: RoomCtx, ri: number, occ?: Map<SeatRef, string>) => {
    queues.forEach((queue, lane) => {
      if (spreadLane(ctx, ri, lane, queue, occ)) return;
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
        take(ctx, c, free, Math.min(quota, left), occ);
      }
    });
  };
  ctxs.forEach((ctx, ri) => {
    if (options.leftover !== "onePerTable") return fillRoom(ctx, ri);
    // Tentative uncapped pass to learn which tables are shared, then undo it and fill for real.
    const saved = { rolls: new Map([...rolls].map(([c, r]) => [c, [...r]])), avail: new Set(ctx.avail), seats: { ...seats[ctx.room.id] } };
    fillRoom(ctx, ri);
    const occ = new Map<SeatRef, string>();
    for (const [s, r] of Object.entries(seats[ctx.room.id])) occ.set(s, rollClass.get(r) ?? `#${r}`);
    for (const [c, r] of saved.rolls) rolls.set(c, r);
    ctx.avail = saved.avail;
    seats[ctx.room.id] = saved.seats;
    fillRoom(ctx, ri, occ);
  });

  // Overflow: each lane takes a fixed share of seats, so when classes split unevenly over the lanes some
  // students are left over while other lanes still have free seats. Seat them wherever no neighbour is
  // from their own class.
  for (const ctx of ctxs) {
    if (!ctx.avail.size) continue;
    const nb = neighbours(ctx.tables);
    const room = seats[ctx.room.id];
    const moved: string[] = [];
    for (const c of queues.flat()) {
      const left = rolls.get(c)!;
      if (!left.length || !allowedIn(c, ctx)) continue;
      let n = 0;
      for (const s of walkSeats(ctx.tables, [...ctx.avail], orderOf(c))) {
        if (!left.length) break;
        if ((nb.get(s) ?? []).some((x) => room[x] && rollClass.get(room[x]) === c)) continue;
        if (options.leftover === "onePerTable" && Object.keys(room).some((x) => tableOf(x) === tableOf(s) && rollClass.get(room[x]) === c)) continue;
        put(ctx, s, left.shift()!);
        n++;
      }
      if (n) moved.push(c);
    }
    if (moved.length) relaxed.push(`To seat everyone, some students of ${moved.join(", ")} in ${ctx.room.name} sit outside their usual column`);
  }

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

  if (options.mix != null) mixRooms(ctxs.map((x) => x.room.id), seats, rollClass, pinned, options);
  resolveKeepApart(ctxs, seats, classes, pinned, keepApart, relaxed);

  const unseated = queues.flat().flatMap((c) => rolls.get(c)!);
  const freeLeft = ctxs.reduce((n, x) => n + x.avail.size, 0);
  if (unseated.length && freeLeft) {
    relaxed.push(`${unseated.length} ${unseated.length === 1 ? "student has" : "students have"} no seat although ${freeLeft} ${freeLeft === 1 ? "seat is" : "seats are"} empty: the free seats are next to their own class. Try mixing fewer classes per bench, or allow same-class neighbours in More choices.`);
  }
  return { seats, unseated, relaxed };
}

/** Small seeded generator (mulberry32), so the same seed always gives the same seating. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cross-room shuffle. Every seat keeps its class (so mixing, neighbours and counts do not change); for each class
 * that is spread over the rooms, its unbroken runs of rolls go to the rooms in a seeded random order, each class
 * differently (a room gets e.g. 601 to 605 on one shuffle, 630 to 634 on the next).
 * Inside a room the seat that held the lowest roll gets the lowest roll again, so the walk order stays.
 * Classes filled "in order" and pinned rolls are left alone. A pinned roll also ends a run: the rolls on either
 * side of it move as two separate runs, so they may land in different rooms.
 */
function mixRooms(roomIds: string[], seats: Assignment, rollClass: Map<Roll, string>, pinned: Set<Roll>, options: GenOptions) {
  const runs = new Map<string, { room: string; seats: SeatRef[]; rolls: Roll[] }[]>();
  for (const room of roomIds) {
    const byClass = new Map<string, [SeatRef, Roll][]>();
    for (const [s, r] of Object.entries(seats[room] ?? {})) {
      const c = rollClass.get(r);
      if (!c || pinned.has(r) || (options.placement[c]?.mode ?? "inOrder") === "inOrder") continue;
      byClass.set(c, [...(byClass.get(c) ?? []), [s, r]]);
    }
    for (const [c, list] of byClass) {
      list.sort((a, b) => compareRoll(a[1], b[1]));
      runs.set(c, [...(runs.get(c) ?? []), { room, seats: list.map((x) => x[0]), rolls: list.map((x) => x[1]) }]);
    }
  }
  for (const [c, list] of [...runs].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (list.length < 2) continue;
    let h = options.mix! >>> 0;
    for (const ch of c) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    const rand = rng(h);
    const shuffled = <T,>(xs: T[]): T[] => {
      const out = [...xs];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    const all = list.flatMap((x) => x.rolls).sort(compareRoll);
    if ({ ...options.order, ...options.classOrder[c] }.descending) all.reverse();
    let k = 0;
    for (const i of shuffled(list.map((_, n) => n))) {
      const run = list[i];
      const mine = all.slice(k, k + run.seats.length).sort(compareRoll);
      k += run.seats.length;
      run.seats.forEach((s, n) => { seats[run.room][s] = mine[n]; });
    }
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
