import type { Prisma } from "@prisma/client";
import { blueprintInclude } from "@/lib/blueprints";
import { EXAM_TYPE_LABEL, type ExamType } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const copySourceInclude = { chapters: { include: { chapter: true } }, sections: true, book: true } as const;
export type CopySourceBlueprint = Prisma.BlueprintGetPayload<{ include: typeof copySourceInclude }>;

/**
 * A new blueprint with the source's sections and chapter marks, for another book, year or exam type. On another
 * book each chapter is matched by number or title; one with no match is left out.
 */
export async function copyBlueprint(
  src: CopySourceBlueprint,
  target: { name: string; bookId: string; academicSession: string; examType: string },
) {
  const targetBookId = target.bookId;
    const targetBook =
      targetBookId !== src.bookId
        ? await prisma.book.findUnique({
            where: { id: targetBookId },
            include: { chapters: true },
          })
        : null;

  return prisma.blueprint.create({
      data: {
        name: target.name,
        bookId: targetBookId,
        academicSession: target.academicSession,
        examType: target.examType,
        durationMin: src.durationMin,
        subjectCode: src.subjectCode,
        // everything else that defines the paper: language, curriculum link, language components
        language: src.language,
        curriculumTemplateId: src.curriculumTemplateId,
        curriculumVariantId: src.curriculumVariantId,
        curriculumMode: src.curriculumMode,
        verificationStatus: src.verificationStatus,
        sourceRef: src.sourceRef,
        textbookVariant: src.textbookVariant,
        blueprintVersion: src.blueprintVersion,
        componentsJson: src.componentsJson,
        chapters: {
          // a chapter with no match in the target book is left out rather than pointed at the old book's chapter
          create: src.chapters
            .map((c) => {
              const mappedId = targetBook
                ? targetBook.chapters.find(
                    (tc) =>
                      tc.number === c.chapter.number ||
                      tc.title.trim().toLowerCase() === c.chapter.title.trim().toLowerCase(),
                  )?.id
                : c.chapterId;
              return mappedId ? { chapterId: mappedId, marks: c.marks, unitKey: c.unitKey, unitTitle: c.unitTitle } : null;
            })
            .filter((c): c is { chapterId: string; marks: number; unitKey: string; unitTitle: string } => c !== null),
        },
        sections: {
          create: src.sections.map((s) => ({
            position: s.position,
            title: s.title,
            instructions: s.instructions,
            type: s.type,
            count: s.count,
            marksEach: s.marksEach,
            orChoiceMode: s.orChoiceMode || "BOARD_DEFAULT",
            orAlternativeCount: s.orAlternativeCount ?? 1,
            orSlotsJson: s.orSlotsJson || "[]",
            allowedTypesJson: s.allowedTypesJson || "[]",
            slotPlanJson: s.slotPlanJson || "[]",
            questionTitle: s.questionTitle || "",
            role: s.role,
            groupKey: s.groupKey,
          })),
        },
      },
      include: blueprintInclude,
    });

}

/** The blueprint's name for the new exam: its old exam type and year swapped for the new ones. */
export function copiedName(name: string, from: { examType: string; session: string }, to: { examType: ExamType; session: string }): string {
  const fromLabel = EXAM_TYPE_LABEL[from.examType as ExamType];
  const toLabel = EXAM_TYPE_LABEL[to.examType];
  let out = name.replace(/\[\s*20\d\d[–-]\d\d\s*\]/, `[${to.session}]`);
  const typeRe = fromLabel ? new RegExp(fromLabel.replace(/[\s-]+/g, () => String.raw`[\s-]*`), "i") : null;
  if (typeRe && typeRe.test(out)) out = out.replace(typeRe, toLabel);
  else if (!out.toLowerCase().includes(toLabel.toLowerCase())) out = `${out} — ${toLabel}`;
  return out;
}
