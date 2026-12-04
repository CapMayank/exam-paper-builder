import { describe, expect, it } from "vitest";
import { defaultOptions } from "@/lib/seating/generate";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import type { ClassRange, Room } from "@/lib/seating/types";
import { assignClassColors, CLASS_PALETTE, shortRoll } from "./classColors";
import { blockDifference, classCounts, dealQueues, inputSignature, resizeQueues, shift, lastOptions, manualQueues, moveToLane, normalizeOptions, takenRooms } from "./arrangements";

const arr = (p: Partial<ArrangementView>): ArrangementView => ({
  id: "a", name: "A", blockId: null, classes: ["6", "10"], roomIds: ["r1", "r2"], sameTimeAs: [], pins: [], keepApart: [],
  currentRevisionId: null, revisions: [], ...p,
});
const view = (arrangements: ArrangementView[]): SeatingView => ({
  classes: [], rooms: [], arrangements,
  blocks: [
    { id: "b1", title: "B1", timeText: "9 am", dates: ["2026-01-01"], classes: ["6", "10"] },
    { id: "b2", title: "B2", timeText: "9 AM ", dates: ["2026-01-01", "2026-01-02"], classes: ["7"] },
    { id: "b3", title: "B3", timeText: "1 pm", dates: ["2026-01-01"], classes: ["8"] },
  ],
});

describe("class colours", () => {
  it("assigns by enrolment order and wraps after eight", () => {
    const names = Array.from({ length: 9 }, (_, i) => `C${i}`);
    const c = assignClassColors(names);
    expect(c.C0).toBe(CLASS_PALETTE[0]);
    expect(c.C8).toBe(CLASS_PALETTE[0]);
    expect(CLASS_PALETTE).toHaveLength(8);
  });
  it("keeps a class colour when only some classes are shown", () => {
    expect(assignClassColors(["6", "7", "10"], ["10"])["10"]).toBe(CLASS_PALETTE[2]);
  });
  it("shortens a roll to its last four digits", () => expect(shortRoll("7720701001")).toBe("1001"));
});

