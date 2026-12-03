import { body, route } from "@/lib/api";
import { getCurrentExamState, setCurrentExam } from "@/lib/exams/currentExam";
import { currentExamSchema } from "@/lib/schemas";

/** The school's current exam and every exam to switch to — read by everyone, set by Admin and Exam Cell. */
export const GET = route(() => getCurrentExamState());

export const PUT = route(async (req, _params, user) => setCurrentExam((await body(req, currentExamSchema)).examId, user), {
  roles: ["ADMIN", "EXAM_CELL"],
});
