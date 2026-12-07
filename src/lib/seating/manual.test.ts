import { describe, expect, it } from "vitest";
import { absenteeGroups, classWise, roomWise } from "./lists";
import { manualProblems, manualToSeating, parseRolls, type ManualRow } from "./manual";

const row = (room: string, className: string, from: string, to: string, leaveOut: string[] = []): ManualRow => ({ room, className, from, to, leaveOut });
const sheets = (rows: ManualRow[]) => {
  const { classes, rooms, seats } = manualToSeating(rows);
  return { classes, rooms, roomWise: roomWise(classes, rooms, seats), classWise: classWise(classes, rooms, seats), absentee: absenteeGroups(classes, rooms, seats) };
};

describe("manualToSeating", () => {
  it("prints a class split over two rooms as one range per room", () => {
    const s = sheets([row("Room 5", "9A", "901", "920"), row("Room 5", "10B", "1015", "1030"), row("Hall A", "9A", "921", "945")]);
    expect(s.rooms.map((r) => r.name)).toEqual(["Room 5", "Hall A"]);
    expect(s.roomWise.map((r) => [r.roomName, r.className, r.from, r.to, r.count])).toEqual([
      ["Room 5", "9A", "901", "920", 20],
      ["Room 5", "10B", "1015", "1030", 16],
      ["Hall A", "9A", "921", "945", 25],
    ]);
    expect(s.classWise.map((r) => r.className)).toEqual(["9A", "9A", "10B"]);
  });

  it("shows a left-out roll as an exception and leaves it off the absentee sheet", () => {
    const s = sheets([row("Room 5", "9A", "901", "920", ["907"])]);
    expect(s.roomWise[0]).toMatchObject({ from: "901", to: "920", count: 19, except: ["907"] });
    expect(s.absentee[0].groups[0].rolls).not.toContain("907");
    expect(s.absentee[0].total).toBe(19);
  });

  it("keeps leading zeros", () => {
    const s = sheets([row("R1", "6", "0098", "0102")]);
    expect(s.roomWise[0]).toMatchObject({ from: "0098", to: "0102", count: 5 });
  });

  it("handles a sheet with no rows", () => {
    expect(sheets([])).toMatchObject({ rooms: [], roomWise: [], absentee: [] });
  });
});

describe("manualProblems", () => {
  const rowsOf = (p: { row: number }[]) => p.map((x) => x.row);
  it("accepts good rows", () => {
    expect(manualProblems([row("R1", "9A", "901", "920", ["905"]), row("R2", "9A", "921", "930")])).toEqual([]);
  });
  it("flags empty fields, non-digits, reversed and mismatched ranges on their row", () => {
    const p = manualProblems([row("", "9A", "1", "2"), row("R", "9A", "9x1", "920"), row("R", "9B", "920", "901"), row("R", "9C", "99", "101")]);
    expect(rowsOf(p)).toEqual([0, 1, 2, 3]);
  });
  it("flags a range over 2000 rolls and more than 10,000 in all", () => {
    expect(rowsOf(manualProblems([row("R", "A", "10000", "12000")]))).toEqual([0]);
    const big = Array.from({ length: 6 }, (_, i) => row("R", `C${i}`, String(10000 + i * 2000), String(10000 + i * 2000 + 1999)));
    expect(rowsOf(manualProblems(big))).toEqual([-1]);
  });
  it("flags a left-out roll outside the range", () => {
    expect(rowsOf(manualProblems([row("R", "A", "901", "920", ["950"])]))).toEqual([0]);
  });
  it("flags a roll typed in two rows", () => {
    const p = manualProblems([row("R1", "A", "901", "920"), row("R2", "B", "915", "930")]);
    expect(rowsOf(p)).toEqual([1]);
    expect(p[0].message).toContain("915");
  });
});

describe("parseRolls", () => {
  it("splits on commas and spaces", () => {
    expect(parseRolls(" 907, 910  912,")).toEqual(["907", "910", "912"]);
  });
});
