import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

let mockSessionUserId: string | null = null;
vi.mock("@/lib/session", () => ({
  sessionUserId: () => Promise.resolve(mockSessionUserId),
  startSession: () => Promise.resolve(),
  endSession: () => Promise.resolve(),
}));

import { POST as copyToExam } from "../app/api/blueprints/[id]/copy-to-exam/route";

const stamp = `${Date.now()}`;
type Copied = { id: string; examType: string; academicSession: string; bookId: string; name: string; chapters: { chapterId: string; marks: number }[]; sections: unknown[] };

describe("copy a blueprint into another exam", () => {
  const ids = { admin: "", teacher: "", oldBook: "", newBook: "", newCh1: "", source: "" };
  const made: string[] = [];

  async function call(userId: string, sourceId: string, json: unknown) {
    mockSessionUserId = userId;
    const res = await copyToExam(
      new Request(`http://localhost/api/blueprints/${sourceId}/copy-to-exam`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(json) }),
      { params: Promise.resolve({ id: sourceId }) },
    );
    return { status: res.status, json: (await res.json()) as Copied };
  }

  beforeAll(async () => {
    ids.admin = (await prisma.user.create({ data: { name: `a ${stamp}`, email: `cte-a-${stamp}@test.internal`, passwordHash: "x", role: "ADMIN" } })).id;
    ids.teacher = (await prisma.user.create({ data: { name: `t ${stamp}`, email: `cte-t-${stamp}@test.internal`, passwordHash: "x", role: "TEACHER" } })).id;
    const oldBook = await prisma.book.create({ data: { title: `CTE ${stamp}`, subject: `Hindi ${stamp}`, className: "Class 6", academicSession: "2025–26" } });
    const newBook = await prisma.book.create({ data: { title: `CTE ${stamp}`, subject: `Hindi ${stamp}`, className: "Class 6", academicSession: "2026–27" } });
    ids.oldBook = oldBook.id;
    ids.newBook = newBook.id;
    const oldCh = await prisma.chapter.create({ data: { bookId: oldBook.id, number: 1, title: "Kavita" } });
    ids.newCh1 = (await prisma.chapter.create({ data: { bookId: newBook.id, number: 1, title: "Kavita" } })).id;
    const src = await prisma.blueprint.create({
      data: {
        name: `Half-Yearly Hindi ${stamp}`,
        bookId: oldBook.id,
        academicSession: "2025–26",
        examType: "HALF_YEARLY",
        durationMin: 90,
        chapters: { create: [{ chapterId: oldCh.id, marks: 5 }] },
        sections: { create: [{ position: 0, title: "Section A", type: "MCQ", count: 5, marksEach: 1 }] },
      },
    });
    ids.source = src.id;
    made.push(src.id);
  });

  afterAll(async () => {
    await prisma.blueprint.deleteMany({ where: { id: { in: made } } });
    await prisma.book.deleteMany({ where: { id: { in: [ids.oldBook, ids.newBook] } } });
    await prisma.auditLog.deleteMany({ where: { userId: { in: [ids.admin, ids.teacher] } } });
    await prisma.user.deleteMany({ where: { email: { contains: `-${stamp}@test.internal` } } });
  });

  it("makes a blueprint of the exam's type and year on that year's book", async () => {
    const r = await call(ids.admin, ids.source, { examType: "ANNUAL", academicSession: "2026–27", bookId: ids.newBook });
    expect(r.status).toBe(200);
    made.push(r.json.id);
    expect(r.json.examType).toBe("ANNUAL");
    expect(r.json.academicSession).toBe("2026–27");
    expect(r.json.bookId).toBe(ids.newBook);
    expect(r.json.chapters).toEqual([expect.objectContaining({ chapterId: ids.newCh1, marks: 5 })]);
    expect(r.json.sections).toHaveLength(1);
    expect(r.json.name).toContain("Annual");
    expect(r.json.name).not.toContain("Half-Yearly");
  });

  it("refuses a teacher not assigned to the class", async () => {
    const r = await call(ids.teacher, ids.source, { examType: "ANNUAL", academicSession: "2026–27", bookId: ids.newBook });
    expect(r.status).toBe(403);
  });

  it("refuses a book of another class or subject", async () => {
    const other = await prisma.book.create({ data: { title: `CTE o ${stamp}`, subject: `Maths ${stamp}`, className: "Class 6", academicSession: "2026–27" } });
    const r = await call(ids.admin, ids.source, { examType: "ANNUAL", academicSession: "2026–27", bookId: other.id });
    await prisma.book.delete({ where: { id: other.id } });
    expect(r.status).toBe(400);
  });

  it("refuses a book from another year than the exam", async () => {
    const r = await call(ids.admin, ids.source, { examType: "QUARTERLY", academicSession: "2026–27", bookId: ids.oldBook });
    expect(r.status).toBe(400);
  });

  it("hands back the exam's existing blueprint instead of copying twice", async () => {
    const first = await call(ids.admin, ids.source, { examType: "PRE_BOARD", academicSession: "2026–27", bookId: ids.newBook });
    made.push(first.json.id);
    const second = await call(ids.admin, ids.source, { examType: "PRE_BOARD", academicSession: "2026-27", bookId: ids.newBook });
    if (second.json.id !== first.json.id) made.push(second.json.id);
    expect(second.status).toBe(200);
    expect(second.json.id).toBe(first.json.id);
    expect(await prisma.blueprint.count({ where: { bookId: ids.newBook, examType: "PRE_BOARD" } })).toBe(1);
  });
});

describe("copiedName", () => {
  it("swaps a spaced exam-type label", async () => {
    const { copiedName } = await import("./blueprintCopy");
    expect(copiedName("Half Yearly Hindi", { examType: "HALF_YEARLY", session: "2026–27" }, { examType: "ANNUAL", session: "2026–27" })).toBe("Annual Hindi");
    expect(copiedName("Unit Test Maths", { examType: "UNIT_TEST", session: "2026–27" }, { examType: "ANNUAL", session: "2026–27" })).toBe("Annual Maths");
  });
  it("swaps the year tag", async () => {
    const { copiedName } = await import("./blueprintCopy");
    expect(copiedName("[2025–26] Annual Hindi", { examType: "ANNUAL", session: "2025–26" }, { examType: "ANNUAL", session: "2026–27" })).toBe("[2026–27] Annual Hindi");
  });
});
