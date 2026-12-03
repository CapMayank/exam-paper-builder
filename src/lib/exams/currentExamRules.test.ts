import { describe, expect, it } from "vitest";
import type { Blueprint } from "@/lib/types";
import { blueprintsForExam, copySources, filterExamTypeOnArrival, resolveActiveExam } from "./currentExamRules";
import type { ExamOption } from "./types";

const annual: ExamOption = { id: "a", name: "Annual", examType: "ANNUAL", academicSession: "2026–27" };
const half: ExamOption = { id: "h", name: "Half", examType: "HALF_YEARLY", academicSession: "2026–27" };
const oldAnnual: ExamOption = { id: "o", name: "Old", examType: "ANNUAL", academicSession: "2025–26" };
const exams = [annual, half, oldAnnual];

describe("resolveActiveExam", () => {
  it("prefers the personal override", () => {
    expect(resolveActiveExam({ schoolCurrent: annual, overrideId: "h", exams, session: "2026–27" })).toBe(half);
  });
  it("ignores an override from another year", () => {
    expect(resolveActiveExam({ schoolCurrent: annual, overrideId: "o", exams, session: "2026–27" })).toBe(annual);
  });
  it("falls back to the school's exam when the override was deleted", () => {
    expect(resolveActiveExam({ schoolCurrent: annual, overrideId: "gone", exams, session: "2026–27" })).toBe(annual);
  });
  it("is none when the school's exam is in another year", () => {
    expect(resolveActiveExam({ schoolCurrent: annual, overrideId: null, exams, session: "2025–26" })).toBeNull();
  });
  it("matches years written with a hyphen", () => {
    expect(resolveActiveExam({ schoolCurrent: annual, overrideId: null, exams, session: "2026-27" })).toBe(annual);
  });
});

const book = (cls: string, sub: string, id = `${cls}-${sub}`) => ({ id, title: sub, subject: sub, className: cls });
function bp(id: string, examType: string, academicSession: string, updatedAt: string, b = book("Class 6", "Hindi")): Blueprint {
  return { id, name: id, bookId: b.id, academicSession, examType, updatedAt, book: b } as unknown as Blueprint;
}

describe("blueprintsForExam", () => {
  const list = [bp("1", "ANNUAL", "2026-27", "x"), bp("2", "HALF_YEARLY", "2026–27", "x"), bp("3", "ANNUAL", "2025–26", "x")];
  it("returns everything with no exam", () => {
    expect(blueprintsForExam(list, null)).toBe(list);
  });
  it("keeps only the exam's type and year", () => {
    expect(blueprintsForExam(list, annual).map((b) => b.id)).toEqual(["1"]);
  });
});

describe("copySources", () => {
  const booksInExamYear = [book("Class 6", "Hindi")];
  const base = { exam: annual, className: "Class 6", subject: "Hindi", booksInExamYear };

  it("offers the newest blueprint of each other type, same year first", () => {
    const blueprints = [
      bp("h-old", "HALF_YEARLY", "2026–27", "2026-08-01"),
      bp("h-new", "HALF_YEARLY", "2026–27", "2026-09-01"),
      bp("h-lastyear", "HALF_YEARLY", "2025–26", "2026-10-01", book("Class 6", "Hindi", "old-book")),
    ];
    const out = copySources({ ...base, blueprints });
    expect(out).toEqual([{ examType: "HALF_YEARLY", source: blueprints[1], targetBookId: "Class 6-Hindi" }]);
  });

  it("maps an earlier year's blueprint onto this year's book", () => {
    const blueprints = [bp("q", "QUARTERLY", "2025–26", "2026-01-01", book("Class 6", "Hindi", "old-book"))];
    expect(copySources({ ...base, blueprints })[0].targetBookId).toBe("Class 6-Hindi");
  });

  it("drops an earlier year's blueprint when this year has no such book", () => {
    const blueprints = [bp("q", "QUARTERLY", "2025–26", "2026-01-01", book("Class 6", "Hindi", "old-book"))];
    expect(copySources({ ...base, blueprints, booksInExamYear: [] })).toEqual([]);
  });

  it("offers nothing when the exam already has a blueprint for that book", () => {
    const blueprints = [bp("a", "ANNUAL", "2026–27", "2026-01-01"), bp("h", "HALF_YEARLY", "2026–27", "2026-01-01")];
    expect(copySources({ ...base, blueprints })).toEqual([]);
  });

  it("offers the exam's own type from an earlier year", () => {
    const blueprints = [bp("a-old", "ANNUAL", "2025–26", "2026-01-01", book("Class 6", "Hindi", "old-book"))];
    expect(copySources({ ...base, blueprints }).map((s) => s.source.id)).toEqual(["a-old"]);
  });
});

describe("filterExamTypeOnArrival", () => {
  it("keeps the remembered filter under the same exam", () => {
    expect(filterExamTypeOnArrival({ exam: "ALL", examId: "a" }, annual)).toBe("ALL");
  });
  it("resets to the exam's type when the exam changed", () => {
    expect(filterExamTypeOnArrival({ exam: "ALL", examId: "h" }, annual)).toBe("ANNUAL");
  });
  it("uses the remembered filter with no exam", () => {
    expect(filterExamTypeOnArrival({ exam: "QUARTERLY" }, null)).toBe("QUARTERLY");
    expect(filterExamTypeOnArrival(null, null)).toBe("ALL");
  });
});
