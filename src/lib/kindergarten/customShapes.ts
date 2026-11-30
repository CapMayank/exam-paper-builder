/**
 * Ready-made item shapes for the custom activity. A shape is just a list of existing block kinds, so a shaped
 * activity is an ordinary custom config (cells of blocks) with `shape` remembering which one was picked.
 */
import { copyCell, newBlock, type BlockSize, type CustomActivityConfig, type CustomBlock, type CustomBlockKind } from "./customActivity";

export type ShapeId =
  | "PICTURE_BOX"
  | "PICTURE_LINE"
  | "WORD_LINE"
  | "CIRCLE"
  | "TICK_PICTURE"
  | "TRACE"
  | "OWN_PICTURE"
  | "QUESTION_LINE"
  | "NUMBER_BOXES"
  | "BEFORE_AFTER"
  | "COUNT_WRITE"
  | "PICTURE_SUM"
  | "NUMBER_DRAW"
  | "PICTURE_CIRCLE_WORD"
  | "TRACE_WRITE"
  | "LETTER_WORDS"
  | "WORD_DRAW"
  | "YES_NO"
  | "ODD_ONE_OUT";

export type ShapeGroup = "Letters & words" | "Numbers" | "Pictures";
export const SHAPE_GROUPS: ShapeGroup[] = ["Letters & words", "Numbers", "Pictures"];

type Shape = {
  id: ShapeId;
  label: string;
  group: ShapeGroup;
  /** The item's blocks with sample content; `i` picks one of three samples so the starting items differ. */
  blocks(i?: number): CustomBlock[];
  /** Switching to this shape carries the item's word over (word shapes only, not numbers or questions). */
  word?: boolean;
  /** Which pictures take the item's picture when switching: every one (default) or only the first. */
  pictures?: "all" | "first";
};

const pick = <T,>(list: T[], i = 0) => list[i % list.length];
const line = (): CustomBlock => ({ kind: "LINES", ruling: "SINGLE_LINE", count: 1 });
/** A picture; with `count` it prints that many copies and can be counted up or down on the page. */
const pic = (clipartId: string, count?: number): CustomBlock => ({ kind: "PICTURE", clipartId, size: "M", ...(count ? { count } : {}) });
const big = (text: string): CustomBlock => ({ kind: "TEXT", text, size: "L", bold: true });
const word = (text: string): CustomBlock => ({ kind: "TEXT", text, size: "M" });
const PICS = ["apple", "cat", "ball"];
const WORDS = ["cat", "sun", "dog"];

