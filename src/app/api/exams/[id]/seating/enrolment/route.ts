import { body, route } from "@/lib/api";
import { seatingEnrolmentPrefillSchema, seatingEnrolmentSchema } from "@/lib/schemas";
import { prefillEnrolmentFromExam, saveEnrolment } from "@/lib/seating/server";

const managers = { roles: ["ADMIN", "EXAM_CELL"] } satisfies Parameters<typeof route>[1];

/** PUT replaces the whole roll list. */
export const PUT = route(async (req, { id }, user) => saveEnrolment(id, (await body(req, seatingEnrolmentSchema)).classes, user), managers);

/** POST { fromExamId } copies another exam's roll list here. */
export const POST = route(async (req, { id }, user) => prefillEnrolmentFromExam(id, (await body(req, seatingEnrolmentPrefillSchema)).fromExamId, user), managers);
