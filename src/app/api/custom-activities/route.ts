import { randomUUID } from "node:crypto";
import { body, HttpError, route } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { cleanEntry, CUSTOM_ACTIVITY_KIND, customEntrySchema, type CustomLibraryEntry, type StoredCustomEntry } from "@/lib/customActivities";
import { prisma } from "@/lib/prisma";

/** GET: every custom activity teachers of this school saved to the library, newest first. */
export const GET = route(async () => {
  const rows = await prisma.presetOverride.findMany({ where: { kind: CUSTOM_ACTIVITY_KIND, hidden: false }, orderBy: { createdAt: "desc" } });
  return rows.flatMap((r): CustomLibraryEntry[] => {
    const d = r.data as unknown as StoredCustomEntry | null;
    if (!d || !d.config) return [];
    return [{ ...d, id: r.presetId, createdById: r.updatedById ?? undefined, createdByName: r.updatedByName ?? undefined }];
  });
});

/** POST { name, subject, className?, text, config, marks }: saves a custom activity every teacher can add. */
export const POST = route(async (req, _params, user) => {
  const input = await body(req, customEntrySchema);
  let data: StoredCustomEntry;
  try {
    data = cleanEntry(input);
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
  const id = `ca-${randomUUID().slice(0, 8)}`;
  await prisma.presetOverride.create({
    data: { kind: CUSTOM_ACTIVITY_KIND, presetId: id, data: data as object, updatedById: user.id, updatedByName: user.name },
  });
  await recordAudit(user, "CUSTOM_ACTIVITY_CREATE", "PRESET", id, { name: data.name, subject: data.subject });
  return { ...data, id, createdById: user.id, createdByName: user.name } satisfies CustomLibraryEntry;
});
