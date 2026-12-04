import { describe, it, expect } from "vitest";
import { buildRows, gridOf, neighbours } from "./geometry";
import { defaultOptions, generate } from "./generate";
import { laneOf } from "./pattern";
import { rollClassMap } from "./rolls";
import { walkSeats } from "./walk";
import type { ClassRange, GenOptions, GenResult, KeepApart, Pin, Room } from "./types";

const mkRoom = (id: string, name: string, rows: number, tables: number, seats: number): Room => ({
  id, name, boardSide: "top", doorSide: null,
  layout: { mode: "rows", rows: [], tables: buildRows(Array.from({ length: rows }, () => ({ tables: Array.from({ length: tables }, () => ({ seats })) }))) },
});
const cls = (className: string, from: string, to: string): ClassRange => ({ className, from, to, excluded: [], extra: [] });
const opts = (classes: ClassRange[], rooms: Room[], patch: Partial<GenOptions> = {}): GenOptions => ({
  ...defaultOptions(classes.map((c) => c.className), rooms.map((r) => r.id)), ...patch,
});
const run = (classes: ClassRange[], rooms: Room[], patch: Partial<GenOptions> = {}, pins: Pin[] = [], keepApart: KeepApart[] = []) =>
  generate({ classes, rooms, options: opts(classes, rooms, patch), pins, keepApart });
const rowsOf = (room: Room, res: GenResult) => {
  const g = gridOf(room.layout.tables);
  const byRow = new Map<number, [number, string][]>();
  for (const [s, c] of g) byRow.set(c.row, [...(byRow.get(c.row) ?? []), [c.col, res.seats[room.id]?.[s] ?? ""]]);
  return [...byRow.keys()].sort((a, b) => a - b).map((r) => byRow.get(r)!.sort((a, b) => a[0] - b[0]).map((x) => x[1]));
};
const count = (room: Room, res: GenResult, pred: (r: string) => boolean) => Object.values(res.seats[room.id] ?? {}).filter(pred).length;
const sameClassNeighbours = (room: Room, res: GenResult, classes: ClassRange[]) => {
  const cm = rollClassMap(classes);
  const nb = neighbours(room.layout.tables);
  let bad = 0;
  for (const [s, ns] of nb) for (const n of ns) {
    const a = res.seats[room.id]?.[s], b = res.seats[room.id]?.[n];
    if (a && b && cm.get(a) === cm.get(b)) bad++;
  }
  return bad;
};