describe("arrangement helpers", () => {
  it("blockDifference reports classes that drifted from the block", () => {
    expect(blockDifference(arr({ blockId: "b1" }), view([]))).toBeNull();
    expect(blockDifference(arr({ blockId: "b1", classes: ["6", "9"] }), view([]))).toEqual({ missing: ["10"], extra: ["9"] });
    expect(blockDifference(arr({ blockId: null }), view([]))).toBeNull();
  });
  it("takenRooms names the same-time arrangement that holds a room", () => {
    const me = arr({ id: "me", blockId: "b1", roomIds: [] });
    const other = arr({ id: "o", name: "Class 7", blockId: "b2", roomIds: ["r5"] });
    const later = arr({ id: "l", name: "Later", blockId: "b3", roomIds: ["r6"] });
    const t = takenRooms(me, view([me, other, later]));
    expect(t.get("r5")).toBe("Class 7");
    expect(t.has("r6")).toBe(false);
  });
  it("takenRooms follows a manual same-time link", () => {
    const me = arr({ id: "me", sameTimeAs: ["o"], roomIds: [] });
    const other = arr({ id: "o", name: "Other", roomIds: ["r9"] });
    expect(takenRooms(me, view([me, other])).get("r9")).toBe("Other");
  });
  it("lastOptions uses the current revision, else defaults", () => {
    const a = arr({});
    expect(lastOptions(a)).toEqual(defaultOptions(["6", "10"], ["r1", "r2"]));
    const o = { ...defaultOptions(["6", "10"], ["r2", "r1"]), lanes: 2 as const };
    const b = arr({ currentRevisionId: "v1", revisions: [{ id: "v1", number: 1, createdAt: "", options: o, rooms: [], seats: {} }] });
    expect(lastOptions(b).lanes).toBe(2);
    expect(lastOptions(b).roomOrder).toEqual(["r1", "r2"]); // follows the arrangement's room order
  });
  it("normalizeOptions drops removed rooms and classes and adds new ones", () => {
    const o = { ...defaultOptions(["6", "7"], ["r1", "r2"]), pairing: [["6"], ["7"]], startClass: "7" };
    o.placement["6"] = { mode: "onlyRooms", roomIds: ["r2"] };
    o.roomRules = { r2: { allowedClasses: null, maxSeats: null, skip: true } };
    const n = normalizeOptions(o, ["6", "10"], ["r1", "r3"]);
    expect(n.roomOrder).toEqual(["r1", "r3"]);
    expect(n.placement["6"]).toEqual({ mode: "onlyRooms", roomIds: [] });
    expect(n.placement["10"]).toEqual({ mode: "inOrder", roomIds: [] });
    expect(n.pairing).toEqual([["6"], []]);
    expect(n.startClass).toBeNull();
    expect(n.roomRules).toEqual({});
  });
  it("normalizeOptions: roomOrder always follows the arrangement's roomIds (stale option order is ignored)", () => {
    const o = defaultOptions(["6"], ["r1", "r2", "r3"]);
    expect(normalizeOptions(o, ["6"], ["r3", "r1", "r2"]).roomOrder).toEqual(["r3", "r1", "r2"]);
  });
  it("manual queues pad to the lane count and move classes between lanes", () => {
    expect(manualQueues("auto", 2)).toEqual([[], []]);
    expect(manualQueues([["6"], ["7"], ["8"]], 2)).toEqual([["6"], ["7"]]);
    expect(moveToLane([["6", "9"], ["7"]], "6", 1)).toEqual([["9"], ["7", "6"]]);
  });
  it("classCounts counts seated rolls per class", () => {
    const cls: ClassRange[] = [{ className: "6", from: "1", to: "3", excluded: [], extra: [] }, { className: "10", from: "11", to: "12", excluded: [], extra: [] }];
    const rooms = [{ id: "r1" }] as Room[];
    expect(classCounts(cls, rooms, { r1: { "t:0": "1", "t:1": "11", "t:2": "12" } })).toEqual({ "6": 1, "10": 2 });
  });
});

describe("pairing editor helpers", () => {
  it("deals classes across lanes", () => expect(dealQueues(["6", "7", "8"], 2)).toEqual([["6", "8"], ["7"]]));
  it("resizes lanes without losing classes", () => {
    expect(resizeQueues([["6"], ["7"], ["8"]], 2)).toEqual([["6"], ["7", "8"]]);
    expect(resizeQueues([["6"]], 3)).toEqual([["6"], [], []]);
  });
  it("shifts within bounds", () => {
    expect(shift([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(shift([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
});

describe("inputSignature", () => {
  const room = (): Room => ({ id: "r1", name: "R", boardSide: "top", doorSide: null, layout: { mode: "rows", rows: [], tables: [{ id: "t1", x: 0, y: 0, rot: 0, seats: 2, examSeats: 2, blocked: [] }] } });
  const input = () => ({
    classes: ["6"], ranges: [{ className: "6", from: "1", to: "9", excluded: [], extra: [] }] as ClassRange[], rooms: [room()],
    pins: [{ roll: "1", roomId: "r1", seat: "t1:0" }], keepApart: [["1", "2"]] as [string, string][], options: defaultOptions(["6"], ["r1"]),
  });
  it("is equal for equal inputs", () => expect(inputSignature(input())).toBe(inputSignature(input())));
  it("changes with a layout, range, pin, keep-apart or option change", () => {
    const base = inputSignature(input());
    const a = input(); a.rooms[0].layout.tables[0].blocked = [1];
    const b = input(); b.ranges[0].to = "10";
    const c = input(); c.pins = [];
    const d = input(); d.keepApart = [];
    const e = input(); e.options.lanes = 3;
    for (const x of [a, b, c, d, e]) expect(inputSignature(x)).not.toBe(base);
  });
});
