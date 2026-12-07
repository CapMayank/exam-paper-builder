import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import type { ExamView } from "@/lib/exams/types";
import type { ManualSheet } from "./manualServer";

let mockSessionUserId: string | null = null;
vi.mock("@/lib/session", () => ({
  sessionUserId: () => Promise.resolve(mockSessionUserId),
  startSession: () => Promise.resolve(),
  endSession: () => Promise.resolve(),
}));

import { POST as createExam } from "../../app/api/exams/route";
import { GET as listSheets, POST as postSheet } from "../../app/api/exams/[id]/seating/manual/route";
import { DELETE as deleteSheet, GET as getSheet, PUT as putSheet } from "../../app/api/exams/[id]/seating/manual/[sheetId]/route";

const stamp = `${Date.now()}`;
const req = (method: string, json?: unknown) =>
  new Request("http://localhost/api/exams/x/seating/manual", { method, headers: { "Content-Type": "application/json" }, body: json === undefined ? undefined : JSON.stringify(json) });
const p = (params: Record<string, string> = {}) => ({ params: Promise.resolve(params) });
async function as<T = unknown>(userId: string, run: () => Promise<Response>): Promise<{ status: number; json: T }> {
  mockSessionUserId = userId;
  const res = await run();
  return { status: res.status, json: (await res.json()) as T };
}
const row = (room: string, className: string, from: string, to: string, leaveOut: string[] = []) => ({ room, className, from, to, leaveOut });

describe("manual seating sheets API", () => {
  let admin = "";
  let teacher = "";
  const examIds: string[] = [];
  const exam = async (name: string) => {
    const made = await as<ExamView>(admin, () => createExam(req("POST", { name: `${name} ${stamp}`, examType: "UNIT_TEST", academicSession: "2026–27" }), p()));
    examIds.push(made.json.id);
    return made.json.id;
  };

  beforeAll(async () => {
    admin = (await prisma.user.create({ data: { name: `man ${stamp}`, email: `man-admin-${stamp}@test.internal`, passwordHash: "x", role: "ADMIN" } })).id;
    teacher = (await prisma.user.create({ data: { name: `manT ${stamp}`, email: `man-teacher-${stamp}@test.internal`, passwordHash: "x", role: "TEACHER" } })).id;
  });
  afterAll(async () => {
    await prisma.exam.deleteMany({ where: { id: { in: examIds } } });
    await prisma.auditLog.deleteMany({ where: { userId: { in: [admin, teacher] } } });
    await prisma.user.deleteMany({ where: { email: { contains: `-${stamp}@test.internal` } } });
  });

  it("creates, lists, saves, reads and deletes a sheet", async () => {
    const id = await exam("Manual");
    const made = await as<ManualSheet>(admin, () => postSheet(req("POST", { name: "Monday", rows: [row("Room 5", "9A", "0901", "0920", ["0907"])] }), p({ id })));
    expect(made.status).toBe(200);
    expect(made.json.rows[0]).toEqual(row("Room 5", "9A", "0901", "0920", ["0907"]));
    const sheetId = made.json.id;

    const list = await as<ManualSheet[]>(admin, () => listSheets(req("GET"), p({ id })));
    expect(list.json.map((s) => s.name)).toEqual(["Monday"]);

    const saved = await as<ManualSheet>(admin, () => putSheet(req("PUT", { name: "Monday morning", rows: [row("Hall", "9A", "901", "940")] }), p({ id, sheetId })));
    expect(saved.status).toBe(200);
    const read = await as<ManualSheet>(admin, () => getSheet(req("GET"), p({ id, sheetId })));
    expect(read.json).toMatchObject({ name: "Monday morning", rows: [row("Hall", "9A", "901", "940")] });

    expect((await as(admin, () => deleteSheet(req("DELETE"), p({ id, sheetId })))).status).toBe(200);
    expect((await as(admin, () => getSheet(req("GET"), p({ id, sheetId })))).status).toBe(404);
  });

  it("refuses a roll typed in two rows", async () => {
    const id = await exam("Manual dup");
    const r = await as<{ error: string }>(admin, () => postSheet(req("POST", { name: "Bad", rows: [row("R1", "9A", "901", "920"), row("R2", "9B", "915", "930")] }), p({ id })));
    expect(r.status).toBe(400);
    expect(r.json.error).toContain("Row 2");
  });

  it("does not show one exam's sheet under another exam", async () => {
    const a = await exam("Manual A");
    const b = await exam("Manual B");
    const made = await as<ManualSheet>(admin, () => postSheet(req("POST", { name: "Only A", rows: [] }), p({ id: a })));
    expect((await as(admin, () => getSheet(req("GET"), p({ id: b, sheetId: made.json.id })))).status).toBe(404);
    expect((await as(admin, () => putSheet(req("PUT", { name: "x", rows: [] }), p({ id: b, sheetId: made.json.id })))).status).toBe(404);
  });

  it("rejects a Teacher", async () => {
    const id = await exam("Manual T");
    expect((await as(teacher, () => listSheets(req("GET"), p({ id })))).status).toBe(403);
  });
});
