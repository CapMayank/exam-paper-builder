import { describe, expect, it } from "vitest";
import {
  copyCell,
  customDefaultConfig,
  customSummary,
  isCustomHalfWidth,
  normalizeCustomConfig,
  validateCustomConfig,
  type CustomActivityConfig,
  type CustomBlock,
} from "./customActivity";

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
    const r = validateCustomConfig(cfg([[{ kind: "TEXT", text: "a".repeat(20001), size: "M" }]]));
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
});
