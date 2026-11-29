/**
 * Ready-made item shapes for the custom activity. A shape is just a list of existing block kinds, so a shaped
 * activity is an ordinary custom config (cells of blocks) with `shape` remembering which one was picked.
 */
import { copyCell, newBlock, type BlockSize, type CustomActivityConfig, type CustomBlock, type CustomBlockKind } from "./customActivity";

export type ShapeId = "PICTURE_BOX" | "PICTURE_LINE" | "WORD_LINE" | "CIRCLE" | "TICK_PICTURE" | "TRACE" | "OWN_PICTURE" | "QUESTION_LINE";

const line = (): CustomBlock => ({ kind: "LINES", ruling: "SINGLE_LINE", count: 1 });
const SAMPLE_PICTURES = ["apple", "cat", "ball"];
const SAMPLE_WORDS = ["cat", "sun", "dog"];

export const SHAPES: { id: ShapeId; label: string; blocks(): CustomBlock[] }[] = [
  { id: "PICTURE_BOX", label: "Picture + box", blocks: () => [newBlock("PICTURE"), newBlock("BOX")] },
  { id: "PICTURE_LINE", label: "Picture + line", blocks: () => [newBlock("PICTURE"), line()] },
  { id: "WORD_LINE", label: "Word + line", blocks: () => [newBlock("TEXT"), line()] },
  { id: "CIRCLE", label: "Circle the right one", blocks: () => [newBlock("CHOICES")] },
  { id: "TICK_PICTURE", label: "Tick the picture", blocks: () => [newBlock("PICTURE"), newBlock("TICK")] },
  { id: "TRACE", label: "Trace the word", blocks: () => [newBlock("TRACE")] },
  { id: "OWN_PICTURE", label: "My own picture + lines", blocks: () => [newBlock("IMAGE_ANSWER")] },
  { id: "QUESTION_LINE", label: "Question + answer line", blocks: () => [{ kind: "TEXT", text: "Question?", size: "L", bold: true }, line()] },
];

const kinds = (blocks: CustomBlock[]) => blocks.map((b) => b.kind).join(",");
const byId = (id: string) => SHAPES.find((s) => s.id === id);

/** The picked shape, while every item still has exactly its blocks; null means "your own shape". */
export function shapeOf(c: CustomActivityConfig): ShapeId | null {
  const s = c.shape ? byId(c.shape) : undefined;
  if (!s || c.cells.length === 0) return null;
  const want = kinds(s.blocks());
  return c.cells.every((cell) => kinds(cell.blocks) === want) ? s.id : null;
}

/** Blocks of shape `id` filled with this item's first picture and first word, where the shape has room for them. */
function reshape(id: ShapeId, old: CustomBlock[], sample: number): CustomBlock[] {
  const pic = old.find((b) => b.kind === "PICTURE") as Extract<CustomBlock, { kind: "PICTURE" }> | undefined;
  const word = old.find((b) => b.kind === "TEXT" || b.kind === "TRACE") as { text: string } | undefined;
  return byId(id)!.blocks().map((b) => {
    if (b.kind === "PICTURE") return pic ? { ...b, clipartId: pic.clipartId, customImageUrl: pic.customImageUrl, size: pic.size } : { ...b, clipartId: SAMPLE_PICTURES[sample % 3] };
    if ((b.kind === "TEXT" || b.kind === "TRACE") && id !== "QUESTION_LINE") return { ...b, text: word?.text || SAMPLE_WORDS[sample % 3] };
    return b;
  });
}

export function startWithShape(id: ShapeId): CustomActivityConfig {
  return { instruction: "Look and write.", perRow: 3, shape: id, cells: [0, 1, 2].map((i) => ({ blocks: reshape(id, [], i) })) };
}

export function applyShape(c: CustomActivityConfig, id: ShapeId): CustomActivityConfig {
  return { ...c, shape: id, cells: c.cells.map((cell, i) => ({ blocks: reshape(id, cell.blocks, i) })) };
}

export function addPiece(c: CustomActivityConfig, kind: CustomBlockKind): CustomActivityConfig {
  return { ...c, cells: c.cells.map((cell) => ({ blocks: [...cell.blocks, newBlock(kind)] })) };
}

/** Takes the piece at `index` out of every item that has the same kind of piece there as the first item (never its last piece). */
export function removePiece(c: CustomActivityConfig, index: number): CustomActivityConfig {
  const kind = c.cells[0]?.blocks[index]?.kind;
  if (!kind) return c;
  return { ...c, cells: c.cells.map((cell) => (cell.blocks.length > 1 && cell.blocks[index]?.kind === kind ? { blocks: cell.blocks.filter((_, i) => i !== index) } : cell)) };
}

export const MAX_ITEMS = 40;

export function addItem(c: CustomActivityConfig): CustomActivityConfig {
  if (c.cells.length >= MAX_ITEMS) return c;
  return c.cells.length ? copyCell(c, c.cells.length - 1) : { ...c, cells: [{ blocks: c.shape && byId(c.shape) ? reshape(c.shape as ShapeId, [], 0) : [newBlock("PICTURE")] }] };
}

export function removeItem(c: CustomActivityConfig, index: number): CustomActivityConfig {
  if (c.cells.length <= 1) return c;
  return { ...c, cells: c.cells.filter((_, i) => i !== index) };
}

export function setBlockSize(c: CustomActivityConfig, size: BlockSize): CustomActivityConfig {
  return { ...c, cells: c.cells.map((cell) => ({ blocks: cell.blocks.map((b) => (b.kind === "PICTURE" || b.kind === "TEXT" ? { ...b, size } : b)) })) };
}
