import "server-only";
import { HttpError, type SessionUser } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { EXAM_TYPES, type ExamType } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

/** The school-wide exam everyone works on by default (one SchoolSetting row; missing = no current exam). */
const KEY = "currentExamId";

export type ExamOption = { id: string; name: string; examType: ExamType; academicSession: string };

const select = { id: true, name: true, examType: true, academicSession: true } as const;
const asOption = (e: { id: string; name: string; examType: string; academicSession: string }): ExamOption => ({ ...e, examType: e.examType as ExamType });

export async function getCurrentExamState(): Promise<{ current: ExamOption | null; exams: ExamOption[] }> {
  const [row, all] = await Promise.all([prisma.schoolSetting.findUnique({ where: { key: KEY } }), prisma.exam.findMany({ select })]);
  const order = (t: string) => (EXAM_TYPES as readonly string[]).indexOf(t);
  const exams = all
    .map(asOption)
    .sort((a, b) => b.academicSession.localeCompare(a.academicSession) || order(a.examType) - order(b.examType));
  // a deleted exam leaves the setting behind: it then reads as no current exam
  const current = exams.find((e) => e.id === row?.value) ?? null;
  return { current, exams };
}

export async function setCurrentExam(examId: string | null, user: SessionUser): Promise<{ current: ExamOption | null }> {
  if (!examId) {
    await prisma.schoolSetting.deleteMany({ where: { key: KEY } });
    await recordAudit(user, "EXAM_UPDATE", "SYSTEM", null, { currentExam: "cleared" });
    return { current: null };
  }
  const exam = await prisma.exam.findUnique({ where: { id: examId }, select });
  if (!exam) throw new HttpError(404, "Exam not found");
  await prisma.schoolSetting.upsert({ where: { key: KEY }, create: { key: KEY, value: exam.id }, update: { value: exam.id } });
  await recordAudit(user, "EXAM_UPDATE", "EXAM", exam.id, { currentExam: `${exam.name} ${exam.academicSession}` });
  return { current: asOption(exam) };
}