export const SHAPES: Shape[] = [
  { id: "PICTURE_BOX", label: "Picture + box", group: "Pictures", blocks: (i) => [pic(pick(PICS, i)), newBlock("BOX")] },
  { id: "PICTURE_LINE", label: "Picture + line", group: "Pictures", blocks: (i) => [pic(pick(PICS, i)), line()] },
  { id: "WORD_LINE", label: "Word + line", group: "Letters & words", word: true, blocks: (i) => [word(pick(WORDS, i)), line()] },
  { id: "CIRCLE", label: "Circle the right one", group: "Letters & words", blocks: () => [newBlock("CHOICES")] },
  { id: "TICK_PICTURE", label: "Tick the picture", group: "Pictures", blocks: (i) => [pic(pick(PICS, i)), newBlock("TICK")] },
  { id: "TRACE", label: "Trace the word", group: "Letters & words", word: true, blocks: (i) => [{ kind: "TRACE", text: pick(WORDS, i) }] },
  { id: "OWN_PICTURE", label: "My own picture + lines", group: "Pictures", blocks: () => [newBlock("IMAGE_ANSWER")] },
  { id: "QUESTION_LINE", label: "Question + answer line", group: "Letters & words", blocks: () => [big("Question?"), line()] },
  { id: "NUMBER_BOXES", label: "Number + boxes", group: "Numbers", blocks: (i) => [big(pick(["2", "5", "7"], i)), { kind: "BOX", count: 2 }] },
  { id: "BEFORE_AFTER", label: "Before / after", group: "Numbers", blocks: (i) => [newBlock("BOX"), big(pick(["5", "8", "3"], i)), newBlock("BOX")] },
  { id: "COUNT_WRITE", label: "Count and write", group: "Numbers", blocks: (i) => [pic(pick(PICS, i), pick([3, 5, 2], i)), newBlock("BOX")] },
  {
    id: "PICTURE_SUM",
    label: "Picture sum",
    group: "Numbers",
    blocks: (i) => {
      const [a, b] = pick([[2, 1], [3, 2], [1, 4]], i);
      const p = pick(PICS, i);
      return [pic(p, a), word("+"), pic(p, b), word("="), newBlock("BOX")];
    },
  },
  { id: "NUMBER_DRAW", label: "Number + draw that many", group: "Numbers", blocks: (i) => [big(pick(["3", "2", "4"], i)), { kind: "BOX", count: 1, big: true }] },
  {
    id: "PICTURE_CIRCLE_WORD",
    label: "Picture + circle a word",
    group: "Letters & words",
    blocks: (i) => [pic(pick(["cat", "sun", "dog"], i)), { kind: "CHOICES", style: "CIRCLE", options: pick([["cat", "cot", "cut"], ["sun", "son", "sin"], ["dog", "dig", "dug"]], i) }],
  },
  { id: "TRACE_WRITE", label: "Trace then write", group: "Letters & words", word: true, blocks: (i) => [{ kind: "TRACE", text: pick(["a b c", "d e f", "g h i"], i) }, line()] },
  { id: "LETTER_WORDS", label: "Letter + things that start with it", group: "Letters & words", blocks: (i) => [big(pick(["M", "B", "S"], i)), line()] },
  { id: "WORD_DRAW", label: "Word + draw it", group: "Pictures", word: true, blocks: (i) => [word(pick(["ball", "sun", "tree"], i)), { kind: "BOX", count: 1, big: true }] },
  {
    id: "YES_NO",
    label: "Picture + Yes / No",
    group: "Pictures",
    blocks: (i) => [pic(pick(["elephant", "mango", "tree"], i)), word(pick(["Is it small?", "Is it a fruit?", "Is it tall?"], i)), { kind: "CHOICES", style: "TICK", options: ["Yes", "No"] }],
  },
  {
    id: "ODD_ONE_OUT",
    label: "Odd one out",
    group: "Pictures",
    pictures: "first",
    blocks: (i) => pick([["apple", "mango", "car", "grapes"], ["cat", "dog", "fish", "car"], ["ball", "car", "kite", "apple"]], i).map((id) => pic(id)),
  },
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

/** Blocks of shape `id` (sample `i`), carrying over this item's picture and word where the shape has room for them. */
function reshape(id: ShapeId, old: CustomBlock[], i: number): CustomBlock[] {
  const shape = byId(id)!;
  const oldPic = old.find((b) => b.kind === "PICTURE") as Extract<CustomBlock, { kind: "PICTURE" }> | undefined;
  const oldWord = old.find((b) => b.kind === "TEXT" || b.kind === "TRACE") as { text: string } | undefined;
  let pictures = 0;
  let words = 0;
  return shape.blocks(i).map((b) => {
    if (b.kind === "PICTURE") {
      const first = pictures++ === 0;
      if (!oldPic || (shape.pictures === "first" && !first)) return b;
      // the picture comes along; how many copies is the new shape's
      return { ...b, clipartId: oldPic.clipartId, customImageUrl: oldPic.customImageUrl, size: oldPic.size };
    }
    if ((b.kind === "TEXT" || b.kind === "TRACE") && words++ === 0 && shape.word && oldWord?.text) return { ...b, text: oldWord.text };
    return b;
  });
}

export function startWithShape(id: ShapeId): CustomActivityConfig {
  return { instruction: "Look and write.", perRow: 3, shape: id, cells: [0, 1, 2].map((i) => ({ blocks: reshape(id, [], i) })) };
}

export function applyShape(c: CustomActivityConfig, id: ShapeId): CustomActivityConfig {
  return { ...c, shape: id, cells: c.cells.map((cell, i) => ({ blocks: reshape(id, cell.blocks, i) })) };
}

/** Adds a piece to the end of every item: a new block of that kind, or a copy of the given block. */
export function addPiece(c: CustomActivityConfig, piece: CustomBlockKind | CustomBlock): CustomActivityConfig {
  const make = () => (typeof piece === "string" ? newBlock(piece) : structuredClone(piece));
  return { ...c, cells: c.cells.map((cell) => ({ blocks: [...cell.blocks, make()] })) };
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
