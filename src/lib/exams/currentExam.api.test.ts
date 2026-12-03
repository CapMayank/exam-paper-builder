import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import type { ExamView } from "./types";
import type { ExamOption } from "./currentExam";

let mockSessionUserId: string | null = null;
vi.mock("@/lib/session", () => ({
  sessionUserId: () => Promise.resolve(mockSessionUserId),
  startSession: () => Promise.resolve(),
  endSession: () => Promise.resolve(),
}));

import { POST as createExam } from "../../app/api/exams/route";
import { GET as getCurrent, PUT as putCurrent } from "../../app/api/current-exam/route";

const KEY = "currentExamId";
const stamp = `${Date.now()}`;
function req(url: string, method: string, json?: unknown) {
  return new Request(`http://localhost${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: json === undefined ? undefined : JSON.stringify(json),
  });
}
const p = () => ({ params: Promise.resolve({}) });
async function as<T>(userId: string, run: () => Promise<Response>): Promise<{ status: number; json: T }> {
  mockSessionUserId = userId;
  const res = await run();
  return { status: res.status, json: (await res.json()) as T };
}
type State = { current: ExamOption | null; exams: ExamOption[] };

describe("current exam API", () => {
  const ids = { examCell: "", teacher: "" };
  const examIds: string[] = [];
  let saved: string | null = null;

  async function makeExam(examType: string, extra: Record<string, unknown> = {}) {
    const made = await as<ExamView>(ids.examCell, () =>
      createExam(req("/api/exams", "POST", { name: `CE ${examType} ${stamp}`, examType, academicSession: "2026–27", ...extra }), p()),
    );
    expect(made.status).toBe(200);
    examIds.push(made.json.id);
    return made.json;
  }
  const read = (userId: string) => as<State>(userId, () => getCurrent(req("/api/current-exam", "GET"), p()));
  const put = (userId: string, examId: string | null) => as<{ current: ExamOption | null }>(userId, () => putCurrent(req("/api/current-exam", "PUT", { examId }), p()));

  beforeAll(async () => {
    saved = (await prisma.schoolSetting.findUnique({ where: { key: KEY } }))?.value ?? null;
    await prisma.schoolSetting.deleteMany({ where: { key: KEY } });
    for (const [key, role] of [
      ["examCell", "EXAM_CELL"],
      ["teacher", "TEACHER"],
    ] as const) {
      const u = await prisma.user.create({ data: { name: `${key} ${stamp}`, email: `cur-${key}-${stamp}@test.internal`, passwordHash: "x", role } });
      ids[key] = u.id;
    }
  });

  afterAll(async () => {
    await prisma.schoolSetting.deleteMany({ where: { key: KEY } });
    if (saved) await prisma.schoolSetting.create({ data: { key: KEY, value: saved } });
    await prisma.exam.deleteMany({ where: { id: { in: examIds } } });
    await prisma.auditLog.deleteMany({ where: { userId: { in: Object.values(ids) } } });
    await prisma.user.deleteMany({ where: { email: { contains: `-${stamp}@test.internal` } } });
  });

  it("reads no current exam when none is set", async () => {
    const r = await read(ids.teacher);
    expect(r.status).toBe(200);
    expect(r.json.current).toBeNull();
  });

  it("lets Exam Cell set it and a teacher read it", async () => {
    const exam = await makeExam("ANNUAL");
    expect((await put(ids.examCell, exam.id)).status).toBe(200);
    const r = await read(ids.teacher);
    expect(r.json.current?.id).toBe(exam.id);
    expect(r.json.current?.examType).toBe("ANNUAL");
    expect(r.json.exams.some((e) => e.id === exam.id)).toBe(true);
  });

  it("refuses a teacher setting it", async () => {
    const exam = await makeExam("QUARTERLY");
    expect((await put(ids.teacher, exam.id)).status).toBe(403);
  });

  it("refuses an unknown exam", async () => {
    expect((await put(ids.examCell, "nope")).status).toBe(404);
  });

  it("reads a deleted current exam as none", async () => {
    const exam = await makeExam("UNIT_TEST");
    await put(ids.examCell, exam.id);
    await prisma.exam.delete({ where: { id: exam.id } });
    expect((await read(ids.teacher)).json.current).toBeNull();
  });

  it("clears it", async () => {
    const exam = await makeExam("PRE_BOARD");
    await put(ids.examCell, exam.id);
    expect((await put(ids.examCell, null)).status).toBe(200);
    expect((await read(ids.teacher)).json.current).toBeNull();
  });

  it("makes a new exam current only when asked", async () => {
    const first = await makeExam("HALF_YEARLY", { makeCurrent: true });
    expect((await read(ids.teacher)).json.current?.id).toBe(first.id);
    await makeExam("ANNUAL");
    expect((await read(ids.teacher)).json.current?.id).toBe(first.id);
  });
});
