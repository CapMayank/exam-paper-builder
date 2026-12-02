import { body, HttpError, route } from "@/lib/api";
import { copyBlueprint, copySourceInclude } from "@/lib/blueprintCopy";
import { prisma } from "@/lib/prisma";
import { rolloverBlueprintsSchema } from "@/lib/schemas";

export const POST = route(
  async (req) => {
  const { sourceBlueprintIds, targetAcademicSession, namePrefix, targetBookIdMap } = await body(
    req,
    rolloverBlueprintsSchema,
  );
  const normalizedSession = targetAcademicSession.replace(/-/g, "–").trim();

  const sources = await prisma.blueprint.findMany({
    where: { id: { in: sourceBlueprintIds } },
    include: copySourceInclude,
  });

  if (sources.length === 0) {
    throw new HttpError(404, "None of the requested blueprints were found");
  }

  const createdBlueprints = [];

  for (const src of sources) {
    // Generate new name: replace old session pattern e.g. [2025–26] or prepend [2026–27]
    let newName = src.name;
    const sessionTagRegex = /\[\s*20\d\d[–-]\d\d\s*\]\s*/;
    if (sessionTagRegex.test(newName)) {
      newName = newName.replace(sessionTagRegex, `[${normalizedSession}] `);
    } else if (namePrefix) {
      newName = `${namePrefix}${newName}`;
    } else {
      newName = `[${normalizedSession}] ${newName}`;
    }

    const created = await copyBlueprint(src, {
      name: newName,
      bookId: targetBookIdMap?.[src.bookId] || src.bookId,
      academicSession: normalizedSession,
      examType: src.examType,
    });

    createdBlueprints.push(created);
  }

  return {
    count: createdBlueprints.length,
    targetAcademicSession: normalizedSession,
    blueprints: createdBlueprints,
  };
  },
  { roles: ["ADMIN"] },
);
