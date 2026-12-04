import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import type { ExamView } from "./types";

let mockSessionUserId: string | null = null;
vi.mock("@/lib/session", () => ({
  sessionUserId: () => Promise.resolve(mockSessionUserId),
  startSession: () => Promise.resolve(),
  endSession: () => Promise.resolve(),
}));

import { POST as createExam } from "../../app/api/exams/route";
import { PATCH as patchExam } from "../../app/api/exams/[id]/route";
import { POST as copyExam } from "../../app/api/exams/[id]/copy/route";
import { POST as addBlock } from "../../app/api/exams/[id]/blocks/route";
import { DELETE as deleteBlockRoute, PATCH as patchBlock } from "../../app/api/exams/[id]/blocks/[blockId]/route";
import { PUT as putCell } from "../../app/api/exams/[id]/cells/route";
import { PATCH as patchSlot } from "../../app/api/exams/[id]/slots/[slotId]/route";

const stamp = `${Date.now()}`;
const LOCK = "This date sheet is circulated. Unlock to edit.";
function req(url: string, method: string, json?: unknown) {
  return new Request(`http://localhost${url || "/api/exams/x"}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: json === undefined ? undefined : JSON.stringify(json),
  });
}
const p = (params: Record<string, string> = {}) => ({ params: Promise.resolve(params) });
async function as<T>(userId: string, run: () => Promise<Response>): Promise<{ status: number; json: T }> {
  mockSessionUserId = userId;
  const res = await run();
  return { status: res.status, json: (await res.json()) as T };
}

describe("circulated date sheet lock", () => {
  let admin = "";
  const examIds: string[] = [];
  let examId = "";
  let blockId = "";
  let slotId = "";

  beforeAll(async () => {
    admin = (await prisma.user.create({ data: { name: `lock ${stamp}`, email: `lock-${stamp}@test.internal`, passwordHash: "x", role: "ADMIN" } })).id;
    const made = await as<ExamView>(admin, () => createExam(req("/api/exams", "POST", { name: `Lock ${stamp}`, examType: "UNIT_TEST", academicSession: "2026–27" }), p()));
    examId = made.json.id;
    examIds.push(examId);
    const blk = await as<ExamView>(admin, () => addBlock(req("", "POST", { title: "Main", timeText: "9 to 10" }), p({ id: examId })));
    blockId = blk.json.blocks[0].id;
    await as(admin, () => patchBlock(req("", "PATCH", { addDate: "2026-12-10" }), p({ id: examId, blockId })));
    await as(admin, () => patchBlock(req("", "PATCH", { addClass: "Class 5" }), p({ id: examId, blockId })));
    const cell = await as<{ exam: ExamView }>(admin, () =>
      putCell(req("", "PUT", { blockId, className: "Class 5", date: "2026-12-10", subjects: ["English"] }), p({ id: examId })),
    );
    slotId = cell.json.exam.slots[0].id;
    const circ = await as<ExamView>(admin, () => patchExam(req("", "PATCH", { status: "CIRCULATED" }), p({ id: examId })));
    expect(circ.status).toBe(200);
  });

  afterAll(async () => {
    await prisma.exam.deleteMany({ where: { id: { in: examIds } } });
    await prisma.auditLog.deleteMany({ where: { userId: admin } });
    await prisma.user.deleteMany({ where: { email: { contains: `-${stamp}@test.internal` } } });
  });

  it("refuses date sheet edits once circulated", async () => {
    const calls: Array<() => Promise<Response>> = [
      () => patchExam(req("", "PATCH", { name: "x" }), p({ id: examId })),
      () => patchExam(req("", "PATCH", { signatureMode: "BLANK" }), p({ id: examId })),
      () => addBlock(req("", "POST", { title: "More", timeText: "x" }), p({ id: examId })),
      () => patchBlock(req("", "PATCH", { timeText: "x" }), p({ id: examId, blockId })),
      () => deleteBlockRoute(req("", "DELETE"), p({ id: examId, blockId })),
      () => putCell(req("", "PUT", { blockId, className: "Class 5", date: "2026-12-10", subjects: ["Maths"] }), p({ id: examId })),
    ];
    for (const call of calls) {
      const res = await as<{ error: string }>(admin, call);
      expect(res.status).toBe(409);
      expect(res.json.error).toBe(LOCK);
    }
  });

  it("keeps paper workflow open once circulated", async () => {
    const printed = await as(admin, () => patchSlot(req("", "PATCH", { printed: true }), p({ id: examId, slotId })));
    expect(printed.status).toBe(200);
    const copy = await as<{ id: string }>(admin, () => copyExam(req("", "POST"), p({ id: examId })));
    expect(copy.status).toBe(200);
    examIds.push(copy.json.id);
  });

  it("unlocks and relocks", async () => {
    expect((await as(admin, () => patchExam(req("", "PATCH", { status: "DRAFT" }), p({ id: examId })))).status).toBe(200);
    expect((await as(admin, () => patchExam(req("", "PATCH", { name: "renamed" }), p({ id: examId })))).status).toBe(200);
    const actions = (await prisma.auditLog.findMany({ where: { entityId: examId } })).map((a) => a.action);
    expect(actions).toContain("EXAM_CIRCULATE");
    expect(actions).toContain("EXAM_UNLOCK");
  });
});
