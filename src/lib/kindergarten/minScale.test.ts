import { describe, expect, it } from "vitest";
import type { CustomActivityConfig } from "./customActivity";
import { customMinScale } from "./customEmbed";
import { activityMinScale, DEFAULT_MIN_SCALE } from "./minScale";
import { getAllKindergartenActivities, getKindergartenActivity } from "./registry";

const customCfg = (blocks: CustomActivityConfig["cells"][number]["blocks"]): CustomActivityConfig => ({
  instruction: "Do it.",
  perRow: 1,
  cells: [{ blocks }],
});

describe("activityMinScale", () => {
  it("exports DEFAULT_MIN_SCALE as 0.65", () => {
    expect(DEFAULT_MIN_SCALE).toBe(0.65);
  });

  it.each([
    ["KDG_TRACE_WRITE", 0.85],
    ["KDG_COPY_WORD", 0.85],
    ["KDG_ANSWER_LINES", 0.85],
    ["KDG_HINDI_ANSWER_LINES", 0.85],
    ["KDG_NUMBER_NAMES", 0.85],
    ["KDG_SENTENCE_BLANK", 0.85],
    ["KDG_HINDI_SENTENCE_BLANK", 0.85],
    ["KDG_SHAPE_SENTENCE", 0.85],
    ["KDG_HINDI_BARAKHADI", 0.85],
    ["KDG_DRAW_FOR_NUMBER", 0.8],
    ["KDG_COLOUR", 0.8],
    ["KDG_NUMBER_GRID", 0.75],
    ["KDG_WORD_SEARCH", 0.75],
    ["KDG_JOIN_DOTS", 0.75],
    ["KDG_VERTICAL_SUM", 0.75],
    ["KDG_PICTURE_MATCH", 0.65],
  ])("returns %s -> %s", (type, expected) => {
    const plugin = getKindergartenActivity(type);
    expect(plugin).toBeDefined();
    expect(activityMinScale(type, plugin!.defaultConfig())).toBe(expected);
  });

  it("falls back to DEFAULT_MIN_SCALE for an unknown type", () => {
    expect(activityMinScale("KDG_UNKNOWN_ACTIVITY", {})).toBe(0.65);
    expect(activityMinScale("", {})).toBe(0.65);
  });

  it("returns a value in [0.4, 1] for every registered plugin's default config", () => {
    const plugins = getAllKindergartenActivities();
    expect(plugins.length).toBeGreaterThan(0);
    for (const plugin of plugins) {
      const scale = activityMinScale(plugin.type, plugin.defaultConfig());
      expect(Number.isFinite(scale), plugin.type).toBe(true);
      expect(scale, plugin.type).toBeGreaterThanOrEqual(0.4);
      expect(scale, plugin.type).toBeLessThanOrEqual(1);
    }
  });

  describe("KDG_CUSTOM and customMinScale", () => {
    it("returns 0.85 for a custom config with a LINES block", () => {
      const cfg = customCfg([{ kind: "LINES", ruling: "FOUR_LINE", count: 1 }]);
      expect(activityMinScale("KDG_CUSTOM", cfg)).toBe(0.85);
      expect(customMinScale(cfg)).toBe(0.85);
    });

    it("returns 0.85 for a custom config with a TRACE block", () => {
      const cfg = customCfg([{ kind: "TRACE", text: "A B C" }]);
      expect(activityMinScale("KDG_CUSTOM", cfg)).toBe(0.85);
    });

    it("returns 0.75 for a custom config embedding KDG_NUMBER_GRID", () => {
      const cfg = customCfg([{ kind: "ACTIVITY", type: "KDG_NUMBER_GRID", config: {} }]);
      expect(activityMinScale("KDG_CUSTOM", cfg)).toBe(0.75);
      expect(customMinScale(cfg)).toBe(0.75);
    });

    it("returns the highest floor across mixed blocks and embedded activities", () => {
      const cfg = customCfg([
        { kind: "PICTURE", clipartId: "apple", size: "M" },
        { kind: "ACTIVITY", type: "KDG_NUMBER_GRID", config: {} },
        { kind: "ACTIVITY", type: "KDG_ANSWER_LINES", config: {} },
      ]);
      expect(activityMinScale("KDG_CUSTOM", cfg)).toBe(0.85);
    });

    it("returns 0.65 for a custom config with only PICTURE and BOX", () => {
      const cfg = customCfg([
        { kind: "PICTURE", clipartId: "apple", size: "M" },
        { kind: "BOX", count: 1 },
      ]);
      expect(activityMinScale("KDG_CUSTOM", cfg)).toBe(0.65);
      expect(customMinScale(cfg)).toBe(0.65);
    });

    it("handles deeply nested or circular corrupted custom configs safely", () => {
      // Deeply nested KDG_CUSTOM inside KDG_CUSTOM beyond depth guard
      let nested: CustomActivityConfig = customCfg([{ kind: "LINES", ruling: "FOUR_LINE", count: 1 }]);
      for (let i = 0; i < 10; i++) {
        nested = customCfg([{ kind: "ACTIVITY", type: "KDG_CUSTOM", config: nested }]);
      }
      const deepScale = activityMinScale("KDG_CUSTOM", nested);
      expect(deepScale).toBeGreaterThanOrEqual(0.4);
      expect(deepScale).toBeLessThanOrEqual(1);

      // Circular object reference
      const circular: Record<string, unknown> = { instruction: "x", perRow: 1, cells: [] };
      circular.cells = [{ blocks: [{ kind: "ACTIVITY", type: "KDG_CUSTOM", config: circular }] }];
      expect(customMinScale(circular)).toBe(0.65);
      expect(activityMinScale("KDG_CUSTOM", circular)).toBe(0.65);
    });
  });

  describe("defensive guards", () => {
    it("falls back to DEFAULT_MIN_SCALE if a plugin minScale throws or returns non-finite, and clamps to [0.4, 1]", () => {
      const plugin = getKindergartenActivity("KDG_PICTURE_MATCH")!;
      const orig = plugin.minScale;
      try {
        plugin.minScale = () => {
          throw new Error("boom");
        };
        expect(activityMinScale("KDG_PICTURE_MATCH", {})).toBe(0.65);

        plugin.minScale = () => Number.NaN;
        expect(activityMinScale("KDG_PICTURE_MATCH", {})).toBe(0.65);

        plugin.minScale = () => Number.POSITIVE_INFINITY;
        expect(activityMinScale("KDG_PICTURE_MATCH", {})).toBe(0.65);

        plugin.minScale = () => 0.1;
        expect(activityMinScale("KDG_PICTURE_MATCH", {})).toBe(0.4);

        plugin.minScale = () => 1.5;
        expect(activityMinScale("KDG_PICTURE_MATCH", {})).toBe(1);
      } finally {
        if (orig === undefined) {
          delete plugin.minScale;
        } else {
          plugin.minScale = orig;
        }
      }
    });
  });
});
