import { body, route } from "@/lib/api";
import { seatingRevisionActionSchema, seatingRevisionSeatsSchema } from "@/lib/schemas";
import { makeCurrent, updateRevisionSeats } from "@/lib/seating/server";

const managers = { roles: ["ADMIN", "EXAM_CELL"] } satisfies Parameters<typeof route>[1];

/** PATCH { seats } edits the newest (or current) revision. */
export const PATCH = route(async (req, { id, arrId, revId }, user) => updateRevisionSeats(id, arrId, revId, (await body(req, seatingRevisionSeatsSchema)).seats, user), managers);

/** POST { makeCurrent: true } marks this revision as the current one. */
export const POST = route(async (req, { id, arrId, revId }, user) => {
  await body(req, seatingRevisionActionSchema);
  return makeCurrent(id, arrId, revId, user);
}, managers);
