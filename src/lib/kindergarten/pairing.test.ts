import { describe, expect, it } from "vitest";
import type { AnyActivityPlugin } from "./types";
import { arrangeToFit, fitsHalfWidth, pairHalfWidth } from "./pairing";

const half = (s: string) => s.startsWith("h");
const plugin = (halfWidth?: AnyActivityPlugin["halfWidth"]) =>
  ({ type: "TEST", halfWidth } as unknown as AnyActivityPlugin);

describe("fitsHalfWidth", () => {
  it("returns true for width: HALF even when plugin is undefined or has no halfWidth rule", () => {
    expect(fitsHalfWidth(undefined, { width: "HALF" })).toBe(true);
    expect(fitsHalfWidth(plugin(), { width: "HALF" })).toBe(true);
    expect(fitsHalfWidth(plugin(() => false), { width: "HALF" })).toBe(true);
    expect(
      fitsHalfWidth(
        plugin(() => {
          throw new Error("should not run");
        }),
        { width: "HALF" },
      ),
    ).toBe(true);
  });

  it("returns false for width: FULL even when plugin.halfWidth returns true", () => {
    expect(fitsHalfWidth(plugin(() => true), { width: "FULL" })).toBe(false);
    expect(fitsHalfWidth(undefined, { width: "FULL" })).toBe(false);
  });

  it("falls back to plugin.halfWidth for AUTO, missing width, or unknown values", () => {
    const yes = plugin(() => true);
    const no = plugin(() => false);
    expect(fitsHalfWidth(yes, { width: "AUTO" })).toBe(true);
    expect(fitsHalfWidth(no, { width: "AUTO" })).toBe(false);
    expect(fitsHalfWidth(yes, {})).toBe(true);
    expect(fitsHalfWidth(no, {})).toBe(false);
    expect(fitsHalfWidth(plugin(), {})).toBe(false);
    expect(fitsHalfWidth(yes, { width: "OTHER" })).toBe(true);
  });

  it("handles null, undefined, primitives, and throwing rules safely", () => {
    const needsObj = plugin((c) => Boolean((c as { ok?: boolean }).ok));
    expect(fitsHalfWidth(needsObj, null)).toBe(false);
    expect(fitsHalfWidth(needsObj, undefined)).toBe(false);
    expect(fitsHalfWidth(needsObj, "HALF")).toBe(false);
    expect(fitsHalfWidth(needsObj, 42)).toBe(false);
    expect(fitsHalfWidth(plugin(), "HALF")).toBe(false);
    expect(fitsHalfWidth(plugin(() => true), "HALF")).toBe(true);
  });

  it("controls pairing: HALF on a plugin with no rule pairs; FULL on a half plugin does not", () => {
    const noRule = plugin();
    const alwaysHalf = plugin(() => true);
    expect(
      pairHalfWidth(
        [
          { plugin: noRule, config: { width: "HALF" } },
          { plugin: alwaysHalf, config: {} },
        ],
        (x) => fitsHalfWidth(x.plugin, x.config),
      ),
    ).toHaveLength(1);
    expect(
      pairHalfWidth(
        [
          { plugin: alwaysHalf, config: { width: "FULL" } },
          { plugin: alwaysHalf, config: {} },
        ],
        (x) => fitsHalfWidth(x.plugin, x.config),
      ),
    ).toHaveLength(2);
  });
});

describe("pairHalfWidth", () => {
  it("puts two half-width activities that follow each other on one row", () => {
    expect(pairHalfWidth(["h1", "h2"], half)).toEqual([["h1", "h2"]]);
  });

  it("keeps the order: a full-width activity between two halves keeps them apart", () => {
    expect(pairHalfWidth(["h1", "F", "h2"], half)).toEqual([["h1"], ["F"], ["h2"]]);
  });

  it("pairs from the top, leaving an odd one out on its own row", () => {
    expect(pairHalfWidth(["h1", "h2", "h3", "F", "h4", "h5"], half)).toEqual([["h1", "h2"], ["h3"], ["F"], ["h4", "h5"]]);
  });

  it("does not pair across a forced page break", () => {
    expect(pairHalfWidth(["h1", "h2"], half, (s) => s === "h2")).toEqual([["h1"], ["h2"]]);
  });

  it("returns nothing for no activities", () => {
    expect(pairHalfWidth([], half)).toEqual([]);
  });
});

describe("arrangeToFit", () => {
  it("pulls the next small activity up beside a small one that has no partner", () => {
    expect(arrangeToFit(["h1", "F1", "h2", "F2"], half)).toEqual(["h1", "h2", "F1", "F2"]);
  });

  it("leaves a worksheet that already pairs well as it is", () => {
    expect(arrangeToFit(["h1", "h2", "F1", "h3", "h4"], half)).toEqual(["h1", "h2", "F1", "h3", "h4"]);
  });

  it("keeps full-width activities in their order and moves only what it must", () => {
    expect(arrangeToFit(["F1", "h1", "F2", "F3", "h2", "h3"], half)).toEqual(["F1", "h1", "h2", "F2", "F3", "h3"]);
  });

  it("leaves a single small activity where it is", () => {
    expect(arrangeToFit(["F1", "h1", "F2"], half)).toEqual(["F1", "h1", "F2"]);
  });
});
