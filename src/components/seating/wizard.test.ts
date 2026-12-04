import { describe, expect, it } from "vitest";
import { defaultOptions } from "@/lib/seating/generate";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import { normalizeOptions } from "./arrangements";
import { orderText, isDefaultOrder, applyMixing, availablePresets, capacityText, fillPlacement, initialOptions, isSpread, nextBlocker, planStatus, recommendedPreset, reachableStep, repeatText, startClassCandidates } from "./wizard";

const arr = (p: Partial<ArrangementView> = {}): ArrangementView => ({
  id: "a", name: "A", blockId: null, classes: ["6"], roomIds: [], sameTimeAs: [], pins: [], keepApart: [], currentRevisionId: null, revisions: [], ...p,
});
const view = (a: ArrangementView): SeatingView => ({ classes: [{ className: "6", from: "1", to: "2", excluded: [], extra: [] }], rooms: [], arrangements: [a], blocks: [] });

describe("mixing presets", () => {
  it("clamps lanes to the cards available for the class count", () => {
    const o = { ...defaultOptions(["6", "7", "8", "9"], []), lanes: 4 as const };
    expect(normalizeOptions(o, ["6", "7", "8", "9"], []).lanes).toBe(4);
    expect(normalizeOptions(o, ["6", "7", "8"], []).lanes).toBe(3);
    expect(normalizeOptions(o, ["6"], []).lanes).toBe(2);
    expect(availablePresets(1)).toContain(normalizeOptions(o, ["6"], []).lanes);
  });
  it("offers cards up to the number of classes, always 2", () => {
    expect(availablePresets(0)).toEqual([2]);
    expect(availablePresets(1)).toEqual([2]);
    expect(availablePresets(2)).toEqual([2]);
    expect(availablePresets(3)).toEqual([2, 3]);
    expect(availablePresets(6)).toEqual([2, 3, 4]);
  });
  it("recommends min(classes, 3), and 2 for one class", () => {
    expect([1, 2, 3, 4, 9].map(recommendedPreset)).toEqual([2, 2, 3, 3, 3]);
  });
  it("maps cards and the spread box onto GenOptions", () => {
    const o = defaultOptions(["6", "7", "8"], ["r1"]);
    expect(isSpread(o, ["6", "7", "8"])).toBe(false);
    const s = applyMixing(o, ["6", "7", "8"], { lanes: 3, spread: true });
    expect(s.lanes).toBe(3);
    expect(isSpread(s, ["6", "7", "8"])).toBe(true);
    expect(applyMixing(s, ["6", "7", "8"], { spread: false }).placement["7"].mode).toBe("inOrder");
  });
  it("leaves classes limited to some rooms alone", () => {
    const o = defaultOptions(["6", "7"], ["r1"]);
    o.placement["7"] = { mode: "onlyRooms", roomIds: ["r1"] };
    const s = applyMixing(o, ["6", "7"], { spread: true });
    expect(s.placement["7"].mode).toBe("onlyRooms");
    expect(s.placement["6"].mode).toBe("spread");
    expect(isSpread(s, ["6", "7"])).toBe(true);
  });
  it("resizes manual pairing when the card changes", () => {
    const o = { ...defaultOptions(["6", "7", "8"], []), lanes: 3 as const, pairing: [["6"], ["7"], ["8"]] };
    expect(applyMixing(o, ["6", "7", "8"], { lanes: 2 }).pairing).toEqual([["6"], ["7", "8"]]);
  });
  it("starts a fresh plan recommended and spread", () => {
    const o = initialOptions(["6", "7", "8"], ["r1"]);
    expect(o.lanes).toBe(3);
    expect(isSpread(o, ["6", "7", "8"])).toBe(true);
    expect(initialOptions(["6"], []).lanes).toBe(2);
  });
  it("gives a newly ticked class the same placement as the rest", () => {
    const o = applyMixing(defaultOptions(["6"], []), ["6"], { spread: true });
    expect(fillPlacement(o, ["6", "7"]).placement["7"].mode).toBe("spread");
    const off = defaultOptions(["6"], []);
    expect(fillPlacement(off, ["6", "7"]).placement["7"].mode).toBe("inOrder");
    expect(fillPlacement({ ...off, placement: {} }, ["6"]).placement["6"].mode).toBe("spread");
  });
});

