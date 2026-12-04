import { body, route } from "@/lib/api";
import { seatingRoomSchema } from "@/lib/schemas";
import { copyRoomsFromExam, createRoom } from "@/lib/seating/server";

/** POST a new room, or { copyFromExamId } to copy every room of another exam. */
export const POST = route(
  async (req, { id }, user) => {
    const input = await body(req, seatingRoomSchema);
    return "copyFromExamId" in input ? copyRoomsFromExam(id, input.copyFromExamId, user) : createRoom(id, input, user);
  },
  { roles: ["ADMIN", "EXAM_CELL"] },
);
