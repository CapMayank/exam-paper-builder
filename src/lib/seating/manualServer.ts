import "server-only";
import { HttpError, type SessionUser } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { manualProblems, type ManualRow } from "./manual";

export type ManualSheet = { id: string; name: string; rows: ManualRow[]; updatedAt: string };
export type ManualSheetInput = { name: string; rows: ManualRow[] };

type Row = { id: string; name: string; rowsJson: string; updatedAt: Date };
function view(r: Row): ManualSheet {
  let rows: ManualRow[] = [];
  try {
    const parsed: unknown = JSON.parse(r.rowsJson);
    if (Array.isArray(parsed)) rows = parsed as ManualRow[];
  } catch {
    rows = [];
  }
  return { id: r.id, name: r.name, rows, updatedAt: r.updatedAt.toISOString() };
}

async function requireExam(examId: string) {
  const exam = await prisma.exam.findUnique({ where: { id: examId }, select: { id: true } });
  if (!exam) throw new HttpError(404, "Exam not found");
}
async function requireSheet(examId: string, id: string) {
  const r = await prisma.seatingManualSheet.findFirst({ where: { id, examId } });
  if (!r) throw new HttpError(404, "Sheet not found");
  return r;
}
function check(input: ManualSheetInput) {
  const problems = manualProblems(input.rows);
  if (problems.length) throw new HttpError(400, problems.map((p) => (p.row < 0 ? p.message : `Row ${p.row + 1}: ${p.message}`)).join(" "));
}
const audit = (user: SessionUser, examId: string, what: string, details: Record<string, unknown>) =>
  recordAudit(user, "SEATING_UPDATE", "EXAM", examId, { what, ...details });

export async function listManualSheets(examId: string): Promise<ManualSheet[]> {
  await requireExam(examId);
  const rows = await prisma.seatingManualSheet.findMany({ where: { examId }, orderBy: { createdAt: "asc" } });
  return rows.map(view);
}

export async function getManualSheet(examId: string, id: string): Promise<ManualSheet> {
  return view(await requireSheet(examId, id));
}

export async function createManualSheet(examId: string, input: ManualSheetInput, user: SessionUser): Promise<ManualSheet> {
  await requireExam(examId);
  check(input);
  const r = await prisma.seatingManualSheet.create({ data: { examId, name: input.name, rowsJson: JSON.stringify(input.rows) } });
  await audit(user, examId, "manual sheet created", { sheetId: r.id, name: r.name, rows: input.rows.length });
  return view(r);
}

export async function updateManualSheet(examId: string, id: string, input: ManualSheetInput, user: SessionUser): Promise<ManualSheet> {
  await requireSheet(examId, id);
  check(input);
  const r = await prisma.seatingManualSheet.update({ where: { id }, data: { name: input.name, rowsJson: JSON.stringify(input.rows) } });
  await audit(user, examId, "manual sheet saved", { sheetId: id, name: r.name, rows: input.rows.length });
  return view(r);
}

export async function deleteManualSheet(examId: string, id: string, user: SessionUser): Promise<{ ok: true }> {
  const r = await requireSheet(examId, id);
  await prisma.seatingManualSheet.delete({ where: { id } });
  await audit(user, examId, "manual sheet deleted", { sheetId: id, name: r.name });
  return { ok: true };
}
