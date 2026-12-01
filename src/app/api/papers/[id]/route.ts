import { body, HttpError, route } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { assertCanModifyPaper, finaliseBlocker, loadPaperView } from "@/lib/papers";
import { prisma } from "@/lib/prisma";
import { paperUpdateSchema } from "@/lib/schemas";
import { layoutForSubject } from "@/lib/drawingPaper";
import { WORKSHEET_MODE } from "@/lib/constants";

export const GET = route(async (_req, { id }) => {
  const paper = await loadPaperView(id);
  if (!paper) throw new HttpError(404, "Paper not found");
  return paper;
});

export const PATCH = route(async (req, { id }, user) => {
  const input = await body(req, paperUpdateSchema);
  const current = await loadPaperView(id);
  if (!current) throw new HttpError(404, "Paper not found");

  assertCanModifyPaper(user, current);
  if (input.status === "FINAL" && current.status !== "FINAL") {
    const blocker = finaliseBlocker(current);
    if (blocker) throw new HttpError(409, blocker);
  }
  // Drawing papers always print on single portrait pages
  if (input.layout) input.layout = layoutForSubject(current.blueprint.book.subject, input.layout);
  await prisma.paper.update({ where: { id }, data: input });
  // A worksheet's exam type lives on its hidden blueprint too (that is where it is read from).
  if (input.examType && (current.blueprint as { curriculumMode?: string }).curriculumMode === "KG_WORKSHEET") {
    await prisma.blueprint.update({ where: { id: current.blueprintId }, data: { examType: input.examType } });
  }

  if (input.status && input.status !== current.status) {
    await recordAudit(user, "PAPER_STATUS_CHANGE", "PAPER", id, {
      title: current.title,
      from: current.status,
      to: input.status,
    });
  } else {
    await recordAudit(user, "PAPER_UPDATE", "PAPER", id, {
      title: input.title ?? current.title,
      updatedFields: Object.keys(input),
    });
  }

  return loadPaperView(id);
});

export const DELETE = route(async (_req, { id }, user) => {
  const paper = await prisma.paper.findUnique({
    where: { id },
    select: {
      status: true,
      title: true,
      createdById: true,
      blueprint: { select: { curriculumMode: true, book: { select: { className: true, subject: true } } } },
      items: { select: { questionId: true, orQuestionId: true } },
    },
  });
  if (!paper) throw new HttpError(404, "Paper not found");
  assertCanModifyPaper(user, paper);
  await prisma.paper.delete({ where: { id } });

  // A Nursery–KG worksheet's activities are made for it alone (they cannot be reused), so they leave the
  // question bank with it, unless another paper (a copy of the worksheet) still uses them.
  if (paper.blueprint.curriculumMode === WORKSHEET_MODE) {
    const ids = paper.items.flatMap((it) => (it.orQuestionId ? [it.questionId, it.orQuestionId] : [it.questionId]));
    if (ids.length) {
      await prisma.question.deleteMany({
        where: { id: { in: ids }, paperQuestions: { none: {} }, orPaperQuestions: { none: {} } },
      });
    }
  }

  // Clean up any unreferenced shuffled variant questions created for this paper
  await prisma.question.deleteMany({
    where: {
      subpartsJson: { contains: `"_paperId":"${id}"` },
      paperQuestions: { none: {} },
      orPaperQuestions: { none: {} },
    },
  });

  await recordAudit(user, "PAPER_UPDATE", "PAPER", id, {
    title: paper.title,
    action: "DELETED",
  });
});
