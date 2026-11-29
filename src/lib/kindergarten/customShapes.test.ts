import { describe, expect, it } from "vitest";
import { normalizeCustomConfig, type CustomActivityConfig } from "./customActivity";
import { addItem, addPiece, applyShape, removeItem, removePiece, SHAPES, setBlockSize, shapeOf, startWithShape } from "./customShapes";

const pictures = (c: CustomActivityConfig) => c.cells.map((cell) => cell.blocks.find((b) => b.kind === "PICTURE")).map((b) => (b as { clipartId?: string } | undefined)?.clipartId);

describe("custom activity shapes", () => {
  it("has the 8 shapes in order", () => {
    expect(SHAPES.map((s) => s.label)).toEqual([
      "Picture + box",
      "Picture + line",
      "Word + line",
      "Circle the right one",
      "Tick the picture",
      "Trace the word",
      "My own picture + lines",
      "Question + answer line",
    ]);
  });

  it("startWithShape gives three items of that shape", () => {
    for (const s of SHAPES) {
      const c = startWithShape(s.id);
      expect(c.cells, s.id).toHaveLength(3);
      expect(shapeOf(c), s.id).toBe(s.id);
    }
  });

  it("applyShape keeps pictures", () => {
    const c = startWithShape("PICTURE_BOX");
    (c.cells[0].blocks[0] as { clipartId?: string }).clipartId = "cat";
    (c.cells[1].blocks[0] as { clipartId?: string }).clipartId = "dog";
    const next = applyShape(c, "PICTURE_LINE");
    expect(shapeOf(next)).toBe("PICTURE_LINE");
    expect(pictures(next).slice(0, 2)).toEqual(["cat", "dog"]);
  });

  it("addPiece makes it your own shape", () => {
    const c = addPiece(startWithShape("PICTURE_BOX"), "TICK");
    expect(c.cells.every((cell) => cell.blocks[cell.blocks.length - 1].kind === "TICK")).toBe(true);
    expect(shapeOf(c)).toBeNull();
  });

  it("removePiece removes from every item", () => {
    const c = removePiece(addPiece(startWithShape("PICTURE_BOX"), "TICK"), 2);
    expect(shapeOf(c)).toBe("PICTURE_BOX");
  });

  it("addItem copies the last item; removeItem never empties", () => {
    const c = startWithShape("WORD_LINE");
    expect(addItem(c).cells).toHaveLength(4);
    const one = { ...c, cells: c.cells.slice(0, 1) };
    expect(removeItem(one, 0).cells).toHaveLength(1);
    expect(removeItem(c, 0).cells).toHaveLength(2);
  });

  it("setBlockSize changes pictures and words", () => {
    const c = setBlockSize(startWithShape("PICTURE_BOX"), "L");
    expect(c.cells.every((cell) => (cell.blocks[0] as { size?: string }).size === "L")).toBe(true);
  });

  it("normalize keeps shape", () => {
    expect(normalizeCustomConfig({ ...startWithShape("TRACE") }).shape).toBe("TRACE");
  });

  it("addItem stops at 40 items", () => {
    const c = startWithShape("PICTURE_BOX");
    const full = { ...c, cells: Array.from({ length: 40 }, () => c.cells[0]) };
    expect(addItem(full).cells).toHaveLength(40);
  });

  it("removePiece never empties an item", () => {
    const c = { instruction: "", perRow: 2, cells: [{ blocks: [{ kind: "PICTURE" as const, size: "M" as const }, { kind: "BOX" as const, count: 1 }] }, { blocks: [{ kind: "PICTURE" as const, size: "M" as const }] }] };
    const next = removePiece(c, 0);
    expect(next.cells[0].blocks.map((b) => b.kind)).toEqual(["BOX"]);
    expect(next.cells[1].blocks).toHaveLength(1);
  });
});
