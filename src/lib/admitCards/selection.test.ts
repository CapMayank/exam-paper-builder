import { describe, expect, it } from "vitest";
import { matchesSearch, rollsInRange, selectedStudents } from "./selection";
import type { Student } from "./students";

const st = (roll: number, name: string): Student => ({ row: roll, roll, enrol: "", name, father: "", classValue: "", dob: "", photoKeys: [] });
const students = [st(111, "Asha Yadav"), st(129, "Bela Rao"), st(147, "Chitra Nair"), st(165, "Deepa Rao")];

describe("rollsInRange", () => {
  it("is inclusive", () => expect([...rollsInRange(students, 111, 147)].sort()).toEqual([111, 129, 147]));
  it("accepts reversed ends", () => expect(rollsInRange(students, 147, 111)).toEqual(rollsInRange(students, 111, 147)));
  it("treats null as open", () => {
    expect([...rollsInRange(students, 147, null)].sort()).toEqual([147, 165]);
    expect([...rollsInRange(students, null, 129)].sort()).toEqual([111, 129]);
  });
  it("is empty when both ends are null", () => expect(rollsInRange(students, null, null).size).toBe(0));
});

describe("matchesSearch", () => {
  it("matches name case-insensitively", () => {
    expect(matchesSearch(students[0], "yad")).toBe(true);
    expect(matchesSearch(students[1], "yad")).toBe(false);
  });
  it("matches roll digits", () => {
    expect(matchesSearch(students[1], "12")).toBe(true);
    expect(matchesSearch(students[3], "12")).toBe(false);
  });
  it("empty query matches all", () => expect(matchesSearch(students[3], "  ")).toBe(true));
});

describe("selectedStudents", () => {
  it("keeps input order", () => expect(selectedStudents(students, new Set([165, 111])).map((s) => s.roll)).toEqual([111, 165]));
});
