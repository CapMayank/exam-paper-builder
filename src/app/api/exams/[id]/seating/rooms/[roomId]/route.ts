import { body, route } from "@/lib/api";
import { seatingRoomPatchSchema } from "@/lib/schemas";
import { copyRoom, deleteRoom, updateRoom } from "@/lib/seating/server";

const managers = { roles: ["ADMIN", "EXAM_CELL"] } satisfies Parameters<typeof route>[1];

export const PATCH = route(async (req, { id, roomId }, user) => updateRoom(id, roomId, await body(req, seatingRoomPatchSchema), user), managers);

export const DELETE = route((_req, { id, roomId }, user) => deleteRoom(id, roomId, user), managers);

/** POST copies this room. */
export const POST = route((_req, { id, roomId }, user) => copyRoom(id, roomId, user), managers);
