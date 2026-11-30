import { describe, expect, it } from "vitest";
import {
  copyCell,
  BLOCK_LABEL,
  customDefaultConfig,
  newBlock,
  normalizeCustomConfig,
  validateCustomConfig,
  type CustomActivityConfig,
  type CustomBlock,
} from "./customActivity";
import { customSummary, embeddedConfig, isCustomHalfWidth, newActivityBlock } from "./customEmbed";
import { addPiece, applyShape, setBlockSize, startWithShape } from "./customShapes";
import { parseKindergartenConfig } from "./registry";

const cfg = (blocks: CustomBlock[][], perRow = 3): CustomActivityConfig => ({
  instruction: "Do it.",
  perRow,
  cells: blocks.map((b) => ({ blocks: b })),
});
const pic: CustomBlock = { kind: "PICTURE", clipartId: "apple", size: "M" };
const box: CustomBlock = { kind: "BOX", count: 1 };

describe("custom activity config", () => {
  it("normalizeCustomConfig drops unknown blocks", () => {
    const c = normalizeCustomConfig({
      instruction: "x",
      perRow: 2,
      cells: [{ blocks: [{ kind: "PICTURE", size: "M", clipartId: "apple" }, { kind: "WHATEVER" }, null, { kind: "BOX", count: 99 }] }],
    });
    expect(c.cells[0].blocks.map((b) => b.kind)).toEqual(["PICTURE", "BOX"]);
    expect(c.cells[0].blocks[1]).toMatchObject({ kind: "BOX", count: 6 });
  });

  it("normalizeCustomConfig clamps perRow", () => {
    expect(normalizeCustomConfig({ cells: [], perRow: 0 }).perRow).toBe(1);
    expect(normalizeCustomConfig({ cells: [], perRow: 9 }).perRow).toBe(4);
    expect(normalizeCustomConfig({ cells: [] }).perRow).toBe(3);
  });

  it("normalizeCustomConfig survives junk", () => {
    expect(normalizeCustomConfig(null).cells).toEqual([]);
    expect(normalizeCustomConfig({ cells: "nope" }).cells).toEqual([]);
  });

  it("validateCustomConfig refuses an empty activity", () => {
    expect(validateCustomConfig({ ...customDefaultConfig(), cells: [] }).valid).toBe(false);
    expect(validateCustomConfig({ ...customDefaultConfig(), cells: [{ blocks: [] }] }).valid).toBe(false);
    expect(validateCustomConfig(customDefaultConfig()).valid).toBe(true);
  });

  it("validateCustomConfig refuses an oversized config", () => {
    const r = validateCustomConfig(cfg([[{ kind: "TEXT", text: "a".repeat(61000), size: "M" }]]));
    expect(r.valid).toBe(false);
    expect(r.error).toContain("too large");
  });

  it("copyCell inserts a deep copy right after", () => {
    const c = cfg([[pic, box], [box]]);
    const next = copyCell(c, 0);
    expect(next.cells).toHaveLength(3);
    expect(next.cells[1]).toEqual(c.cells[0]);
    (next.cells[1].blocks[0] as { clipartId?: string }).clipartId = "cat";
    expect((c.cells[0].blocks[0] as { clipartId?: string }).clipartId).toBe("apple");
  });

  it("isCustomHalfWidth only for short activities", () => {
    expect(isCustomHalfWidth(cfg([[pic, box]], 1))).toBe(true);
    expect(isCustomHalfWidth(cfg([[pic, { kind: "LINES", ruling: "FOUR_LINE", count: 1 }]], 1))).toBe(false);
    expect(isCustomHalfWidth(cfg([[{ kind: "IMAGE_ANSWER", imageUrl: "/x.png", answerSpace: "NONE", heightMm: 40 }]], 1))).toBe(false);
    expect(isCustomHalfWidth(cfg([[pic, box, box, box]], 1))).toBe(false);
    expect(isCustomHalfWidth(cfg([[pic], [pic], [pic], [pic], [pic]], 1))).toBe(false);
    expect(isCustomHalfWidth(cfg([[pic, box]], 3))).toBe(false);
  });

  it("customSummary names the cells and block kinds", () => {
    expect(customSummary(cfg([[pic, box], [pic, box], [pic, box]]))).toBe("3 cells · picture, box");
  });

  it("normalize keeps and clamps picture copies", () => {
    const pics = (count: unknown) => normalizeCustomConfig({ cells: [{ blocks: [{ kind: "PICTURE", size: "M", count }] }] }).cells[0].blocks[0];
    expect(pics(99)).toMatchObject({ count: 10 });
    expect(pics(3)).toMatchObject({ count: 3 });
    expect("count" in pics(0)).toBe(false);
    expect("count" in pics("x")).toBe(false);
    const box = (big: unknown) => normalizeCustomConfig({ cells: [{ blocks: [{ kind: "BOX", count: 1, big }] }] }).cells[0].blocks[0];
    expect(box(true)).toMatchObject({ big: true });
    expect("big" in box("yes")).toBe(false);
  });

  describe("ACTIVITY block", () => {
    const act = (type: string, config: unknown = {}): CustomBlock => ({ kind: "ACTIVITY", type, config });

    it("an ACTIVITY block of a known type survives normalizing as saved; its defaults fill in where it prints", () => {
      const c = normalizeCustomConfig({ cells: [{ blocks: [act("KDG_NUMBER_NEIGHBOURS", { mode: "BEFORE" })] }] });
      const b = c.cells[0].blocks[0] as Extract<CustomBlock, { kind: "ACTIVITY" }>;
      expect(b).toEqual({ kind: "ACTIVITY", type: "KDG_NUMBER_NEIGHBOURS", config: { mode: "BEFORE" } });
      const printed = embeddedConfig(b) as { mode: string; rows: unknown[] };
      expect(printed.mode).toBe("BEFORE");
      expect(printed.rows.length).toBeGreaterThan(0);
    });

    it("a missing or broken embedded config prints the activity's defaults", () => {
      const c = normalizeCustomConfig({ cells: [{ blocks: [act("KDG_NUMBER_NEIGHBOURS", [1, 2]), { kind: "ACTIVITY", type: "KDG_NUMBER_NEIGHBOURS" }] }] });
      for (const b of c.cells[0].blocks as Extract<CustomBlock, { kind: "ACTIVITY" }>[]) {
        expect(b.config).toEqual({});
        expect(embeddedConfig(b)).toMatchObject({ mode: "AFTER" });
      }
    });

    it("an embedded saved vertical sum gets the same legacy merge as a saved one (no carry boxes)", () => {
      const b = act("KDG_VERTICAL_SUM", { op: "ADD", rows: [{ a: 47, b: 38 }], placeValue: false, instruction: "Add:" }) as Extract<CustomBlock, { kind: "ACTIVITY" }>;
      expect(embeddedConfig(b)).toMatchObject({ carryBoxes: "OFF" });
    });

    it("drops an embedded custom activity and an unknown type", () => {
      const c = normalizeCustomConfig({ cells: [{ blocks: [act("KDG_CUSTOM"), act("KDG_NOPE"), { kind: "BOX", count: 1 }] }] });
      expect(c.cells[0].blocks.map((b) => b.kind)).toEqual(["BOX"]);
    });

    it("newBlock / newActivityBlock / label", () => {
      expect(BLOCK_LABEL.ACTIVITY).toBe("Activity");
      const fresh = newBlock("ACTIVITY") as Extract<CustomBlock, { kind: "ACTIVITY" }>;
      expect(fresh).toMatchObject({ kind: "ACTIVITY", type: "KDG_SEQUENCE_CHAIN" });
      expect(embeddedConfig(fresh)).toMatchObject({ theme: "CATERPILLAR" });
      expect(newActivityBlock("KDG_NUMBER_NEIGHBOURS")).toMatchObject({ kind: "ACTIVITY", type: "KDG_NUMBER_NEIGHBOURS", config: { mode: "AFTER" } });
      expect(newActivityBlock("KDG_CUSTOM")).toBeNull();
      expect(newActivityBlock("KDG_NOPE")).toBeNull();
    });

    it("the size limit is 60,000 characters", () => {
      const sized = (n: number) => cfg([[{ kind: "TEXT", text: "a".repeat(n), size: "M" }]]);
      expect(validateCustomConfig(sized(50000)).valid).toBe(true);
      expect(validateCustomConfig(sized(61000)).valid).toBe(false);
    });

    it("isCustomHalfWidth with an embedded activity follows that activity, alone in one cell", () => {
      const neighbours = act("KDG_NUMBER_NEIGHBOURS", { mode: "AFTER", rows: [{ a: 1 }], instruction: "" }); // halfWidth: always
      const chain = act("KDG_SEQUENCE_CHAIN", { theme: "CATERPILLAR", items: [], instruction: "" }); // no halfWidth
      expect(isCustomHalfWidth(cfg([[neighbours]], 1))).toBe(true);
      expect(isCustomHalfWidth(cfg([[chain]], 1))).toBe(false);
      expect(isCustomHalfWidth(cfg([[neighbours, box]], 1))).toBe(false);
      expect(isCustomHalfWidth(cfg([[neighbours], [pic]], 1))).toBe(false);
      expect(isCustomHalfWidth(cfg([[neighbours]], 3))).toBe(true);
      expect(isCustomHalfWidth(cfg([[act("KDG_SEQUENCE_CHAIN", { theme: "CATERPILLAR", items: [], instruction: "", width: "HALF" })]], 1))).toBe(true);
      expect(isCustomHalfWidth(cfg([[act("KDG_NUMBER_NEIGHBOURS", { mode: "AFTER", rows: [{ a: 1 }], instruction: "", width: "FULL" })]], 1))).toBe(false);
    });

    it("normalizeCustomConfig preserves HALF/FULL width and omits AUTO or invalid width", () => {
      expect(normalizeCustomConfig({ cells: [], width: "HALF" }).width).toBe("HALF");
      expect(normalizeCustomConfig({ cells: [], width: "FULL" }).width).toBe("FULL");
      expect(normalizeCustomConfig({ cells: [], width: "AUTO" })).not.toHaveProperty("width");
      expect(normalizeCustomConfig({ cells: [], width: "WIDE" })).not.toHaveProperty("width");
      expect(normalizeCustomConfig({ cells: [] })).not.toHaveProperty("width");
    });

    it("width survives shape edits and parseKindergartenConfig round-trip on KDG_CUSTOM and regular activities", () => {
      const customWithHalf = { ...startWithShape("PICTURE_BOX"), width: "HALF" as const };
      const editedCustom = setBlockSize(addPiece(applyShape(customWithHalf, "WORD_LINE"), "BOX"), "L");
      expect(normalizeCustomConfig(editedCustom).width).toBe("HALF");

      const parsedCustom = parseKindergartenConfig<CustomActivityConfig>("KDG_CUSTOM", JSON.stringify(customWithHalf));
      expect(parsedCustom.width).toBe("HALF");

      const parsedRegular = parseKindergartenConfig<{ width?: string }>(
        "KDG_SEQUENCE_CHAIN",
        JSON.stringify({ theme: "CATERPILLAR", items: [], instruction: "", width: "HALF" }),
      );
      expect(parsedRegular.width).toBe("HALF");
    });

    it("customSummary names embedded activities by their short label", () => {
      expect(customSummary(cfg([[pic, act("KDG_NUMBER_NEIGHBOURS")]]))).toBe("1 cell · picture, Number Neighbours");
    });
  });
});

describe("item labels, item box and heading", () => {
  it("keeps valid itemLabels / itemBox and drops junk", () => {
    const ok = normalizeCustomConfig({ cells: [], itemLabels: "LETTERS", itemBox: true });
    expect(ok.itemLabels).toBe("LETTERS");
    expect(ok.itemBox).toBe(true);
    const bad = normalizeCustomConfig({ cells: [], itemLabels: "ROMAN", itemBox: "yes" });
    expect(bad).not.toHaveProperty("itemLabels");
    expect(bad).not.toHaveProperty("itemBox");
    expect(normalizeCustomConfig({ cells: [], itemLabels: "NONE" })).not.toHaveProperty("itemLabels");
  });

  it("keeps heading on a text block only when true", () => {
    const c = normalizeCustomConfig({ cells: [{ blocks: [{ kind: "TEXT", text: "A", size: "M", heading: true }, { kind: "TEXT", text: "B", size: "M", heading: "x" }] }] });
    expect(c.cells[0].blocks[0]).toMatchObject({ heading: true });
    expect(c.cells[0].blocks[1]).not.toHaveProperty("heading");
  });
});

