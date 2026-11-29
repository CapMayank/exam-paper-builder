import { describe, expect, it } from "vitest";
import { normalizeCustomConfig, type CustomActivityConfig } from "./customActivity";
import { addItem, addPiece, applyShape, removeItem, removePiece, SHAPE_GROUPS, SHAPES, setBlockSize, shapeOf, startWithShape } from "./customShapes";

const pictures = (c: CustomActivityConfig) => c.cells.map((cell) => cell.blocks.find((b) => b.kind === "PICTURE")).map((b) => (b as { clipartId?: string } | undefined)?.clipartId);

describe("custom activity shapes", () => {
  it("has 19 shapes in groups", () => {
    expect(SHAPES.map((s) => s.label)).toEqual([
      "Picture + box",
      "Picture + line",
      "Word + line",
      "Circle the right one",
      "Tick the picture",
      "Trace the word",
      "My own picture + lines",
      "Question + answer line",
      "Number + boxes",
      "Before / after",
      "Count and write",
      "Picture sum",
      "Number + draw that many",
      "Picture + circle a word",
      "Trace then write",
      "Letter + things that start with it",
      "Word + draw it",
      "Picture + Yes / No",
      "Odd one out",
    ]);
    expect(SHAPES.every((s) => SHAPE_GROUPS.includes(s.group))).toBe(true);
    const count = (g: string) => SHAPES.filter((s) => s.group === g).length;
    expect([count("Letters & words"), count("Numbers"), count("Pictures")]).toEqual([7, 5, 7]);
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

  it("count and write starts with 3 copies", () => {
    expect(startWithShape("COUNT_WRITE").cells[0].blocks[0]).toMatchObject({ kind: "PICTURE", count: 3 });
  });

  it("picture sum has two picture groups", () => {
    const b = startWithShape("PICTURE_SUM").cells[0].blocks;
    expect(b.map((x) => x.kind)).toEqual(["PICTURE", "TEXT", "PICTURE", "TEXT", "BOX"]);
    expect([(b[1] as { text: string }).text, (b[3] as { text: string }).text]).toEqual(["+", "="]);
    expect([(b[0] as { count?: number }).count, (b[2] as { count?: number }).count ?? 1]).toEqual([2, 1]);
  });

  it("odd one out samples", () => {
    expect(startWithShape("ODD_ONE_OUT").cells[0].blocks.map((x) => (x as { clipartId?: string }).clipartId)).toEqual(["apple", "mango", "car", "grapes"]);
  });

  it("shared kinds resolve by stored shape", () => {
    expect(shapeOf(startWithShape("COUNT_WRITE"))).toBe("COUNT_WRITE");
    expect(shapeOf(startWithShape("PICTURE_BOX"))).toBe("PICTURE_BOX");
    expect(shapeOf(startWithShape("LETTER_WORDS"))).toBe("LETTER_WORDS");
  });

  it("switching away drops copies, keeps the picture", () => {
    const c = startWithShape("COUNT_WRITE");
    const pic = c.cells[0].blocks[0] as { clipartId?: string };
    const next = applyShape(c, "PICTURE_BOX").cells[0].blocks[0] as { clipartId?: string; count?: number };
    expect(next.count).toBeUndefined();
    expect(next.clipartId).toBe(pic.clipartId);
  });

  it("added picture piece prints once", () => {
    const c = addPiece(startWithShape("WORD_LINE"), "PICTURE");
    expect((c.cells[0].blocks.at(-1) as { count?: number }).count).toBeUndefined();
  });

  it("drawing shapes use a big box", () => {
    expect(startWithShape("NUMBER_DRAW").cells[0].blocks[1]).toMatchObject({ kind: "BOX", big: true });
    expect(startWithShape("WORD_DRAW").cells[0].blocks[1]).toMatchObject({ kind: "BOX", big: true });
  });

  it("picture sum's second group can be counted up too", () => {
    expect(startWithShape("PICTURE_SUM").cells[0].blocks[2]).toMatchObject({ kind: "PICTURE", count: 1 });
  });
});