describe("shuffle again", () => {
  it("rotates the start class, wrapping, current last", () => {
    expect(startClassCandidates(["a", "b", "c"], "a")).toEqual(["b", "c", "a"]);
    expect(startClassCandidates(["a", "b", "c"], "c")).toEqual(["a", "b", "c"]);
    expect(startClassCandidates(["a", "b", "c"], null)).toEqual(["a", "b", "c"]);
  });
  it("has nothing to rotate with one class", () => {
    expect(startClassCandidates(["a"], null)).toEqual([null]);
  });
});

describe("status and capacity text", () => {
  it("says not made yet without versions", () => {
    expect(planStatus(arr(), view(arr()))).toEqual({ text: "Not made yet", tone: "idle" });
  });
  it("says a saved version that is not in use", () => {
    const a = arr({ revisions: [{ id: "r", number: 2, createdAt: "", options: defaultOptions([], []), rooms: [], seats: {} }] });
    expect(planStatus(a, view(a)).text).toBe("Version 2 saved · not in use yet");
  });
  it("flags problems of the version in use", () => {
    const a = arr({ currentRevisionId: "r", revisions: [{ id: "r", number: 1, createdAt: "", options: defaultOptions([], []), rooms: [], seats: {} }] });
    expect(planStatus(a, view(a))).toEqual({ text: "Has problems", tone: "bad" });
  });
  it("describes capacity", () => {
    expect(capacityText(144, 124, 2)).toEqual({ ok: true, text: "144 seats for 124 students. Enough room." });
    expect(capacityText(100, 120, 2).text).toBe("20 seats short. Add a room or build one on the Rooms tab.");
    expect(capacityText(0, 5, 0).ok).toBe(false);
  });
  it("words the repeat metric", () => {
    expect(repeatText(47, 1)).toBe("47 pairs sit together again from version 1");
    expect(repeatText(1, 2)).toBe("1 pair sits together again from version 2");
  });
});

describe("step gating", () => {
  it("reaches as far as the plan is filled in", () => {
    expect(reachableStep({ classes: 0, rooms: 0, hasSeats: false, hasSavedVersion: false })).toBe(1);
    expect(reachableStep({ classes: 1, rooms: 0, hasSeats: false, hasSavedVersion: false })).toBe(2);
    expect(reachableStep({ classes: 1, rooms: 1, hasSeats: false, hasSavedVersion: false })).toBe(3);
    expect(reachableStep({ classes: 1, rooms: 1, hasSeats: true, hasSavedVersion: false })).toBe(4);
    expect(reachableStep({ classes: 1, rooms: 1, hasSeats: true, hasSavedVersion: true })).toBe(5);
  });
  it("gives a reason when Next is off", () => {
    expect(nextBlocker(1, { classes: 0, rooms: 0 })).toBe("Pick at least one class");
    expect(nextBlocker(2, { classes: 1, rooms: 0 })).toBe("Pick at least one room");
    expect(nextBlocker(2, { classes: 1, rooms: 1 })).toBeNull();
  });
});

describe("more choices words", () => {
  it("describes the roll order in plain words", () => {
    expect(orderText({ walk: "col", corner: "frontLeft", descending: false })).toBe("Down each column, from the front left, lowest roll first");
    expect(orderText({ walk: "rowSnake", corner: "backRight", descending: true })).toBe("Along and back, row by row, from the back right, highest roll first");
    expect(isDefaultOrder({ walk: "col", corner: "frontLeft", descending: false })).toBe(true);
    expect(isDefaultOrder({ walk: "col", corner: "frontLeft", descending: true })).toBe(false);
  });
});
