import { rollClassMap } from "./rolls";
import type { Assignment, ClassRange, Room } from "./types";

/**
 * Why a seat map sent by the client cannot be stored, or null when it is fine: every room must be one of the
 * plan's rooms, every seat a real, unblocked seat of that room, every roll enrolled in one of the plan's classes,
 * and no roll may sit twice.
 */
export function seatMapProblem(seats: Assignment, rooms: Room[], classes: ClassRange[]): string | null {
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const enrolled = rollClassMap(classes);
  const seen = new Set<string>();
  for (const [roomId, map] of Object.entries(seats)) {
    const room = byId.get(roomId);
    if (!room) return "A seat is in a room that is not part of this seating plan";
    for (const [seat, roll] of Object.entries(map)) {
      const i = seat.lastIndexOf(":");
      const table = room.layout.tables.find((t) => t.id === seat.slice(0, i));
      const n = Number(seat.slice(i + 1));
      if (!table || i < 0 || !Number.isInteger(n) || n < 0 || n >= table.seats || table.blocked.includes(n)) {
        return `${room.name} has no seat ${seat}: the room layout may have changed. Make the seating again.`;
      }
      if (!enrolled.has(roll)) return `Roll ${roll} is not enrolled in the classes of this seating plan`;
      if (seen.has(roll)) return `Roll ${roll} is seated twice`;
      seen.add(roll);
    }
  }
  return null;
}
