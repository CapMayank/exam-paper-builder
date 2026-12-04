import { body, route } from "@/lib/api";
import { seatingArrangementCreateSchema } from "@/lib/schemas";
import { createArrangement } from "@/lib/seating/server";

export const POST = route(async (req, { id }, user) => createArrangement(id, await body(req, seatingArrangementCreateSchema), user), { roles: ["ADMIN", "EXAM_CELL"] });
