import { parseRolls, type ManualRow } from "@/lib/seating/manual";

/** One class in a room, as typed: left-out rolls stay one text box until saved. */
export type DraftLine = { className: string; from: string; to: string; leaveOut: string };
/** A room card: its name once, then one line per class sitting there. */
export type DraftRoom = { name: string; lines: DraftLine[] };

export const blankLine = (): DraftLine => ({ className: "", from: "", to: "", leaveOut: "" });
export const blankRoom = (): DraftRoom => ({ name: "", lines: [blankLine()] });

const lineEmpty = (l: DraftLine) => !l.className.trim() && !l.from.trim() && !l.to.trim() && !l.leaveOut.trim();

/** Saved rows → room cards, rooms in the order they first appear. */
export function toRooms(rows: ManualRow[]): DraftRoom[] {
  const rooms: DraftRoom[] = [];
  for (const r of rows) {
    let room = rooms.find((x) => x.name === r.room);
    if (!room) rooms.push((room = { name: r.room, lines: [] }));
    room.lines.push({ className: r.className, from: r.from, to: r.to, leaveOut: r.leaveOut.join(", ") });
  }
  return rooms;
}

/**
 * Room cards → the rows that are saved, plus where each row came from (to show a problem on its line).
 * Lines left completely empty are skipped, so a spare line never blocks saving.
 */
export function flatten(rooms: DraftRoom[]): { rows: ManualRow[]; at: { room: number; line: number }[] } {
  const rows: ManualRow[] = [];
  const at: { room: number; line: number }[] = [];
  rooms.forEach((room, ri) =>
    room.lines.forEach((l, li) => {
      if (lineEmpty(l)) return;
      rows.push({ room: room.name.trim(), className: l.className.trim(), from: l.from.trim(), to: l.to.trim(), leaveOut: parseRolls(l.leaveOut) });
      at.push({ room: ri, line: li });
    }),
  );
  return { rows, at };
}

/** Students on a line (range minus left-out rolls), or null while the range is not complete. */
export function lineCount(l: DraftLine): number | null {
  const from = l.from.trim();
  const to = l.to.trim();
  if (!/^\d+$/.test(from) || !/^\d+$/.test(to) || from.length !== to.length) return null;
  const n = Number(BigInt(to) - BigInt(from)) + 1;
  if (n < 1 || n > 100000) return null;
  return n - new Set(parseRolls(l.leaveOut)).size;
}

/** Room names typed on more than one card (case and spaces ignored). */
export function repeatedRooms(rooms: DraftRoom[]): Set<number> {
  const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  const out = new Set<number>();
  rooms.forEach((r, i) => {
    if (!key(r.name)) return;
    const first = rooms.findIndex((x) => key(x.name) === key(r.name));
    if (first !== i) out.add(i);
  });
  return out;
}
