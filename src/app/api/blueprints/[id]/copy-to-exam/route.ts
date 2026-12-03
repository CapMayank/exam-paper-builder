import { normalizeSession } from "@/lib/academicSessionUtils";
import { body, HttpError, route } from "@/lib/api";
import { blueprintInclude } from "@/lib/blueprints";
import { recordAudit } from "@/lib/audit";
import { copiedName, copyBlueprint, copySourceInclude } from "@/lib/blueprintCopy";
import { assertCanManageBook } from "@/lib/papers";
import { prisma } from "@/lib/prisma";
import { copyBlueprintToExamSchema } from "@/lib/schemas";

/** Copy a blueprint into another exam (type + year) — what "Copy from …" in New paper does. */
export const POST = route(async (req, { id }, user) => {
  const input = await body(req, copyBlueprintToExamSchema);
  const src = await prisma.blueprint.findUnique({ where: { id }, include: copySourceInclude });
  if (!src) throw new HttpError(404, "Blueprint not found");
  const book = await assertCanManageBook(user, input.bookId);
  if (book.className !== src.book.className || book.subject !== src.book.subject) {
    throw new HttpError(400, "The copy must stay on the same class and subject");
  }
  if (normalizeSession(book.academicSession) !== normalizeSession(input.academicSession)) {
    throw new HttpError(400, "The copy must go on the exam year's book");
  }
  // a second click, or another tab, gets the copy the exam already has rather than a duplicate
  const existing = await prisma.blueprint.findMany({ where: { bookId: book.id, examType: input.examType }, include: blueprintInclude });
  const already = existing.find((b) => normalizeSession(b.academicSession) === normalizeSession(input.academicSession));
  if (already) return already;
  const created = await copyBlueprint(src, {
    name: copiedName(src.name, { examType: src.examType, session: src.academicSession }, { examType: input.examType, session: input.academicSession }),
    bookId: book.id,
    academicSession: input.academicSession,
    examType: input.examType,
  });
  await recordAudit(user, "API_CHANGE", "BLUEPRINT", created.id, { copiedFrom: src.id, examType: input.examType, academicSession: input.academicSession });
  return created;
});