describe("generate", () => {
  it("defaultOptions", () => {
    expect(defaultOptions(["6", "7"], ["a", "b"])).toMatchObject({
      lanes: 2, order: { walk: "col", corner: "frontLeft", descending: false }, leftover: "onePerTable",
      roomOrder: ["a", "b"], pairing: "auto", startClass: null,
      placement: { "6": { mode: "inOrder", roomIds: [] }, "7": { mode: "inOrder", roomIds: [] } },
    });
  });

  it("two classes in one room alternate and each runs consecutively", () => {
    const r = mkRoom("R1", "Room 1", 2, 3, 2);
    const classes = [cls("10", "7720701001", "7720701006"), cls("6", "1001", "1006")];
    const res = run(classes, [r]);
    expect(res.unseated).toEqual([]);
    expect(sameClassNeighbours(r, res, classes)).toBe(0);
    const lane = laneOf(r.layout.tables, 2);
    const lane0 = [...lane].filter(([, l]) => l === 0).map(([s]) => s);
    const rolls = walkSeats(r.layout.tables, lane0, { walk: "col", corner: "frontLeft" }).map((s) => res.seats.R1[s]);
    expect(rolls).toEqual(["1001", "1002", "1003", "1004", "1005", "1006"]);
  });

  it("user's example reproduces exactly", () => {
    const r = mkRoom("R1", "Room 1", 3, 1, 2);
    const classes = [cls("X", "649", "651"), cls("10", "7720701001", "7720701003")];
    const res = run(classes, [r], { pairing: [["X"], ["10"]] });
    expect(rowsOf(r, res)).toEqual([["649", "7720701001"], ["7720701002", "650"], ["651", "7720701003"]]);
  });

  it("lane takeover: when class 6 runs out, class 7 continues in its lane, never same-class neighbours", () => {
    const r = mkRoom("R1", "Room 1", 2, 3, 2);
    const classes = [cls("6", "1001", "1002"), cls("7", "2001", "2004"), cls("10", "7720701001", "7720701006")];
    const res = run(classes, [r], { pairing: [["6", "7"], ["10"]] });
    expect(res.unseated).toEqual([]);
    expect(sameClassNeighbours(r, res, classes)).toBe(0);
    const lane = laneOf(r.layout.tables, 2);
    const lane0 = [...lane].filter(([, l]) => l === 0).map(([s]) => s);
    const rolls = walkSeats(r.layout.tables, lane0, { walk: "col", corner: "frontLeft" }).map((s) => res.seats.R1[s]);
    expect(rolls).toEqual(["1001", "1002", "2001", "2002", "2003", "2004"]);
  });

  it("inOrder fills Room 1 before Room 2; spread also fills rooms before leaving seats empty", () => {
    const r1 = mkRoom("R1", "Room 1", 2, 2, 2), r2 = mkRoom("R2", "Room 2", 2, 2, 2);
    const classes = [cls("6", "1001", "1004"), cls("10", "7720701001", "7720701004")];
    const a = run(classes, [r1, r2]);
    expect(Object.keys(a.seats.R1 ?? {}).length).toBe(8);
    expect(Object.keys(a.seats.R2 ?? {}).length).toBe(0);
    const b = run(classes, [r1, r2], { pairing: [["6"], ["10"]], placement: { "6": { mode: "inOrder", roomIds: [] }, "10": { mode: "spread", roomIds: [] } } });
    const is10 = (x: string) => x.length === 10;
    // class 10 is alone in its lane: Room 1's 4 lane seats are filled first, no empty seats in the middle of the plan
    expect(count(r1, b, is10)).toBe(4);
    expect(count(r2, b, is10)).toBe(0);
    expect(count(r1, b, (x) => !is10(x))).toBe(4);
    expect(count(r2, b, (x) => !is10(x))).toBe(0);
  });

  it("onlyRooms keeps class 12 in R1 only; allowedClasses keeps class 6 out of R2", () => {
    const r1 = mkRoom("R1", "Room 1", 2, 2, 2), r2 = mkRoom("R2", "Room 2", 2, 2, 2);
    const classes = [cls("6", "1001", "1004"), cls("7", "2001", "2004"), cls("12", "3001", "3004")];
    const res = run(classes, [r1, r2], {
      pairing: [["6", "7"], ["12"]],
      placement: { "12": { mode: "onlyRooms", roomIds: ["R1"] } },
      roomRules: { R2: { allowedClasses: ["7"], maxSeats: null, skip: false } },
    });
    expect(count(r2, res, (x) => x.startsWith("3"))).toBe(0);
    expect(count(r2, res, (x) => x.startsWith("1"))).toBe(0);
    expect(count(r1, res, (x) => x.startsWith("3"))).toBe(4);
    expect(count(r2, res, (x) => x.startsWith("2"))).toBe(4);
    expect(res.unseated).toEqual([]);
  });

  it("pins: pinned roll sits on its seat, run skips that seat, pinned roll not seated twice", () => {
    const r = mkRoom("R1", "Room 1", 3, 1, 2);
    const classes = [cls("X", "649", "651"), cls("10", "7720701001", "7720701003")];
    const pins: Pin[] = [{ roll: "7720701001", roomId: "R1", seat: "t2:0" }];
    const res = run(classes, [r], { pairing: [["X"], ["10"]] }, pins);
    expect(res.seats.R1["t2:0"]).toBe("7720701001");
    expect(count(r, res, (x) => x === "7720701001")).toBe(1);
    expect(res.seats.R1["t1:1"]).toBe("7720701002");
    expect(res.seats.R1["t3:1"]).toBe("7720701003");
    expect(res.unseated).toEqual([]);
  });

  it("maxSeats and skip are respected", () => {
    const r1 = mkRoom("R1", "Room 1", 1, 1, 2), r2 = mkRoom("R2", "Room 2", 2, 2, 2), r3 = mkRoom("R3", "Room 3", 2, 2, 2);
    const classes = [cls("6", "1001", "1006"), cls("10", "7720701001", "7720701006")];
    const res = run(classes, [r1, r2, r3], {
      roomRules: { R1: { allowedClasses: null, maxSeats: null, skip: true }, R2: { allowedClasses: null, maxSeats: 4, skip: false } },
    });
    expect(Object.keys(res.seats.R1 ?? {}).length).toBe(0);
    const g = gridOf(r2.layout.tables);
    const used = Object.keys(res.seats.R2);
    expect(used.length).toBe(4);
    expect(used.every((s) => g.get(s)!.row === 0)).toBe(true);
    expect(Object.keys(res.seats.R3).length).toBe(8);
    expect(res.unseated).toEqual([]);
  });

  it("descending and startClass change the result", () => {
    const r = mkRoom("R1", "Room 1", 3, 1, 2);
    const classes = [cls("X", "649", "651"), cls("10", "7720701001", "7720701003")];
    const base = run(classes, [r], { pairing: [["X"], ["10"]] });
    const desc = run(classes, [r], { pairing: [["X"], ["10"]], order: { walk: "col", corner: "frontLeft", descending: true } });
    expect(base.seats.R1["t1:0"]).toBe("649");
    expect(desc.seats.R1["t1:0"]).toBe("651");
    const perClass = run(classes, [r], { pairing: [["X"], ["10"]], classOrder: { X: { descending: true } } });
    expect(perClass.seats.R1["t1:0"]).toBe("651");
    expect(perClass.seats.R1["t1:1"]).toBe("7720701001");
    const auto = run(classes, [r]);
    const started = run(classes, [r], { startClass: "10" });
    expect(auto.seats.R1["t1:0"]).toBe("649");
    expect(started.seats.R1["t1:0"]).toBe("7720701001");
  });

  it("onePerTable leaves seats empty when only one class remains; allowSame fills them and reports relaxed", () => {
    const r = mkRoom("R1", "Room 1", 2, 3, 2);
    const classes = [cls("6", "1001", "1008"), cls("10", "7720701001", "7720701002")];
    const base = { pairing: [["6"], ["10"]] };
    const a = run(classes, [r], { ...base, leftover: "onePerTable" });
    expect(a.unseated).toEqual(["1007", "1008"]);
    expect(a.relaxed).toEqual([expect.stringMatching(/^2 students have no seat although \d+ seats are empty/)]);
    expect(Object.keys(a.seats.R1).length).toBe(8);
    const g = run(classes, [r], { ...base, leftover: "gapSeat" });
    expect(g.unseated).toEqual(["1007", "1008"]);
    const c = run(classes, [r], { ...base, leftover: "allowSame" });
    expect(c.unseated).toEqual([]);
    expect(c.relaxed).toEqual(["Same-class neighbours allowed in Room 1 (Class 6) to seat everyone"]);
    expect(Object.keys(c.seats.R1).length).toBe(10);
  });

  it("leftover options differ on 3-seat tables when one class is left", () => {
    const r = mkRoom("R1", "Room 1", 1, 3, 3);
    const classes = [cls("B", "1001", "1002"), cls("A", "2001", "2005")];
    const base = { pairing: [["B"], ["A"]] };
    const B = { "t1:0": "1001", "t1:2": "1002" };
    const one = run(classes, [r], { ...base, leftover: "onePerTable" });
    expect(one.seats.R1).toEqual({ ...B, "t1:1": "2001", "t2:0": "2002", "t3:1": "2003" });
    expect(one.unseated).toEqual(["2004", "2005"]);
    const gap = run(classes, [r], { ...base, leftover: "gapSeat" });
    expect(gap.seats.R1).toEqual({ ...B, "t1:1": "2001", "t2:0": "2002", "t2:2": "2003", "t3:1": "2004" });
    expect(gap.unseated).toEqual(["2005"]);
    const same = run(classes, [r], { ...base, leftover: "allowSame" });
    expect(same.seats.R1).toEqual({ ...B, "t1:1": "2001", "t2:0": "2002", "t2:2": "2003", "t3:1": "2004", "t2:1": "2005" });
    expect(same.unseated).toEqual([]);
    expect(same.relaxed).toEqual(["Same-class neighbours allowed in Room 1 (Class A) to seat everyone"]);
  });

  it("onePerTable: rolls it sends on continue in order at the start of the next room", () => {
    const r1 = mkRoom("R1", "Room 1", 1, 3, 3), r2 = mkRoom("R2", "Room 2", 1, 3, 3);
    const classes = [cls("B", "1001", "1002"), cls("A", "2001", "2007")];
    const res = run(classes, [r1, r2], { pairing: [["B"], ["A"]] });
    expect(res.seats.R1).toEqual({ "t1:0": "1001", "t1:2": "1002", "t1:1": "2001", "t2:0": "2002", "t3:1": "2003" });
    expect(res.seats.R2).toEqual({ "t1:1": "2004", "t2:0": "2005", "t3:1": "2006" });
    expect(res.unseated).toEqual(["2007"]);
  });

  it("keep-apart pair is not seated as neighbours", () => {
    const r = mkRoom("R1", "Room 1", 3, 1, 2);
    const classes = [cls("X", "649", "651"), cls("10", "7720701001", "7720701003")];
    const nb = neighbours(r.layout.tables);
    const adjacent = (res: GenResult, a: string, b: string) => {
      const sa = Object.keys(res.seats.R1).find((s) => res.seats.R1[s] === a)!;
      const sb = Object.keys(res.seats.R1).find((s) => res.seats.R1[s] === b)!;
      return nb.get(sa)!.includes(sb);
    };
    const plain = run(classes, [r], { pairing: [["X"], ["10"]] });
    expect(adjacent(plain, "649", "7720701001")).toBe(true);
    const res = run(classes, [r], { pairing: [["X"], ["10"]] }, [], [["649", "7720701001"]]);
    expect(adjacent(res, "649", "7720701001")).toBe(false);
    expect(res.relaxed).toEqual([]);
    expect(res.unseated).toEqual([]);
    const tiny = mkRoom("R1", "Room 1", 1, 1, 2);
    const t = run([cls("X", "5", "5"), cls("10", "77", "77")], [tiny], { pairing: [["X"], ["10"]] }, [], [["5", "77"]]);
    expect(t.relaxed).toEqual(["Keep-apart 5 / 77 could not be resolved in Room 1"]);
  });

  it("more students than seats → unseated lists the overflow, nothing thrown", () => {
    const r = mkRoom("R1", "Room 1", 1, 1, 2);
    const classes = [cls("6", "1001", "1003"), cls("10", "7720701001", "7720701003")];
    const res = run(classes, [r]);
    expect(Object.keys(res.seats.R1).length).toBe(2);
    expect(res.unseated.length).toBe(4);
  });

  it("is deterministic for the same input", () => {
    const r1 = mkRoom("R1", "Room 1", 2, 3, 2), r2 = mkRoom("R2", "Room 2", 2, 2, 2);
    const classes = [cls("6", "1001", "1007"), cls("7", "2001", "2007"), cls("10", "7720701001", "7720701007")];
    const go = () => run(classes, [r1, r2], { placement: { "10": { mode: "spread", roomIds: [] } } }, [], [["1001", "2001"]]);
    expect(JSON.stringify(go())).toBe(JSON.stringify(go()));
  });
});

