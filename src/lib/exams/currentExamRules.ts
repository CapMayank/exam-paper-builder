/** Which exam a person is working on, and what that exam's screens offer. Pure: used by the client. */
import { normalizeSession } from "@/lib/academicSessionUtils";
import { EXAM_TYPES, type ExamType } from "@/lib/constants";
import type { Blueprint } from "@/lib/types";
import type { ExamOption } from "./types";

const sameSession = (a?: string | null, b?: string | null) => normalizeSession(a) === normalizeSession(b);

/** The personal pick if it still exists and is in the shown year, else the school's exam if it is, else none. */
export function resolveActiveExam(a: { schoolCurrent: ExamOption | null; overrideId: string | null; exams: ExamOption[]; session: string }): ExamOption | null {
  const override = a.overrideId ? a.exams.find((e) => e.id === a.overrideId) : undefined;
  if (override && sameSession(override.academicSession, a.session)) return override;
  if (a.schoolCurrent && sameSession(a.schoolCurrent.academicSession, a.session)) return a.schoolCurrent;
  return null;
}

/** The blueprints of the exam's type and year; everything when there is no exam. */
export function blueprintsForExam<T extends { examType: string; academicSession?: string }>(bps: T[], exam: ExamOption | null): T[] {
  if (!exam) return bps;
  return bps.filter((b) => b.examType === exam.examType && sameSession(b.academicSession, exam.academicSession));
}

export type CopySource = { examType: ExamType; source: Blueprint; targetBookId: string };

/**
 * What can be copied into the exam for a class and subject that has no blueprint in it yet: the newest blueprint of
 * each exam type, this year's first, else the latest earlier year's (put onto this year's book for that class and
 * subject, so it is dropped when there is none).
 */
export function copySources(a: {
  blueprints: Blueprint[];
  exam: ExamOption;
  className: string;
  subject: string;
  booksInExamYear: { id: string; className: string; subject: string }[];
}): CopySource[] {
  const forBook = a.blueprints.filter((b) => b.book.className === a.className && b.book.subject === a.subject);
  if (blueprintsForExam(forBook, a.exam).length) return [];
  const examYear = normalizeSession(a.exam.academicSession);
  const yearBook = a.booksInExamYear.find((b) => b.className === a.className && b.subject === a.subject);
  const candidates = forBook
    .map((b) => {
      const year = normalizeSession(b.academicSession);
      const targetBookId = year === examYear ? b.bookId : year < examYear ? yearBook?.id : undefined;
      return targetBookId ? { b, year, targetBookId } : null;
    })
    .filter((c): c is { b: Blueprint; year: string; targetBookId: string } => c !== null)
    .sort((x, y) => y.year.localeCompare(x.year) || (y.b.updatedAt ?? "").localeCompare(x.b.updatedAt ?? ""));
  const out: CopySource[] = [];
  for (const type of EXAM_TYPES) {
    const best = candidates.find((c) => c.b.examType === type);
    if (best) out.push({ examType: type, source: best.b, targetBookId: best.targetBookId });
  }
  return out;
}

/** The Blueprints page's exam-type filter on arrival: kept when remembered under the same exam, else the exam's type. */
export function filterExamTypeOnArrival(stored: { exam?: string; examId?: string } | null, active: ExamOption | null): string {
  if (active) return stored?.examId === active.id && stored.exam ? stored.exam : active.examType;
  return stored?.exam ?? "ALL";
}
