import { describe, expect, it } from "vitest";
import { WORKSHEET_FIT_LEVELS } from "../printFit";
import type { CustomActivityConfig } from "./customActivity";
import { activityMinScale, DEFAULT_MIN_SCALE, WORKSHEET_MIN_SCALE } from "./minScale";
import { getAllKindergartenActivities } from "./registry";

const customCfg = (blocks: CustomActivityConfig["cells"][number]["blocks"]): CustomActivityConfig => ({
  instruction: "Do it.",
  perRow: 1,
  cells: [{ blocks }],
});

describe("activityMinScale: one shared print size", () => {
  it("is the smallest size print steps down to", () => {
    expect(WORKSHEET_MIN_SCALE).toBe(WORKSHEET_FIT_LEVELS.at(-1)!.zoom);
    expect(DEFAULT_MIN_SCALE).toBe(WORKSHEET_MIN_SCALE);
  });

  it("gives every activity the same floor", () => {
    const plugins = getAllKindergartenActivities();
    expect(plugins.length).toBeGreaterThan(0);
    for (const p of plugins) expect(activityMinScale(p.type, p.defaultConfig("English")), p.type).toBe(WORKSHEET_MIN_SCALE);
  });

  it("gives a custom activity with lines, tracing or an embedded grid the same floor", () => {
    expect(activityMinScale("KDG_CUSTOM", customCfg([{ kind: "LINES", ruling: "FOUR_LINE", count: 1 }]))).toBe(WORKSHEET_MIN_SCALE);
    expect(activityMinScale("KDG_CUSTOM", customCfg([{ kind: "TRACE", text: "a b" }]))).toBe(WORKSHEET_MIN_SCALE);
    expect(activityMinScale("KDG_CUSTOM", customCfg([{ kind: "ACTIVITY", type: "KDG_NUMBER_GRID", config: {} }]))).toBe(WORKSHEET_MIN_SCALE);
  });

  it("gives an unknown type the same floor", () => {
    expect(activityMinScale("KDG_UNKNOWN_ACTIVITY", {})).toBe(WORKSHEET_MIN_SCALE);
  });

  it("no plugin declares its own floor any more", () => {
    for (const p of getAllKindergartenActivities()) expect("minScale" in p, p.type).toBe(false);
  });
});
