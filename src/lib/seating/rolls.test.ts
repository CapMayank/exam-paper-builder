import { describe, expect, it } from "vitest";
import { compareRoll, expandClass, rollClassMap, validateEnrolment } from "./rolls";
import type { ClassRange } from "./types";

const cls = (className: string, from: string, to: string, excluded: string[] = [], extra: string[] = []): ClassRange => ({ className, from, to, excluded, extra });

describe("compareRoll", () => {
  it("compares 10-digit rolls without Number", () => {
    expect(compareRoll("7720701002", "7720701010")).toBeLessThan(0);
    expect(compareRoll("999", "1001")).toBeLessThan(0);
    expect(compareRoll("1001", "1001")).toBe(0);
  });
});

describe("expandClass", () => {
  it("expands a range minus excluded plus extra", () => {
    expect(expandClass({ className: "10", from: "7720701001", to: "7720701004", excluded: ["7720701002"], extra: ["7720701099"] }))
      .toEqual(["7720701001", "7720701003", "7720701004", "7720701099"]);
  });
  it("dedupes extras already in range and sorts", () => {
    expect(expandClass(cls("A", "1001", "1003", [], ["1002", "1000"]))).toEqual(["1000", "1001", "1002", "1003"]);
  });
  it("keeps leading zeros", () => {
    expect(expandClass(cls("A", "0098", "0101"))).toEqual(["0098", "0099", "0100", "0101"]);
  });
});

describe("validateEnrolment", () => {
  it("refuses more than MAX_TOTAL students across all classes", () => {
    const big = Array.from({ length: 6 }, (_, i) => cls(`C${i}`, String(10000 + i * 2000), String(10000 + i * 2000 + 1999)));
    expect(validateEnrolment(big).map((x) => x.code)).toEqual(["TOO_MANY"]);
    expect(validateEnrolment(big.slice(0, 5))).toEqual([]);
  });
  it("accepts a clean enrolment", () => {
    expect(validateEnrolment([cls("6", "1001", "1050"), cls("7", "1051", "1090")])).toEqual([]);
  });
  it("rejects mixed lengths and overlaps, naming classes", () => {
    const p = validateEnrolment([
      cls("Class 6", "1001", "1050"),
      cls("Class 7", "1040", "1090"),
      cls("Class 8", "1001", "77207"),
    ]);
    expect(p.map((x) => x.code)).toEqual(expect.arrayContaining(["OVERLAP", "LENGTH_MISMATCH"]));
    expect(p.find((x) => x.code === "OVERLAP")!.message).toMatch(/Class 6.*Class 7/);
  });
  it("allows different roll lengths in different classes", () => {
    expect(validateEnrolment([cls("Class 6", "649", "700"), cls("Class 10", "7720701001", "7720701059")])).toEqual([]);
  });
  it("rejects a length mismatch within a class, naming only that class", () => {
    const p = validateEnrolment([cls("Class 6", "1001", "1050"), cls("Class 8", "1001", "77207")]);
    const m = p.filter((x) => x.code === "LENGTH_MISMATCH");
    expect(m).toHaveLength(1);
    expect(m[0].message).toMatch(/^Class 8: .*\(4 and 5\)/);
    expect(m[0].message).not.toMatch(/Class 6/);
  });
  it("rejects an extra roll of a different length, ignores a differing excluded roll", () => {
    expect(validateEnrolment([cls("A", "1001", "1005", [], ["77207"])]).map((x) => x.code)).toEqual(["LENGTH_MISMATCH"]);
    expect(validateEnrolment([cls("A", "1001", "1005", ["77207"])])).toEqual([]);
  });
  it("rejects from > to and non-digits", () => {
    const p = validateEnrolment([cls("A", "1050", "1001"), cls("B", "10x1", "1100")]);
    const a = p.find((x) => x.code === "FROM_AFTER_TO")!;
    const b = p.find((x) => x.code === "NOT_DIGITS")!;
    expect(a.level).toBe("error");
    expect(a.message).toMatch(/A/);
    expect(b.message).toMatch(/B/);
  });
  it("rejects a range over 2,000 rolls", () => {
    const p = validateEnrolment([cls("A", "0001", "2001")]);
    expect(p.map((x) => x.code)).toContain("RANGE_TOO_BIG");
    expect(validateEnrolment([cls("A", "0001", "2000")])).toEqual([]);
  });
});

describe("rollClassMap", () => {
  it("maps each roll to its class", () => {
    const m = rollClassMap([cls("6", "1001", "1002"), cls("7", "2001", "2001", [], ["2005"])]);
    expect(m.get("1002")).toBe("6");
    expect(m.get("2005")).toBe("7");
    expect(m.size).toBe(4);
  });

  it("a class whose from and to differ in length gets only LENGTH_MISMATCH, never OVERLAP", () => {
    const p = validateEnrolment([cls("A", "998", "1002"), cls("B", "1000", "1001")]);
    expect(p.map((x) => x.code)).toEqual(["LENGTH_MISMATCH"]);
  });
});
