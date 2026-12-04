import { describe, expect, it } from "vitest";
import { parseStudents } from "./students";
import type { Cell } from "./xlsx";

const H = ["Roll", "Enrol", "StudentN", "FatherN", "Class", "DOB", "DSC_NO", "Picture-Path"];
const row = (o: Partial<Record<number, Cell>> = {}): Cell[] => {
  const base: Cell[] = [1001, 5001, " Asha Test ", "Ravi Test", "10th", 40377, 6607, null];
  return base.map((v, i) => (i in o ? (o[i] as Cell) : v));
};

describe("parseStudents", () => {
  it("matches headers ignoring case and punctuation", () => {
    for (const last of ["Picture-Path", "picture_path"]) {
      const r = parseStudents([[...H.slice(0, 7), last], row()]);
      expect(r.students).toHaveLength(1);
      expect(r.students[0]).toMatchObject({
        row: 2, roll: 1001, enrol: "5001", name: "Asha Test", father: "Ravi Test", classValue: "10th",
      });
    }
  });

  it("throws naming missing columns", () => {
    expect(() => parseStudents([["Roll", "Enrol"]])).toThrow(/StudentN.*FatherN.*Class.*DOB/);
  });

  it("converts DOB from an Excel serial and from text", () => {
    const r = parseStudents([H, row(), row({ 0: 1002, 5: "18-07-2010" })]);
    expect(r.students.map((s) => s.dob)).toEqual(["18-07-2010", "18-07-2010"]);
  });

  it("floors a serial with a time fraction", () => {
    expect(parseStudents([H, row({ 5: 40377.75 })]).students[0].dob).toBe("18-07-2010");
  });

  it("orders photo keys: Picture_Path file name first, then padded DSC_NO", () => {
    const r = parseStudents([
      H,
      row({ 7: String.raw`E:\x\Photos\DSC06607.jpg` }),
      row({ 0: 1002, 7: "E:/x/Photos/DSC06607.JPG" }),
      row({ 0: 1003, 6: 812 }),
      row({ 0: 1004, 6: "6607", 7: String.raw`E:\x\other.png` }),
      row({ 0: 1005, 6: null }),
    ]);
    expect(r.students.map((s) => s.photoKeys)).toEqual([
      ["dsc06607"], ["dsc06607"], ["dsc00812"], ["other", "dsc06607"], [],
    ]);
  });

  it("skips fully blank rows and reports partial ones", () => {
    const r = parseStudents([
      H,
      [],
      row({ 0: null, 2: "Only Name" }),
      row({ 0: 1002, 5: null }),
      row({ 0: 1003, 2: null }),
    ]);
    expect(r.rowIssues).toEqual([
      { row: 3, problem: "NO_ROLL" },
      { row: 4, problem: "NO_DOB" },
      { row: 5, problem: "NO_NAME" },
    ]);
    expect(r.students.map((s) => s.roll)).toEqual([1002, 1003]);
    expect(r.students[0].dob).toBe("");
  });

  it("sorts numerically by roll", () => {
    const r = parseStudents([H, row({ 0: 1010 }), row({ 0: 1002 }), row({ 0: 1001 })]);
    expect(r.students.map((s) => s.roll)).toEqual([1001, 1002, 1010]);
  });

  it("reports every distinct class value", () => {
    const r = parseStudents([H, row({ 4: "10th" }), row({ 0: 2, 4: "10th " }), row({ 0: 3, 4: "10th B" })]);
    expect(r.classValues).toEqual(["10th", "10th B"]);
  });
});