describe("invalid pins (F2)", () => {
  it("drops pins on missing seats or unenrolled rolls, keeps the roll in its run, and warns", () => {
    const room = mkRoom("r1", "R1", 2, 2, 3);
    const classes = [cls("A", "1", "6")];
    const pins: Pin[] = [
      { roll: "3", roomId: "r1", seat: "nope:9" },
      { roll: "999", roomId: "r1", seat: `${room.layout.tables[0].id}:0` },
    ];
    const res = run(classes, [room], { leftover: "allowSame" }, pins);
    expect(Object.values(res.seats.r1)).toContain("3");
    expect(Object.values(res.seats.r1)).not.toContain("999");
    expect(res.unseated).toEqual([]);
    expect(res.relaxed.filter((m) => m.startsWith("Pin for roll"))).toHaveLength(2);
  });

  it("seats everyone when classes split unevenly over the lanes and seats are enough", () => {
    const classes = [cls("6", "601", "662"), cls("7", "701", "758"), cls("8", "801", "865"), cls("9", "901", "970"),
      cls("10", "7720701001", "7720701068"), cls("11", "7721101001", "7721101045"), cls("12", "7721201001", "7721201042")];
    const rooms = Array.from({ length: 13 }, (_, i) => mkRoom(`r${i}`, `Room ${i}`, 4, 3, 3));
    const placement = Object.fromEntries(classes.map((c) => [c.className, { mode: "spread" as const, roomIds: [] }]));
    const res = run(classes, rooms, { lanes: 3, placement });
    expect(res.unseated).toEqual([]);
    for (const r of rooms) expect(sameClassNeighbours(r, res, classes)).toBe(0);
    // Four lanes cannot be balanced within these seats: the plan says why instead of failing silently.
    const four = run(classes, rooms, { lanes: 4, placement });
    if (four.unseated.length) expect(four.relaxed.at(-1)).toMatch(/no seat although \d+ seats are empty/);
    for (const r of rooms) expect(sameClassNeighbours(r, four, classes)).toBe(0);
  });

  it("mix (unbroken runs by default) deals each spread class's roll runs to the rooms in a seeded order, keeping every seat's class", () => {
    const classes = [cls("6", "601", "648"), cls("7", "701", "748"), cls("8", "801", "848")];
    const rooms = Array.from({ length: 4 }, (_, i) => mkRoom(`r${i}`, `Room ${i}`, 4, 3, 3));
    const placement = Object.fromEntries(classes.map((c) => [c.className, { mode: "spread" as const, roomIds: [] }]));
    const plain = run(classes, rooms, { lanes: 3, placement });
    const cm = rollClassMap(classes);
    const rangeOf = (res: GenResult, room: string, c: string) => Object.values(res.seats[room]).filter((r) => cm.get(r) === c).sort();
    const ranges = (res: GenResult) => rooms.map((r) => classes.map((c) => rangeOf(res, r.id, c.className)[0]).join(","));
    const seen = new Set<string>();
    for (const mix of [1, 2, 3, 4, 5, 6]) {
      const res = run(classes, rooms, { lanes: 3, placement, mix });
      expect(run(classes, rooms, { lanes: 3, placement, mix })).toEqual(res); // same seed, same seating
      expect(res.unseated).toEqual([]);
      for (const r of rooms) {
        expect(sameClassNeighbours(r, res, classes)).toBe(0);
        // every seat keeps its class
        for (const [s, roll] of Object.entries(plain.seats[r.id])) expect(cm.get(res.seats[r.id][s])).toBe(cm.get(roll));
        // each class is one unbroken run in each room
        for (const c of classes) {
          const nums = rangeOf(res, r.id, c.className).map(Number);
          expect(nums.at(-1)! - nums[0]).toBe(nums.length - 1);
        }
        // inside a room the order follows the seats as before (lowest roll where the lowest was)
        const before = Object.entries(plain.seats[r.id]).sort((a, b) => a[1].localeCompare(b[1])).map(([st]) => st);
        for (const c of classes) {
          const mine = before.filter((st) => cm.get(plain.seats[r.id][st]) === c.className).map((st) => res.seats[r.id][st]);
          expect(mine).toEqual([...mine].sort());
        }
      }
      seen.add(ranges(res).join("|"));
    }
    expect(seen.size).toBeGreaterThan(1); // different seeds move students between rooms
  });

  it("mix leaves classes filled in order and pinned rolls alone", () => {
    const classes = [cls("6", "601", "636"), cls("7", "701", "736")];
    const rooms = Array.from({ length: 2 }, (_, i) => mkRoom(`r${i}`, `Room ${i}`, 3, 3, 2));
    const pins: Pin[] = [{ roll: "601", roomId: "r1", seat: rooms[1].layout.tables[0].id + ":0" }];
    const plain = run(classes, rooms, { placement: { "6": { mode: "spread", roomIds: [] }, "7": { mode: "inOrder", roomIds: [] } } }, pins);
    for (const mix of [1, 2, 3, 4]) {
      const res = run(classes, rooms, { mix, placement: { "6": { mode: "spread", roomIds: [] }, "7": { mode: "inOrder", roomIds: [] } } }, pins);
      expect(res.seats.r1[pins[0].seat]).toBe("601");
      for (const r of rooms) for (const [s, roll] of Object.entries(plain.seats[r.id])) if (roll.startsWith("7")) expect(res.seats[r.id][s]).toBe(roll);
    }
  });

  it("mix with scatter deals rolls one by one, so rooms get gaps, but every seat keeps its class", () => {
    const classes = [cls("6", "601", "648"), cls("7", "701", "748"), cls("8", "801", "848")];
    const rooms = Array.from({ length: 4 }, (_, i) => mkRoom(`r${i}`, `Room ${i}`, 4, 3, 3));
    const placement = Object.fromEntries(classes.map((c) => [c.className, { mode: "spread" as const, roomIds: [] }]));
    const plain = run(classes, rooms, { lanes: 3, placement });
    const res = run(classes, rooms, { lanes: 3, placement, mix: 7, scatter: true });
    expect(run(classes, rooms, { lanes: 3, placement, mix: 7, scatter: true })).toEqual(res);
    const cm = rollClassMap(classes);
    const all = rooms.flatMap((r) => Object.values(res.seats[r.id])).sort();
    expect(all).toEqual(rooms.flatMap((r) => Object.values(plain.seats[r.id])).sort()); // nobody lost or doubled
    let gaps = 0;
    for (const r of rooms) {
      expect(sameClassNeighbours(r, res, classes)).toBe(0);
      for (const [s, roll] of Object.entries(plain.seats[r.id])) expect(cm.get(res.seats[r.id][s])).toBe(cm.get(roll));
      for (const c of classes) {
        const nums = Object.values(res.seats[r.id]).filter((x) => cm.get(x) === c.className).map(Number).sort((a, b) => a - b);
        if (nums.at(-1)! - nums[0] > nums.length - 1) gaps++;
      }
    }
    expect(gaps).toBeGreaterThan(0);
  });

  it("spread classes sharing a lane take turns along it instead of sitting on tables one after another", () => {
    const r = mkRoom("R1", "Room 1", 4, 3, 2);
    const classes = [cls("6", "601", "606"), cls("7", "701", "706"), cls("8", "801", "806"), cls("9", "901", "906")];
    const placement = Object.fromEntries(classes.map((c) => [c.className, { mode: "spread" as const, roomIds: [] }]));
    const res = run(classes, [r], { lanes: 2, placement });
    expect(res.unseated).toEqual([]);
    expect(sameClassNeighbours(r, res, classes)).toBe(0);
    const cm = rollClassMap(classes);
    const lane = laneOf(r.layout.tables, 2);
    for (const l of [0, 1]) {
      const seats = walkSeats(r.layout.tables, [...lane].filter(([, x]) => x === l).map(([s]) => s), { walk: "col", corner: "frontLeft" });
      const cs = seats.map((s) => cm.get(res.seats.R1[s]));
      expect(cs.every(Boolean)).toBe(true); // the room is full, no gaps
      for (let i = 1; i < cs.length; i++) expect(cs[i]).not.toBe(cs[i - 1]); // the two classes alternate
    }
  });

  it("spread classes fill every room but the last, so empty seats only collect at the end", () => {
    const classes = [cls("6", "601", "645"), cls("7", "701", "745"), cls("8", "801", "845")];
    const rooms = Array.from({ length: 4 }, (_, i) => mkRoom(`r${i}`, `Room ${i}`, 4, 3, 3)); // 144 seats, 135 students
    const placement = Object.fromEntries(classes.map((c) => [c.className, { mode: "spread" as const, roomIds: [] }]));
    const res = run(classes, rooms, { lanes: 3, placement });
    expect(res.unseated).toEqual([]);
    for (const r of rooms.slice(0, 3)) expect(Object.keys(res.seats[r.id]).length).toBe(36);
    for (const r of rooms) expect(sameClassNeighbours(r, res, classes)).toBe(0);
  });
});
