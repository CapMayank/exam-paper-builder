import { body, route } from "@/lib/api";
import { seatingManualSheetSchema } from "@/lib/schemas";
import { createManualSheet, listManualSheets } from "@/lib/seating/manualServer";

const managers = { roles: ["ADMIN", "EXAM_CELL"] } satisfies Parameters<typeof route>[1];

export const GET = route((_req, { id }) => listManualSheets(id), managers);

export const POST = route(async (req, { id }, user) => createManualSheet(id, await body(req, seatingManualSheetSchema), user), managers);
