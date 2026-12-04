import { body, route } from "@/lib/api";
import { seatingArrangementPatchSchema } from "@/lib/schemas";
import { deleteArrangement, updateArrangement } from "@/lib/seating/server";

const managers = { roles: ["ADMIN", "EXAM_CELL"] } satisfies Parameters<typeof route>[1];

export const PATCH = route(async (req, { id, arrId }, user) => updateArrangement(id, arrId, await body(req, seatingArrangementPatchSchema), user), managers);

export const DELETE = route((_req, { id, arrId }, user) => deleteArrangement(id, arrId, user), managers);
