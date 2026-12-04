import type { SeatingBlock } from "./types";

export type TimeInfo = { id: string; blockId: string | null; sameTimeAs: string[] };

/** Same exam time: blocks with the same time text and a shared date (read live), or linked by hand. */
export function sameTime(a: TimeInfo, b: TimeInfo, blocks: SeatingBlock[]): boolean {
  if (a.sameTimeAs.includes(b.id) || b.sameTimeAs.includes(a.id)) return true;
  if (!a.blockId || !b.blockId) return false;
  const x = blocks.find((k) => k.id === a.blockId);
  const y = blocks.find((k) => k.id === b.blockId);
  if (!x || !y || x.timeText.trim().toLowerCase() !== y.timeText.trim().toLowerCase()) return false;
  return x.dates.some((d) => y.dates.includes(d));
}
