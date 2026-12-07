import { body, route } from "@/lib/api";
import { seatingManualSheetSchema } from "@/lib/schemas";
import { deleteManualSheet, getManualSheet, updateManualSheet } from "@/lib/seating/manualServer";

const managers = { roles: ["ADMIN", "EXAM_CELL"] } satisfies Parameters<typeof route>[1];

export const GET = route((_req, { id, sheetId }) => getManualSheet(id, sheetId), managers);

export const PUT = route(async (req, { id, sheetId }, user) => updateManualSheet(id, sheetId, await body(req, seatingManualSheetSchema), user), managers);

export const DELETE = route((_req, { id, sheetId }, user) => deleteManualSheet(id, sheetId, user), managers);
