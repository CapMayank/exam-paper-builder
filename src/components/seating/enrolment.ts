import { expandClass, validateEnrolment } from "@/lib/seating/rolls";
import type { ClassRange } from "@/lib/seating/types";

/** One editable row of the enrolment table; every field is the text the user typed. */
export type EnrolRow = { key: string; className: string; from: string; to: string; excluded: string; extra: string };

export const parseRollList = (s: string): string[] => s.split(/[\s,]+/).filter(Boolean);

export const rowToRange = (r: EnrolRow): ClassRange => ({
  className: r.className.trim(),
  from: r.from.trim(),
  to: r.to.trim(),
  excluded: parseRollList(r.excluded),
  extra: parseRollList(r.extra),
});

export const rangeToRow = (c: ClassRange, key: string): EnrolRow => ({
  key, className: c.className, from: c.from, to: c.to, excluded: c.excluded.join(", "), extra: c.extra.join(", "),
});

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mentions = (message: string, name: string) => new RegExp(`(^|[^\\w])${esc(name)}(?![\\w])`).test(message);

export type EnrolCheck = {
  /** Problem text per row (null when the row is fine). */
  messages: (string | null)[];
  /** Roll count per row; null while the row has a problem. */
  counts: (number | null)[];
  total: number;
  ok: boolean;
};

/** Live checks for the table: row-level gaps first, then whatever validateEnrolment reports for the complete rows. */
export function checkEnrolment(rows: EnrolRow[]): EnrolCheck {
  const messages: (string | null)[] = rows.map(() => null);
  const ranges = rows.map(rowToRange);
  const complete: number[] = [];
  const names = ranges.map((r) => r.className);
  ranges.forEach((r, i) => {
    if (!r.className) messages[i] = "Choose a class name.";
    else if (names.indexOf(r.className) !== i) messages[i] = `${r.className} is listed twice. Each class has one roll range.`;
    else if (!r.from || !r.to) messages[i] = "Enter the first and last roll.";
    else complete.push(i);
  });
  const sub = complete.map((i) => ranges[i]);
  for (const p of validateEnrolment(sub).filter((x) => x.level === "error")) {
    const hit = complete.filter((i) => mentions(p.message, ranges[i].className));
    // a problem that names no class (rare) lands on every complete row so Save stays blocked and the text is visible
    for (const i of hit.length ? hit : complete) messages[i] = messages[i] ? `${messages[i]} ${p.message}` : p.message;
  }
  const counts = rows.map((_, i) => {
    if (messages[i]) return null;
    try {
      return expandClass(ranges[i]).length;
    } catch {
      return null;
    }
  });
  return { messages, counts, total: counts.reduce<number>((s, c) => s + (c ?? 0), 0), ok: messages.every((m) => !m) };
}
