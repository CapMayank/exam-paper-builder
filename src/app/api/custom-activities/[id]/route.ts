import { body, HttpError, route } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { canManage, cleanEntry, CUSTOM_ACTIVITY_KIND, customEntrySchema, type CustomLibraryEntry, type StoredCustomEntry } from "@/lib/customActivities";
import { prisma } from "@/lib/prisma";

const FORBIDDEN = "Only the teacher who saved this activity, or an administrator, can change it";

async function load(id: string) {
  const row = await prisma.presetOverride.findUnique({ where: { kind_presetId: { kind: CUSTOM_ACTIVITY_KIND, presetId: id } } });
  if (!row || !row.data) throw new HttpError(404, "This activity is no longer in the library");
  return row;
}

/** PATCH: renames it, moves it to another subject or replaces its content – by its saver or an administrator. */
export const PATCH = route(async (req, { id }, user) => {
  const row = await load(id);
  if (!canManage({ createdById: row.updatedById ?? undefined }, user)) throw new HttpError(403, FORBIDDEN);
  const patch = await body(req, customEntrySchema.partial());
  let data: StoredCustomEntry;
  try {
    data = cleanEntry({ ...(row.data as unknown as StoredCustomEntry), ...patch });
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
  // keep the original saver, so their right to change it stays theirs
  await prisma.presetOverride.update({ where: { id: row.id }, data: { data: data as object } });
  await recordAudit(user, "CUSTOM_ACTIVITY_UPDATE", "PRESET", id, { name: data.name, subject: data.subject });
  return { ...data, id, createdById: row.updatedById ?? undefined, createdByName: row.updatedByName ?? undefined } satisfies CustomLibraryEntry;
});

/** DELETE: removes it from the library. Worksheets that used it keep their copy. */
export const DELETE = route(async (_req, { id }, user) => {
  const row = await load(id);
  if (!canManage({ createdById: row.updatedById ?? undefined }, user)) throw new HttpError(403, "Only the teacher who saved this activity, or an administrator, can remove it");
  await prisma.presetOverride.delete({ where: { id: row.id } });
  await recordAudit(user, "CUSTOM_ACTIVITY_DELETE", "PRESET", id, {});
  return { ok: true };
});
