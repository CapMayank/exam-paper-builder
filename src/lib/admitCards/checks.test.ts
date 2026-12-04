import { describe, expect, it } from "vitest";
import type { ExamView } from "@/lib/exams/types";
import type { Student } from "./students";
import { checkAdmitCards, photoFor, photoIndex } from "./checks";

function exam(status: "DRAFT" | "CIRCULATED" = "CIRCULATED"): ExamView {
  return {
    status,
    blocks: [{ id: "b1", title: "Morning", position: 0, timeText: "8:00 AM to 10:00 AM", dates: [], classes: ["Class 10"] }],
    slots: [{ className: "Class 10", subject: "Hindi", examDate: "2026-12-10", blockId: "b1" }],
  } as unknown as ExamView;
}

function student(row: number, roll: number, extra: Partial<Student> = {}): Student {
  return { row, roll, enrol: `E${roll}`, name: `Student ${roll}`, father: "Father", classValue: "10th", dob: "01-01-2010", photoKeys: [`p${roll}`], ...extra };
}

function input(over: Partial<Parameters<typeof checkAdmitCards>[0]> = {}): Parameters<typeof checkAdmitCards>[0] {
  return {
    exam: exam(),
    className: "Class 10",
    students: [student(2, 1001), student(3, 1002)],
    classValues: ["10th"],
    rowIssues: [],
    photos: new Map([["p1001", "p1001.jpg"], ["p1002", "p1002.jpg"]]),
    signatureMissing: false,
    ...over,
  };
}

const codes = (r: ReturnType<typeof checkAdmitCards>) => r.issues.map((i) => i.code);

describe("checkAdmitCards", () => {
  it("passes a clean input", () => {
    expect(checkAdmitCards(input())).toEqual({ issues: [], matchedPhotos: 2, canPrint: true });
  });

  it("blocks a draft exam", () => {
    const r = checkAdmitCards(input({ exam: exam("DRAFT") }));
    expect(r.canPrint).toBe(false);
    expect(r.issues[0]).toMatchObject({ level: "block", code: "DRAFT", message: "Mark the date sheet circulated first" });
  });

  it("blocks duplicate rolls and lists rows", () => {
    const r = checkAdmitCards(input({ students: [student(2, 7), student(5, 7720701014), student(9, 7720701014)] }));
    const dup = r.issues.find((i) => i.code === "DUPLICATE_ROLL");
    expect(dup).toMatchObject({ level: "block", rows: [5, 9], message: "Roll 7720701014 is on rows 5 and 9" });
    expect(r.canPrint).toBe(false);
  });

  it("blocks mixed classes", () => {
    const r = checkAdmitCards(input({ classValues: ["9th", "10th"] }));
    expect(r.issues.find((i) => i.code === "MIXED_CLASSES")).toMatchObject({ level: "block", message: "This file mixes classes: 9th, 10th" });
    expect(r.canPrint).toBe(false);
  });

  it("blocks when the class has no papers or is unknown", () => {
    const r = checkAdmitCards(input({ className: "Class 9" }));
    expect(r.issues.find((i) => i.code === "NO_PAPERS")).toMatchObject({ level: "block", message: "Class 9 has no papers on the date sheet" });
    expect(checkAdmitCards(input({ className: null })).issues.find((i) => i.code === "NO_PAPERS")?.message).toBe("Choose the class from the dropdown");
  });

  it("blocks zero students", () => {
    const r = checkAdmitCards(input({ students: [] }));
    expect(codes(r)).toContain("NO_STUDENTS");
    expect(r.canPrint).toBe(false);
  });

  it("blocks NO_ROLL and NO_NAME, warns NO_DOB, with rows", () => {
    const r = checkAdmitCards(input({
      rowIssues: [
        { row: 4, problem: "NO_ROLL" },
        { row: 3, problem: "NO_NAME" },
        { row: 2, problem: "NO_DOB" },
        { row: 6, problem: "NO_DOB" },
      ],
    }));
    const by = (c: string) => r.issues.find((i) => i.code === c);
    expect(by("NO_ROLL")).toMatchObject({ level: "block", rows: [4] });
    expect(by("NO_NAME")).toMatchObject({ level: "block", rows: [3] });
    expect(by("NO_DOB")).toMatchObject({ level: "warn", rows: [2, 6] });
    expect(r.canPrint).toBe(false);
  });

  it("warns, not blocks, when no photos match", () => {
    const students = [student(2, 1001), student(3, 1004), student(4, 1009)];
    const r = checkAdmitCards(input({ students, photos: new Map() }));
    expect(r.matchedPhotos).toBe(0);
    expect(r.canPrint).toBe(true);
    expect(r.issues).toEqual([
      { level: "warn", code: "NO_PHOTO", message: "No photo for 3 students", rows: [2, 3, 4] },
    ]);
  });

  it("counts matched photos", () => {
    const photos = photoIndex(["p1001.jpg"]);
    const r = checkAdmitCards(input({ photos }));
    expect(r.matchedPhotos).toBe(1);
    expect(r.issues[0]).toMatchObject({ code: "NO_PHOTO", message: "No photo for 1 student" });
  });

  it("warns when the photos folder was never chosen, only if there are students", () => {
    const r = checkAdmitCards(input({ photos: null }));
    expect(r.issues).toEqual([{ level: "warn", code: "NO_PHOTO_FOLDER", message: "Photos folder not chosen — every card will print with an empty photo box" }]);
    expect(r.canPrint).toBe(true);
    expect(codes(checkAdmitCards(input({ students: [], photos: null })))).not.toContain("NO_PHOTO_FOLDER");
  });

  it("warns when the signature is missing", () => {
    const r = checkAdmitCards(input({ signatureMissing: true }));
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0]).toMatchObject({ level: "warn", code: "NO_SIGNATURE" });
    expect(r.canPrint).toBe(true);
  });
});

describe("photoIndex / photoFor", () => {
  it("matches case-insensitively across extensions and ignores other files", () => {
    const idx = photoIndex(["DSC06607.JPG", "other.jpeg", "Thumbs.db", "notes.txt", "noext"]);
    expect(idx.get("dsc06607")).toBe("DSC06607.JPG");
    expect(idx.has("thumbs")).toBe(false);
    expect(photoFor(student(2, 1, { photoKeys: ["dsc06607"] }), idx)).toBe("DSC06607.JPG");
    expect(photoFor(student(2, 1, { photoKeys: ["dsc06607"] }), photoIndex(["dsc06607.jpeg"]))).toBe("dsc06607.jpeg");
  });

  it("tries keys in order and returns null on miss", () => {
    const idx = photoIndex(["b.png"]);
    expect(photoFor(student(2, 1, { photoKeys: ["a", "b"] }), idx)).toBe("b.png");
    expect(photoFor(student(2, 1, { photoKeys: ["z"] }), idx)).toBeNull();
  });
});
