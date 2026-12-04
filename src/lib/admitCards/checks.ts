import type { ExamView } from "@/lib/exams/types";
import { subjectRows } from "./layout";
import type { RowIssue, Student } from "./students";

export type Issue = {
  level: "block" | "warn";
  code:
    | "DRAFT" | "NO_PAPERS" | "MIXED_CLASSES" | "DUPLICATE_ROLL" | "NO_ROLL"
    | "NO_NAME" | "NO_DOB" | "NO_PHOTO" | "NO_PHOTO_FOLDER" | "NO_SIGNATURE" | "NO_STUDENTS";
  message: string;
  rows?: number[];
};

const PHOTO_EXT = /\.(jpe?g|png)$/i;

/** Lowercase base name (no extension) -> original file name. Only jpg/jpeg/png. */
export function photoIndex(fileNames: string[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const name of fileNames) {
    if (!PHOTO_EXT.test(name)) continue;
    const key = name.replace(PHOTO_EXT, "").toLowerCase();
    if (!index.has(key)) index.set(key, name);
  }
  return index;
}

export function photoFor(student: Student, index: Map<string, string>): string | null {
  for (const key of student.photoKeys) {
    const hit = index.get(key);
    if (hit) return hit;
  }
  return null;
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function rowsOf(rowIssues: RowIssue[], problem: RowIssue["problem"]): number[] {
  return rowIssues.filter((r) => r.problem === problem).map((r) => r.row).sort((a, b) => a - b);
}

export function checkAdmitCards(input: {
  exam: ExamView;
  className: string | null;
  students: Student[];
  classValues: string[];
  rowIssues: RowIssue[];
  photos: Map<string, string> | null;
  signatureMissing: boolean;
}): { issues: Issue[]; matchedPhotos: number; canPrint: boolean } {
  const { exam, className, students, classValues, rowIssues, photos, signatureMissing } = input;
  const issues: Issue[] = [];

  if (exam.status === "DRAFT") {
    issues.push({ level: "block", code: "DRAFT", message: "Mark the date sheet circulated first" });
  }
  if (!className || subjectRows(exam, className).length === 0) {
    issues.push({
      level: "block",
      code: "NO_PAPERS",
      message: className ? `${className} has no papers on the date sheet` : "Choose the class from the dropdown",
    });
  }
  if (classValues.length > 1) {
    issues.push({ level: "block", code: "MIXED_CLASSES", message: `This file mixes classes: ${classValues.join(", ")}` });
  }
  if (students.length === 0) {
    issues.push({ level: "block", code: "NO_STUDENTS", message: "No students found in this file" });
  }

  const byRoll = new Map<number, number[]>();
  for (const s of students) byRoll.set(s.roll, [...(byRoll.get(s.roll) ?? []), s.row]);
  for (const [roll, rows] of byRoll) {
    if (rows.length < 2) continue;
    const sorted = [...rows].sort((a, b) => a - b);
    const list = sorted.length === 2 ? `${sorted[0]} and ${sorted[1]}` : `${sorted.slice(0, -1).join(", ")} and ${sorted[sorted.length - 1]}`;
    issues.push({ level: "block", code: "DUPLICATE_ROLL", message: `Roll ${roll} is on rows ${list}`, rows: sorted });
  }

  const noRoll = rowsOf(rowIssues, "NO_ROLL");
  if (noRoll.length) {
    issues.push({ level: "block", code: "NO_ROLL", message: `No roll number on ${plural(noRoll.length, "row", "rows")} ${noRoll.join(", ")}`, rows: noRoll });
  }
  const noName = rowsOf(rowIssues, "NO_NAME");
  if (noName.length) {
    issues.push({ level: "block", code: "NO_NAME", message: `No student name on ${plural(noName.length, "row", "rows")} ${noName.join(", ")}`, rows: noName });
  }
  const noDob = rowsOf(rowIssues, "NO_DOB");
  if (noDob.length) {
    issues.push({ level: "warn", code: "NO_DOB", message: `No date of birth on ${plural(noDob.length, "row", "rows")} ${noDob.join(", ")}`, rows: noDob });
  }

  let matchedPhotos = 0;
  if (photos) {
    const missing = students.filter((s) => photoFor(s, photos) === null);
    matchedPhotos = students.length - missing.length;
    if (missing.length) {
      issues.push({
        level: "warn",
        code: "NO_PHOTO",
        message: `No photo for ${missing.length} ${plural(missing.length, "student", "students")}`,
        rows: missing.map((s) => s.row),
      });
    }
  }

  if (!photos && students.length > 0) {
    issues.push({ level: "warn", code: "NO_PHOTO_FOLDER", message: "Photos folder not chosen — every card will print with an empty photo box" });
  }

  if (signatureMissing) {
    issues.push({ level: "warn", code: "NO_SIGNATURE", message: "No signature image uploaded; the signature box will be blank" });
  }

  return { issues, matchedPhotos, canPrint: !issues.some((i) => i.level === "block") };
}
