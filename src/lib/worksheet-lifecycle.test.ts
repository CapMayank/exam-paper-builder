import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

let mockSessionUserId: string | null = null;
vi.mock("@/lib/session", () => ({
  sessionUserId: () => Promise.resolve(mockSessionUserId),
  startSession: () => Promise.resolve(),
  endSession: () => Promise.resolve(),
}));

import { DELETE as deletePaper, PATCH as patchPaper } from "@/app/api/papers/[id]/route";
import { POST as addActivity } from "@/app/api/papers/[id]/activities/route";
import { DELETE as removeActivity } from "@/app/api/papers/[id]/activities/[itemId]/route";
import { POST as duplicatePaper } from "@/app/api/papers/[id]/duplicate/route";
import { createWorksheet } from "./worksheet";
import { prisma } from "./prisma";
import type { PaperData } from "./types";

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

async function call(handler: Handler, method: string, path: string, params: Record<string, string>, json?: unknown) {
  const res = await handler(
    new Request(`http://localhost${path}`, {
      method,
      headers: json === undefined ? {} : { "Content-Type": "application/json" },
      body: json === undefined ? undefined : JSON.stringify(json),
    }),
    { params: Promise.resolve(params) },
  );
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

/** Nursery–KG worksheets end to end: their activities never outlive them in the bank, and finalising locks them. */
describe("worksheet lifecycle", () => {
  const stamp = Date.now();
  const className = `Nursery ${stamp}`;
  let userId: string;
  let paperId: string;
  const paperIds: string[] = [];

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: { name: `Worksheet bank ${stamp}`, email: `ws-bank-${stamp}@test.internal`, passwordHash: "hash", role: "ADMIN", active: true },
    });
    userId = user.id;
  });

  beforeEach(async () => {
    mockSessionUserId = userId;
    const paper = await createWorksheet({ id: userId, role: "ADMIN" } as never, {
      title: `Worksheet ${stamp}-${paperIds.length}`,
      className,
      subject: "English",
      schoolName: "Test School",
      examType: "ANNUAL",
      examDate: "",
      academicSession: "2026–27",
      language: "en",
    });
    paperId = paper.id;
    paperIds.push(paperId);
  });

  afterAll(async () => {
    // the worksheets, copies included (some were deleted by the tests)
    const all = await prisma.paper.findMany({ where: { blueprint: { book: { className } } }, select: { id: true } });
    await prisma.paperQuestion.deleteMany({ where: { paperId: { in: all.map((p) => p.id) } } });
    await prisma.paper.deleteMany({ where: { id: { in: all.map((p) => p.id) } } });
    const books = await prisma.book.findMany({ where: { className }, select: { id: true } });
    const bookIds = books.map((b) => b.id);
    await prisma.question.deleteMany({ where: { bookId: { in: bookIds } } });
    await prisma.blueprint.deleteMany({ where: { bookId: { in: bookIds } } });
    await prisma.chapter.deleteMany({ where: { bookId: { in: bookIds } } });
    await prisma.book.deleteMany({ where: { id: { in: bookIds } } });
    await prisma.auditLog.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  async function add(text: string): Promise<PaperData> {
    const r = await call(addActivity as Handler, "POST", `/api/papers/${paperId}/activities`, { id: paperId }, { type: "KDG_TRACE_WRITE", text, options: ["{}"] });
    expect(r.status).toBe(200);
    return r.data as PaperData;
  }

  it("removing an activity deletes its question", async () => {
    const view = await add("Trace the letters");
    const item = view.items[0];
    const r = await call(removeActivity as Handler, "DELETE", `/api/papers/${paperId}/activities/${item.id}`, { id: paperId, itemId: item.id });
    expect(r.status).toBe(200);
    expect(await prisma.question.findUnique({ where: { id: item.question.id } })).toBeNull();
  });

  it("deleting the worksheet deletes all its questions", async () => {
    await add("Trace A");
    const view = await add("Trace B");
    const questionIds = view.items.map((i) => i.question.id);
    expect(questionIds).toHaveLength(2);
    const r = await call(deletePaper as Handler, "DELETE", `/api/papers/${paperId}`, { id: paperId });
    expect(r.status).toBe(200);
    expect(await prisma.question.count({ where: { id: { in: questionIds } } })).toBe(0);
  });

  it("keeps questions a copy of the worksheet still uses", async () => {
    const view = await add("Trace C");
    const questionId = view.items[0].question.id;
    const copy = await call(duplicatePaper as Handler, "POST", `/api/papers/${paperId}/duplicate`, { id: paperId }, {});
    expect(copy.status).toBe(200);
    const r = await call(deletePaper as Handler, "DELETE", `/api/papers/${paperId}`, { id: paperId });
    expect(r.status).toBe(200);
    expect(await prisma.question.findUnique({ where: { id: questionId } })).not.toBeNull();
  });

  it("a finalised worksheet is locked until it is reopened", async () => {
    await add("Trace D");
    const fin = await call(patchPaper as Handler, "PATCH", `/api/papers/${paperId}`, { id: paperId }, { status: "FINAL" });
    expect(fin.status).toBe(200);
    expect((fin.data as PaperData).status).toBe("FINAL");
    const blocked = await call(addActivity as Handler, "POST", `/api/papers/${paperId}/activities`, { id: paperId }, { type: "KDG_TRACE_WRITE", text: "Trace E", options: ["{}"] });
    expect(blocked.status).toBe(409);
    const reopened = await call(patchPaper as Handler, "PATCH", `/api/papers/${paperId}`, { id: paperId }, { status: "DRAFT" });
    expect(reopened.status).toBe(200);
    expect((reopened.data as PaperData).status).toBe("DRAFT");
    await add("Trace E");
  });
});
