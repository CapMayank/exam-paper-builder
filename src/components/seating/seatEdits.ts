import { laneOf } from "@/lib/seating/pattern";
import { usableSeats } from "@/lib/seating/geometry";
import { walkSeats } from "@/lib/seating/walk";
import type { Assignment, GenOptions, Pin, Roll, Room, SeatRef } from "@/lib/seating/types";

export type SeatAt = { roomId: string; seat: SeatRef };

/** True when the seat exists in the room and is not blocked or beyond the exam seats. */
export function isUsableSeat(room: Room | undefined, seat: SeatRef): boolean {
  if (!room) return false;
  const i = seat.lastIndexOf(":");
  const t = room.layout.tables.find((x) => x.id === seat.slice(0, i));
  return !!t && usableSeats(t).includes(Number(seat.slice(i + 1)));
}

const withSeat = (seats: Assignment, at: SeatAt, roll: Roll | null): Assignment => {
  const room = { ...(seats[at.roomId] ?? {}) };
  if (roll) room[at.seat] = roll;
  else delete room[at.seat];
  return { ...seats, [at.roomId]: room };
};

/**
 * Drop the roll at `from` onto `to`. A seat with a roll swaps, an empty usable seat takes the roll.
 * Returns null (nothing changes) when `from` is empty, `to` is not a usable seat, or both are the same seat.
 */
export function moveOrSwap(rooms: Room[], seats: Assignment, from: SeatAt, to: SeatAt): Assignment | null {
  if (from.roomId === to.roomId && from.seat === to.seat) return null;
  const roll = seats[from.roomId]?.[from.seat];
  if (!roll) return null;
  if (!isUsableSeat(rooms.find((r) => r.id === to.roomId), to.seat)) return null;
  const other = seats[to.roomId]?.[to.seat] ?? null;
  return withSeat(withSeat(seats, to, roll), from, other);
}

export const clearSeat = (seats: Assignment, at: SeatAt): Assignment => withSeat(seats, at, null);

/** Pin a roll to a seat. Replaces that roll's earlier pin and any other pin on the same seat. */
export const pinHere = (pins: Pin[], roll: Roll, at: SeatAt): Pin[] => [
  ...pins.filter((p) => p.roll !== roll && !(p.roomId === at.roomId && p.seat === at.seat)),
  { roll, roomId: at.roomId, seat: at.seat },
];

export const unpin = (pins: Pin[], roll: Roll): Pin[] => pins.filter((p) => p.roll !== roll);

export const pinOf = (pins: Pin[], roll: Roll): Pin | undefined => pins.find((p) => p.roll === roll);

/**
 * Walk order per lane in a room, for the "Show order" arrows: each lane's seated seats ordered by the
 * options' walk, using the per-class override of the class seated in the lane's first seat.
 */
export function lanePaths(room: Room, seats: Record<SeatRef, Roll>, options: Pick<GenOptions, "lanes" | "order" | "classOrder">, classOf: (roll: Roll) => string | undefined): SeatRef[][] {
  const tables = room.layout.tables;
  const lane = laneOf(tables, options.lanes);
  const byLane: SeatRef[][] = Array.from({ length: options.lanes }, () => []);
  for (const s of Object.keys(seats)) {
    const l = lane.get(s);
    if (l != null) byLane[l].push(s);
  }
  return byLane
    .map((list) => {
      const base = walkSeats(tables, list, options.order);
      const cls = base.length ? classOf(seats[base[0]]) : undefined;
      const over = cls ? options.classOrder[cls] : undefined;
      return over ? walkSeats(tables, list, { ...options.order, ...over }) : base;
    })
    .filter((p) => p.length > 1);
}

const at = (p: Pin, a: SeatAt) => p.roomId === a.roomId && p.seat === a.seat;

/** Pins after `moveOrSwap(seats, from, to)`: each pin that sits on a moved roll's seat follows that roll. Same array when nothing changes. */
export function pinsAfterMove(pins: Pin[], seats: Assignment, from: SeatAt, to: SeatAt): Pin[] {
  const a = seats[from.roomId]?.[from.seat];
  const b = seats[to.roomId]?.[to.seat];
  let changed = false;
  const out = pins.map((p) => {
    if (a && p.roll === a && at(p, from)) { changed = true; return { ...p, roomId: to.roomId, seat: to.seat }; }
    if (b && p.roll === b && at(p, to)) { changed = true; return { ...p, roomId: from.roomId, seat: from.seat }; }
    return p;
  });
  return changed ? out : pins;
}

/** Pins after clearing a seat: the pin of the roll that sat there goes. Same array when nothing changes. */
export function pinsAfterClear(pins: Pin[], seats: Assignment, seat: SeatAt): Pin[] {
  const roll = seats[seat.roomId]?.[seat.seat];
  const out = roll ? pins.filter((p) => !(p.roll === roll && at(p, seat))) : pins;
  return out.length === pins.length ? pins : out;
}
