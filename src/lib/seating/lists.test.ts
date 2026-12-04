import { describe, it, expect } from "vitest";
import { absenteeGroups, classWise, formatRange, roomWise } from "./lists";
import { buildRows } from "./geometry";
import type { Assignment, ClassRange, Room } from "./types";

const mkRoom = (id: string, name: string, n: number): Room => ({
  id, name, boardSide: "top", doorSide: null,
  layout: { mode: "rows", rows: [], tables: buildRows([{ tables: Array.from({ length: n }, () => ({ seats: 1 })) }]) },
});
const cls = (className: string, from: string, to: string): ClassRange => ({ className, from, to, excluded: [], extra: [] });
const seatsOf = (rolls: string[]) => Object.fromEntries(rolls.map((r, i) => [`t${i + 1}:0`, r]));
const P = "77207010";
const rooms = [mkRoom("r1", "Room 1", 8), mkRoom("r2", "Room 2", 8)];
const A = cls("A", `${P}01`, `${P}06`);
const B = cls("B", `${P}11`, `${P}13`);

describe("lists", () => {
  it("clean range", () => {
    const seats: Assignment = { r1: seatsOf([`${P}01`, `${P}02`, `${P}03`, `${P}04`, `${P}05`, `${P}06`]), r2: seatsOf([`${P}11`, `${P}12`, `${P}13`]) };
    const rows = classWise([A, B], rooms, seats);
    expect(rows).toEqual([
      { className: "A", roomId: "r1", roomName: "Room 1", from: `${P}01`, to: `${P}06`, count: 6, except: [], also: [] },
      { className: "B", roomId: "r2", roomName: "Room 2", from: `${P}11`, to: `${P}13`, count: 3, except: [], also: [] },
    ]);
    expect(formatRange(rows[0])).toBe(`${P}01–${P}06`);
  });
  it("a roll moved out is an exception, a pinned roll from another run is 'also'", () => {
    // 01..06 with 03 moved to r2; 06 is far from the run? make class 01..10
    const C = cls("C", "1001", "1010");
    const seats: Assignment = {
      r1: seatsOf(["1001", "1002", "1004", "1005", "1006", "1007", "1010"]),
      r2: seatsOf(["1003", "1008"]),
    };
    const [row] = classWise([C], [rooms[0]], seats);
    expect(row).toEqual({ className: "C", roomId: "r1", roomName: "Room 1", from: "1001", to: "1007", count: 7, except: ["1003"], also: ["1010"] });
    expect(formatRange(row)).toBe("1001–1007 (except 1003) · also 1010");
  });
  it("scattered rolls are listed, short runs joined, instead of a range with many exceptions", () => {
    const C = cls("C", "601", "640");
    const [row] = classWise([C], [rooms[0]], { r1: seatsOf(["603", "611", "612", "620", "621", "622", "640"]) });
    expect(row).toMatchObject({ from: "603", to: "640", count: 7, except: [], also: [], list: "603, 611, 612, 620–622, 640" });
    expect(formatRange(row)).toBe("603, 611, 612, 620–622, 640");
  });
  it("unseated roll inside the range is an exception too", () => {
    const C = cls("C", "1001", "1005");
    const [row] = classWise([C], [rooms[0]], { r1: seatsOf(["1001", "1002", "1004", "1005"]) });
    expect(row.except).toEqual(["1003"]);
    expect(row.count).toBe(4);
  });
  it("count equals seats actually held and ties pick the earliest run", () => {
    const C = cls("C", "1001", "1010");
    const [row] = classWise([C], [rooms[0]], { r1: seatsOf(["1001", "1002", "1005", "1006", "1009"]) });
    expect(row.from).toBe("1001");
    expect(row.count).toBe(5);
  });
  it("roomWise orders by room then class", () => {
    const seats: Assignment = { r1: seatsOf([`${P}11`, `${P}01`]), r2: seatsOf([`${P}02`]) };
    expect(roomWise([A, B], rooms, seats).map((r) => `${r.roomId}/${r.className}`)).toEqual(["r1/A", "r1/B", "r2/A"]);
    expect(classWise([A, B], rooms, seats).map((r) => `${r.roomId}/${r.className}`)).toEqual(["r1/A", "r2/A", "r1/B"]);
  });
  it("absentee groups sort rolls within each group", () => {
    const seats: Assignment = { r1: seatsOf([`${P}13`, `${P}02`, `${P}11`, `${P}01`]), r2: {} };
    expect(absenteeGroups([A, B], rooms, seats)).toEqual([
      { roomId: "r1", roomName: "Room 1", total: 4, groups: [
        { className: "A", rolls: [`${P}01`, `${P}02`] },
        { className: "B", rolls: [`${P}11`, `${P}13`] },
      ] },
    ]);
  });
  it("formatRange omits empty parts", () => {
    expect(formatRange({ className: "A", roomId: "r", roomName: "R", from: "1", to: "9", count: 9, except: ["4", "5"], also: [] })).toBe("1–9 (except 4, 5)");
  });
});

describe("classWise ordering (F8)", () => {
  it("orders a class's rows by roll, not by room order", () => {
    const seats: Assignment = { r1: seatsOf([`${P}04`, `${P}05`, `${P}06`]), r2: seatsOf([`${P}01`, `${P}02`, `${P}03`]) };
    const rows = classWise([A], rooms, seats);
    expect(rows.map((r) => r.roomId)).toEqual(["r2", "r1"]);
  });
});
