import { body, route } from "@/lib/api";
import { seatingRevisionSchema } from "@/lib/schemas";
import { saveRevision } from "@/lib/seating/server";

export const POST = route(async (req, { id, arrId }, user) => saveRevision(id, arrId, await body(req, seatingRevisionSchema), user), { roles: ["ADMIN", "EXAM_CELL"] });
