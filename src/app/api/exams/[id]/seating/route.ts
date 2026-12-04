import { route } from "@/lib/api";
import { loadSeating } from "@/lib/seating/server";

export const GET = route((_req, { id }) => loadSeating(id), { roles: ["ADMIN", "EXAM_CELL"] });
