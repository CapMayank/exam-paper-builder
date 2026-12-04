import { usableSeats } from "./geometry";
import { rollClassMap } from "./rolls";
import type { ClassRange, Pin, Room, SeatRef } from "./types";

/** Why a pin cannot be honoured, or null when it is valid. */
export function pinProblem(p: Pin, rooms: Room[], classOf: Map<string, string>): string | null {
  const room = rooms.find((r) => r.id === p.roomId);
  if (!room) return "its room no longer exists";
  const ok = new Set<SeatRef>();
  for (const t of room.layout.tables) for (const i of usableSeats(t)) ok.add(`${t.id}:${i}`);
  if (!ok.has(p.seat)) return `seat ${p.seat} no longer exists in ${room.name}`;
  if (!classOf.has(p.roll)) return "the roll is not enrolled";
  return null;
}

/** Split pins into those that can be placed and those that must be dropped (with the reason). */
export function validPins(rooms: Room[], classes: ClassRange[], pins: Pin[]): { valid: Pin[]; dropped: { pin: Pin; why: string }[] } {
  const classOf = rollClassMap(classes);
  const valid: Pin[] = [];
  const dropped: { pin: Pin; why: string }[] = [];
  for (const pin of pins) {
    const why = pinProblem(pin, rooms, classOf);
    if (why) dropped.push({ pin, why });
    else valid.push(pin);
  }
  return { valid, dropped };
}
