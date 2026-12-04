import type { ExamView } from "@/lib/exams/types";
import { shortClassLabel } from "@/lib/exams/labels";
import { weekdayName } from "@/lib/exams/dates";

export type SubjectRow = { date: string; dateText: string; day: string; subjects: string };

/** One row per exam date for the class; same-day papers are joined in date-sheet order. */
export function subjectRows(exam: ExamView, className: string): SubjectRow[] {
  const byDate = new Map<string, string[]>();
  for (const s of exam.slots) {
    if (s.className !== className) continue;
    const subject = s.subject.trim();
    if (!subject) continue;
    const list = byDate.get(s.examDate) ?? [];
    list.push(subject.toUpperCase());
    byDate.set(s.examDate, list);
  }
  return [...byDate.keys()].sort().map((date) => {
    const [y, m, d] = date.split("-");
    return { date, dateText: `${d}-${m}-${y}`, day: weekdayName(date), subjects: byDate.get(date)!.join(" / ") };
  });
}

/** Signature of everything the printed cards read from the date sheet, to detect changes since the preview. */
export function cardDataKey(exam: ExamView, className: string | null): string {
  const blocks = className ? exam.blocks.filter((b) => b.classes.includes(className)).map((b) => [b.classes.join("|"), b.timeText]) : [];
  const slots = className ? exam.slots.filter((s) => s.className === className).map((s) => [s.subject, s.examDate]).sort() : [];
  return JSON.stringify([exam.status, exam.signatureMode, blocks, slots]);
}

/** The timeText of the block holding the class, or null. */
export function timingFor(exam: ExamView, className: string): string | null {
  return exam.blocks.find((b) => b.classes.includes(className))?.timeText ?? null;
}

function classKey(name: string): string {
  const key = shortClassLabel(name).toLowerCase().replace(/[^a-z0-9]/g, "");
  return key === "nursery" ? "nur" : key;
}

/** Match the workbook's class text to an exam class; null when none or more than one match. */
export function matchClass(workbookClass: string, examClasses: string[]): string | null {
  const key = classKey(workbookClass);
  const hits = examClasses.filter((c) => classKey(c) === key);
  return hits.length === 1 ? hits[0] : null;
}

/** Pages of 4 [TL, TR, BL, BR] ordered so a stack cut into quarters reads in sequence. */
export function cutStackPages<T>(items: T[]): (T | null)[][] {
  const pages = Math.ceil(items.length / 4);
  return Array.from({ length: pages }, (_, p) => [0, 1, 2, 3].map((k) => items[k * pages + p] ?? null));
}
