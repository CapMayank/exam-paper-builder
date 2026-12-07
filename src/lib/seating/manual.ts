import { MAX_RANGE, MAX_TOTAL } from "./rolls";
import type { Assignment, ClassRange, Room, Roll } from "./types";

/** One line of a manual sheet: these rolls of this class sit in this room (leave-outs are in the range but not there). */
export type ManualRow = { room: string; className: string; from: Roll; to: Roll; leaveOut: Roll[] };
export type ManualProblem = { row: number; message: string };

const DIGITS = /^\d+$/;
export const MAX_ROWS = 500;

/** "907, 910 912" → ["907", "910", "912"] */
export const parseRolls = (text: string): Roll[] => text.split(/[\s,]+/).filter(Boolean);

const size = (r: ManualRow) => BigInt(r.to) - BigInt(r.from) + BigInt(1);

/** Every roll of the row's range, leading zeros kept. Only call on a row with no problems. */
function expand(r: ManualRow): Roll[] {
  const out: Roll[] = [];
  const end = BigInt(r.to);
  for (let n = BigInt(r.from); n <= end; n += BigInt(1)) out.push(n.toString().padStart(r.from.length, "0"));
  return out;
}

/** What is wrong with each row, in row order. Row -1 is about the sheet as a whole. */
export function manualProblems(rows: ManualRow[]): ManualProblem[] {
  const out: ManualProblem[] = [];
  const good: number[] = [];
  if (rows.length > MAX_ROWS) out.push({ row: -1, message: `A sheet can have at most ${MAX_ROWS} rows.` });
  rows.forEach((r, i) => {
    const say = (message: string) => out.push({ row: i, message });
    if (!r.room.trim() || !r.className.trim() || !r.from || !r.to) return say("Fill in the room, class, first roll and last roll.");
    if (![r.from, r.to, ...r.leaveOut].every((x) => DIGITS.test(x))) return say("Roll numbers must be digits only.");
    if (r.from.length !== r.to.length) return say(`The first and last roll must have the same number of digits (${r.from.length} and ${r.to.length}).`);
    if (BigInt(r.from) > BigInt(r.to)) return say(`The first roll (${r.from}) is after the last roll (${r.to}).`);
    if (size(r) > BigInt(MAX_RANGE)) return say(`One row can have at most ${MAX_RANGE} rolls.`);
    const outside = r.leaveOut.filter((x) => x.length !== r.from.length || BigInt(x) < BigInt(r.from) || BigInt(x) > BigInt(r.to));
    if (outside.length) return say(`Left-out ${outside.length === 1 ? "roll" : "rolls"} ${outside.join(", ")} ${outside.length === 1 ? "is" : "are"} not between ${r.from} and ${r.to}.`);
    good.push(i);
  });
  const total = good.reduce((n, i) => n + Number(size(rows[i])), 0);
  if (total > MAX_TOTAL) {
    out.push({ row: -1, message: `All rows together have ${total} rolls. A sheet can have at most ${MAX_TOTAL}.` });
    return out;
  }
  const seen = new Map<Roll, number>();
  for (const i of good) {
    const twice: Roll[] = [];
    for (const roll of expand(rows[i])) {
      if (seen.has(roll)) twice.push(roll);
      else seen.set(roll, i);
    }
    if (twice.length) {
      const first = seen.get(twice[0])! + 1;
      const shown = twice.length > 3 ? `${twice.slice(0, 3).join(", ")} and ${twice.length - 3} more` : twice.join(", ");
      out.push({ row: i, message: `Roll ${shown} ${twice.length === 1 ? "is" : "are"} already in row ${first}.` });
    }
  }
  return out.sort((a, b) => a.row - b.row);
}

/**
 * The data the printed sheets take. A class's rolls are all its rows' ranges (left-out rolls included, so the
 * lists show them as "except"); the seats hold each row's range without its left-out rolls.
 * Rooms and classes keep the order they first appear in. Call only on rows with no problems.
 */
export function manualToSeating(rows: ManualRow[]): { classes: ClassRange[]; rooms: Room[]; seats: Assignment } {
  const roomIds = new Map<string, string>();
  const classRolls = new Map<string, Roll[]>();
  const seats: Assignment = {};
  for (const r of rows) {
    const roomName = r.room.trim();
    const className = r.className.trim();
    if (!roomIds.has(roomName)) roomIds.set(roomName, `m${roomIds.size}`);
    const id = roomIds.get(roomName)!;
    const all = expand(r);
    classRolls.set(className, [...(classRolls.get(className) ?? []), ...all]);
    const out = new Set(r.leaveOut);
    const room = (seats[id] ??= {});
    let k = Object.keys(room).length;
    for (const roll of all) if (!out.has(roll)) room[`s${k++}`] = roll;
  }
  const classes: ClassRange[] = [...classRolls].map(([className, rolls]) => ({ className, from: rolls[0], to: rolls[0], excluded: [], extra: rolls }));
  const rooms: Room[] = [...roomIds].map(([name, id]) => ({ id, name, boardSide: "top", doorSide: null, layout: { mode: "free", rows: [], tables: [] } }));
  return { classes, rooms, seats };
}
