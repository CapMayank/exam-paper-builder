import { neighbours, usableSeats } from "./geometry";
import { compareRoll, rollClassMap } from "./rolls";
import { pinProblem } from "./pins";
import type { Assignment, ClassRange, KeepApart, Pin, Problem, Room, Roll, SeatRef } from "./types";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function validSeats(room: Room): Set<SeatRef> {
  const s = new Set<SeatRef>();
  for (const t of room.layout.tables) for (const i of usableSeats(t)) s.add(`${t.id}:${i}`);
  return s;
}

export function checkArrangement(input: {
  classes: ClassRange[]; rooms: Room[]; seats: Assignment; keepApart: KeepApart[]; pins: Pin[];
  /** roomId -> name of another arrangement at the same time that also uses the room */
  taken?: Map<string, string>;
}): Problem[] {
  const { classes, rooms, seats, keepApart, pins, taken } = input;
  const out: Problem[] = [];
  const classOf = rollClassMap(classes);
  const roomName = new Map(rooms.map((r) => [r.id, r.name]));
  const nameOf = (id: string) => roomName.get(id) ?? id;
  const valid = new Map(rooms.map((r) => [r.id, validSeats(r)]));

  // roll -> where it sits (every assigned seat, valid or not)
  const where = new Map<Roll, { roomId: string; seat: SeatRef }[]>();
  for (const [roomId, m] of Object.entries(seats)) {
    for (const [seat, roll] of Object.entries(m)) where.set(roll, [...(where.get(roll) ?? []), { roomId, seat }]);
  }

  // ROOM_CLASH
  for (const room of rooms) {
    const by = taken?.get(room.id);
    if (by) {
      out.push({ level: "error", code: "ROOM_CLASH", rooms: [room.id], message: `${room.name} is also used by "${by}" at the same time` });
    }
  }

  // UNSEATED
  const unseated = [...classOf.keys()].filter((r) => !where.has(r)).sort(compareRoll);
  if (unseated.length) {
    out.push({
      level: "error", code: "UNSEATED", rolls: unseated,
      message: `${unseated.length} ${plural(unseated.length, "student is", "students are")} not seated: ${unseated.join(", ")}`,
    });
  }

  // DUPLICATE
  for (const roll of [...where.keys()].sort(compareRoll)) {
    const w = where.get(roll)!;
    if (w.length < 2) continue;
    const ids = w.map((x) => x.roomId);
    const uniq = [...new Set(ids)];
    const label = w.map((x) => nameOf(x.roomId)).join(", ");
    out.push({ level: "error", code: "DUPLICATE", rolls: [roll], rooms: uniq, message: `Roll ${roll} is seated twice (${label})` });
  }

  // NOT_ENROLLED
  for (const roll of [...where.keys()].sort(compareRoll)) {
    if (classOf.has(roll)) continue;
    const w = where.get(roll)!;
    out.push({
      level: "error", code: "NOT_ENROLLED", rolls: [roll], rooms: [...new Set(w.map((x) => x.roomId))], seats: w.map((x) => x.seat),
      message: `Roll ${roll} is seated in ${[...new Set(w.map((x) => nameOf(x.roomId)))].join(", ")} but is not enrolled in any class`,
    });
  }

  // SEAT_MISSING
  for (const [roomId, m] of Object.entries(seats)) {
    const ok = valid.get(roomId);
    const bad = Object.keys(m).filter((s) => !ok?.has(s));
    if (!bad.length) continue;
    const rolls = bad.map((s) => m[s]).sort(compareRoll);
    out.push({
      level: "error", code: "SEAT_MISSING", rooms: [roomId], seats: bad, rolls,
      message: `${nameOf(roomId)}: ${bad.length} ${plural(bad.length, "seat no longer exists or is blocked", "seats no longer exist or are blocked")} (${plural(rolls.length, "roll", "rolls")} ${rolls.join(", ")})`,
    });
  }

  // SAME_CLASS_NEIGHBOURS and KEEP_APART (valid seats only)
  const nbByRoom = new Map(rooms.map((r) => [r.id, neighbours(r.layout.tables)]));
  for (const room of rooms) {
    const m = seats[room.id] ?? {};
    const nb = nbByRoom.get(room.id)!;
    const bad = new Set<SeatRef>();
    const badClasses = new Set<string>();
    for (const [s, ns] of nb) {
      const a = m[s];
      if (!a || !classOf.has(a)) continue;
      for (const n of ns) {
        const b = m[n];
        if (b && classOf.get(b) === classOf.get(a)) { bad.add(s); badClasses.add(classOf.get(a)!); }
      }
    }
    if (bad.size) {
      const list = [...bad].sort((x, y) => compareRoll(m[x], m[y]));
      out.push({
        level: "warning", code: "SAME_CLASS_NEIGHBOURS", rooms: [room.id], seats: list, rolls: list.map((s) => m[s]),
        message: `${room.name}: ${list.length} ${plural(list.length, "seat sits", "seats sit")} next to a student of the same class (${plural(badClasses.size, "class", "classes")} ${[...badClasses].join(", ")})`,
      });
    }
  }
  for (const [x, y] of keepApart) {
    for (const room of rooms) {
      const m = seats[room.id] ?? {};
      const nb = nbByRoom.get(room.id)!;
      const sx = Object.keys(m).find((s) => m[s] === x && nb.has(s));
      const sy = Object.keys(m).find((s) => m[s] === y && nb.has(s));
      if (sx && sy && nb.get(sx)!.includes(sy)) {
        out.push({
          level: "warning", code: "KEEP_APART", rooms: [room.id], rolls: [x, y], seats: [sx, sy],
          message: `${x} and ${y} are seated next to each other in ${room.name}`,
        });
      }
    }
  }

  // PIN_DROPPED
  for (const p of pins) {
    const why = pinProblem(p, rooms, classOf);
    if (why) {
      out.push({ level: "warning", code: "PIN_DROPPED", rolls: [p.roll], message: `The pin for roll ${p.roll} was dropped: ${why}` });
      continue;
    }
    if (seats[p.roomId]?.[p.seat] !== p.roll) {
      const at = where.get(p.roll) ?? [];
      const now = at.length ? at.map((x) => nameOf(x.roomId)).join(", ") : "no seat";
      out.push({
        level: "warning", code: "PIN_MOVED", rolls: [p.roll], rooms: [...new Set([p.roomId, ...at.map((x) => x.roomId)])], seats: [p.seat],
        message: `Roll ${p.roll} is pinned to seat ${p.seat} in ${nameOf(p.roomId)} but sits in ${now}`,
      });
    }
  }
  return out;
}

function pairSet(rooms: Room[], a: Assignment): Set<string> {
  const out = new Set<string>();
  for (const room of rooms) {
    const m = a[room.id];
    if (!m) continue;
    for (const [s, ns] of neighbours(room.layout.tables)) {
      for (const n of ns) {
        const x = m[s], y = m[n];
        if (!x || !y || x === y) continue;
        out.add(compareRoll(x, y) <= 0 ? `${x}|${y}` : `${y}|${x}`);
      }
    }
  }
  return out;
}

export function repeatNeighbours(rooms: Room[], prev: Assignment, next: Assignment, prevRooms: Room[] = rooms): { pairs: number; total: number; percent: number } {
  const before = pairSet(prevRooms, prev);
  const after = pairSet(rooms, next);
  let pairs = 0;
  for (const p of after) if (before.has(p)) pairs++;
  const total = after.size;
  return { pairs, total, percent: total === 0 ? 0 : Math.round((pairs / total) * 1000) / 10 };
}
