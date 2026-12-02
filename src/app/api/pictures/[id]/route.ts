import { z } from "zod";
import { body, HttpError, route } from "@/lib/api";
import { isAdmin } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { PICTURE_CATEGORIES, tagsFromString } from "@/lib/pictureLibrary";

async function find(id: string) {
  const row = await prisma.picture.findUnique({ where: { id } });
  if (!row) throw new HttpError(404, "Picture not found");
  return row;
}

/** PATCH { name?, category?, used? }: any teacher may rename or re-sort a picture; `used` moves it to the front. */
export const PATCH = route(async (req, params) => {
  const input = await body(
    req,
    z.object({ name: z.string().trim().min(1).max(60).optional(), category: z.enum(PICTURE_CATEGORIES).optional(), used: z.boolean().optional() }),
  );
  await find(params.id);
  const row = await prisma.picture.update({
    where: { id: params.id },
    data: { ...(input.name ? { name: input.name } : {}), ...(input.category ? { category: input.category } : {}), ...(input.used ? { lastUsedAt: new Date() } : {}) },
  });
  return { ...row, tags: tagsFromString(row.tags) };
});

/** DELETE: takes a picture out of the library (its uploader or an Admin). The file stays: worksheets may use it. */
export const DELETE = route(async (_req, params, user) => {
  const row = await find(params.id);
  if (row.uploadedById !== user.id && !isAdmin(user)) throw new HttpError(403, "Only the teacher who added it or an Admin can remove it");
  await prisma.picture.delete({ where: { id: params.id } });
  return { ok: true };
});
