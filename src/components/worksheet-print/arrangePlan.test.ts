import { describe, expect, it } from "vitest";
import { createArrangePlan } from "./arrangePlan";
import type { WorksheetMeasure } from "@/lib/kindergarten/worksheetPack";

// measured on the 12-activity test worksheet: with unscaled 221px header, planned for 72%, print may need 68%
const heights: Record<string, number> = { a: 421, b: 275, c: 265, d: 289, e: 230, f: 158, g: 153, h: 248, i: 245, j: 202, k: 195, l: 189 };
const half: Record<string, boolean> = { b: true, c: true, e: true, f: true, g: true, h: true };
const measure = (order: string[], min?: Record<string, number>): WorksheetMeasure => ({
  order,
  heights,
  half,
  ...(min ? { min } : null),
  headerPx: 221,
  pageHeightPx: 1003,
  gapPx: 8,
});
// reversed, as on the test worksheet before print arranged it
const start = ["l", "k", "j", "i", "h", "g", "f", "e", "d", "c", "b", "a"];

describe("createArrangePlan", () => {
  it("ignores a print size reported before the arranged order has been drawn", () => {
    const plan = createArrangePlan();
    const first = plan.measured(measure(start));
    expect(first).not.toBeNull(); // nothing to correct yet: the size below belongs to the old layout
    expect(plan.fitScale(0.6)).toBeNull();
  });

  it("re-arranges once for the size print settles on after drawing the arranged order", () => {
    const plan = createArrangePlan();
    const first = plan.measured(measure(start)) ?? start;
    plan.saved(first);
    plan.measured(measure(first)); // print drew the arranged order
    expect(plan.fitScale(0.68)).not.toBeNull();
    expect(plan.fitScale(0.64)).toBeNull(); // only once
  });

  it("does nothing when print fits at the planned size or larger", () => {
    const plan = createArrangePlan();
    const first = plan.measured(measure(start)) ?? start;
    plan.saved(first);
    plan.measured(measure(first));
    expect(plan.fitScale(0.72)).toBeNull();
  });

  it("arranges only on the first measurement of a visit", () => {
    const plan = createArrangePlan();
    plan.measured(measure(start));
    expect(plan.measured(measure([...start].reverse()))).toBeNull();
  });

  it("stops after Undo", () => {
    const plan = createArrangePlan();
    const first = plan.measured(measure(start)) ?? start;
    plan.saved(first);
    plan.measured(measure(first));
    plan.stop();
    expect(plan.fitScale(0.5)).toBeNull();
  });

  it("carries per-item min floors through initial arrangement and fitScale correction", () => {
    // A=500 (floor 0.90 -> 450), B=400 (0.65), C=255 (0.65); page1=482, page2=582.
    // At zoom 0.84: A=450 fits page 1 (blank 32), B+C=550.2 fits page 2 -> keeps ["A", "B", "C"].
    // At fitScale(0.64): without A's 0.90 floor, A would drop to 320 (blank 162) and reorder to ["B", "C", "A"] (B+C=425.75, blank 56.25).
    // With A kept at floor 0.90 (450, blank 32 < 56.25), fitScale keeps ["A", "B", "C"] (order: null).
    const m: WorksheetMeasure = {
      order: ["A", "B", "C"],
      heights: { A: 500, B: 400, C: 255 },
      half: {},
      min: { A: 0.9, B: 0.65, C: 0.65 },
      headerPx: 100,
      pageHeightPx: 600,
    };
    const plan = createArrangePlan();
    expect(plan.measured(m)).toBeNull();
    expect(plan.fitScale(0.64)).toEqual({ order: null });
  });
});
