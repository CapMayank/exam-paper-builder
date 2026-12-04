import { describe, expect, it } from "vitest";
import type { Table } from "@/lib/seating/types";
import { classCodes, headerText, orientationFor, parsePrintQuery, printedOn, printQueryString } from "./printPage";

const t = (id: string, x: number, y: number, seats = 2): Table => ({ id, x, y, rot: 0, seats, examSeats: seats, blocked: [] });

describe("orientationFor", () => {
  it("is landscape for a wide room and portrait for a tall one", () => {
    expect(orientationFor([t("a", 0, 0, 3), t("b", 200, 0, 3)])).toBe("landscape");
    expect(orientationFor([t("a", 0, 0), t("b", 0, 100), t("c", 0, 200)])).toBe("portrait");
  });
  it("is portrait for an empty room", () => {
    expect(orientationFor([])).toBe("portrait");
  });
});

describe("print query", () => {
  it("defaults to the class list with every option on", () => {
    expect(parsePrintQuery("")).toEqual({ kind: "class", rev: null, colour: true, doorBoard: true, invigilator: true, title: "" });
  });
  it("reads and round-trips the flags", () => {
    const p = parsePrintQuery("?kind=layout&rev=3&colour=0&invigilator=0&title=%20Unit%20Test%20");
    expect(p).toEqual({ kind: "layout", rev: 3, colour: false, doorBoard: true, invigilator: false, title: "Unit Test" });
    expect(parsePrintQuery(printQueryString(p))).toEqual(p);
  });
  it("ignores a bad kind or rev", () => {
    expect(parsePrintQuery("kind=zzz&rev=abc")).toMatchObject({ kind: "class", rev: null });
  });
});

describe("header text", () => {
  it("shows Rev N, the title and DD-MM-YYYY", () => {
    expect(printedOn("2026-12-04")).toBe("04-12-2026");
    expect(headerText({ examName: "Half Yearly", arrangementName: "Senior", revision: 2, title: " ", today: "2026-12-04" })).toEqual({
      exam: "Half Yearly", arrangement: "Senior · Rev 2", title: null, printed: "Printed 04-12-2026",
    });
    expect(headerText({ examName: "E", arrangementName: "A", revision: 1, title: "Mock", today: "2026-01-09" }).title).toBe("Mock");
  });
});

describe("classCodes", () => {
  it("gives A, B, ... and two letters after Z", () => {
    const names = Array.from({ length: 28 }, (_, i) => `C${i}`);
    const c = classCodes(names);
    expect(c.C0).toBe("A");
    expect(c.C25).toBe("Z");
    expect(c.C26).toBe("AA");
    expect(c.C27).toBe("AB");
  });
});
