import { z } from "zod";
import { body, route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { nameFromFilename, OTHER_CATEGORY, tagsFromString, tagsToString, type LibraryPicture } from "@/lib/pictureLibrary";
import { labelPictureWithAi } from "@/lib/pictureLabelAi";

const UPLOAD_URL = /^\/api\/uploads\/[\w-]+\.(png|jpe?g|webp|gif|svg)$/i;

type Row = { id: string; url: string; name: string; category: string; tags: string; subject: string; uploadedByName: string; uploadedById: string | null };
const toDto = (r: Row): LibraryPicture & { uploadedById: string | null } => ({ ...r, tags: tagsFromString(r.tags) });

/** GET: the school's picture library, most recently used first. Every teacher sees every picture. */
export const GET = route(async () => {
  const rows = await prisma.picture.findMany({ orderBy: { lastUsedAt: "desc" }, take: 500 });
  return rows.map(toDto);
});

/**
 * POST { url, fileName, subject? }: files an uploaded picture in the library. The AI names and sorts it when on;
 * otherwise it is named from the file and put under Other. A picture already filed is just moved to the front.
 */
export const POST = route(async (req, _params, user) => {
  const input = await body(
    req,
    z.object({ url: z.string().regex(UPLOAD_URL, "Not an uploaded picture"), fileName: z.string().max(200).default(""), subject: z.string().max(80).default("") }),
  );
  const existing = await prisma.picture.findUnique({ where: { url: input.url } });
  if (existing) return toDto(await prisma.picture.update({ where: { id: existing.id }, data: { lastUsedAt: new Date() } }));

  const fallback = nameFromFilename(input.fileName);
  const label = await labelPictureWithAi(input.url, fallback, req.headers.get("x-gemini-api-key"));
  const row = await prisma.picture.create({
    data: {
      url: input.url,
      name: label?.name ?? fallback,
      category: label?.category ?? OTHER_CATEGORY,
      tags: tagsToString(label?.tags ?? []),
      subject: input.subject,
      labelledByAi: Boolean(label),
      uploadedById: user.id,
      uploadedByName: user.name,
    },
  });
  return toDto(row);
});
