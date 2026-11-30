/**
 * The custom activity a teacher builds from blocks: a list of cells, each a short line-up of blocks
 * (picture, text, answer box, writing lines…), printed `perRow` side by side. Pure helpers only, so the
 * editor, the print and the library API can share them.
 */
// Only called inside functions: registry → custom.tsx → this file is a cycle, harmless while nothing here
// touches the registry while the modules are still loading.
import { getKindergartenActivity, parseKindergartenConfig } from "./registry";
import type { RulingType } from "./types";

export type ItemLabels = "NONE" | "LETTERS" | "NUMBERS";

export type BlockSize = "S" | "M" | "L";

export type CustomBlock =
  /** count: the picture printed that many times (counting, picture sums); absent = once. */
  | { kind: "PICTURE"; clipartId?: string; customImageUrl?: string; size: BlockSize; count?: number }
  | { kind: "TEXT"; text: string; size: BlockSize; bold?: boolean; heading?: boolean }
  | { kind: "TRACE"; text: string }
  /** big: one large empty box to draw in (count is ignored). */
  | { kind: "BOX"; count: number; round?: boolean; answer?: string; big?: boolean }
  | { kind: "LINES"; ruling: RulingType; count: number; answer?: string }
  | { kind: "TICK"; answer?: boolean }
  | { kind: "CHOICES"; options: string[]; style: "CIRCLE" | "TICK"; correctIndex?: number }
  | { kind: "IMAGE_ANSWER"; imageUrl: string; answerSpace: "LINES" | "BOX" | "NONE"; heightMm: number }
  /** Any built-in activity (never a custom one) printed as a block, with its own config. */
  | { kind: "ACTIVITY"; type: string; config: unknown };

export type CustomBlockKind = CustomBlock["kind"];

export interface CustomCell {
  blocks: CustomBlock[];
}

export interface CustomActivityConfig {
  instruction: string;
  cells: CustomCell[];
  /** How many cells sit side by side (1–4). */
  perRow: number;
  /** The library entry this was added from; lets "Update library entry" find it. */
  libraryId?: string;
  /** The ready-made item shape picked (see customShapes.ts); none on configs made before shapes. */
  shape?: string;
  /** Printed before each item: (a) (b)… or 1. 2.…; absent = none. */
  itemLabels?: ItemLabels;
  /** Each item sits in a bordered box; absent = no box. */
  itemBox?: boolean;
}

export const CUSTOM_CONFIG_MAX_CHARS = 60000;
export const MAX_PICTURE_COPIES = 10;
export const CUSTOM_TOO_LARGE = "This activity is too large — split it into two activities.";

export const BLOCK_LABEL: Record<CustomBlockKind, string> = {
  PICTURE: "Picture",
  TEXT: "Text",
  TRACE: "Trace",
  BOX: "Answer box",
  LINES: "Writing lines",
  TICK: "Tick box",
  CHOICES: "Choices",
  IMAGE_ANSWER: "Own picture",
  ACTIVITY: "Activity",
};
/** The kinds added as they are; an ACTIVITY block needs its activity picked first, so it is offered on its own. */
export const BLOCK_KINDS = (Object.keys(BLOCK_LABEL) as CustomBlockKind[]).filter((k) => k !== "ACTIVITY");

const SIZES: BlockSize[] = ["S", "M", "L"];
const RULINGS: RulingType[] = ["FOUR_LINE", "TWO_LINE", "SINGLE_LINE", "BOXES"];

const clamp = (n: unknown, min: number, max: number, fallback: number) => {
  const v = typeof n === "number" && Number.isFinite(n) ? Math.round(n) : fallback;
  return Math.min(max, Math.max(min, v));
};
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);

/** The registered activity that may sit in a custom one as a block; none for the custom activity itself. */
function embeddable(type: unknown) {
  if (typeof type !== "string" || type === "KDG_CUSTOM") return undefined;
  return getKindergartenActivity(type);
}

/** An ACTIVITY block of this type with its default config; null for KDG_CUSTOM or an unknown type. */
export function newActivityBlock(type: string, subject?: string): CustomBlock | null {
  const plugin = embeddable(type);
  return plugin ? { kind: "ACTIVITY", type, config: plugin.defaultConfig(subject) } : null;
}

/** A heading: a TEXT block that prints bold, large and on its own full-width line. */
export function newHeadingBlock(): CustomBlock {
  return { kind: "TEXT", text: "Heading", size: "L", heading: true };
}

export function newBlock(kind: CustomBlockKind): CustomBlock {
  switch (kind) {
    case "PICTURE":
      return { kind, clipartId: "apple", size: "M" };
    case "TEXT":
      return { kind, text: "Text", size: "M" };
    case "TRACE":
      return { kind, text: "a b c" };
    case "BOX":
      return { kind, count: 1 };
    case "LINES":
      return { kind, ruling: "FOUR_LINE", count: 1 };
    case "TICK":
      return { kind };
    case "CHOICES":
      return { kind, options: ["a", "b", "c"], style: "CIRCLE" };
    case "IMAGE_ANSWER":
      return { kind, imageUrl: "", answerSpace: "LINES", heightMm: 50 };
    case "ACTIVITY":
      return newActivityBlock("KDG_SEQUENCE_CHAIN")!;
  }
}

function normalizeBlock(raw: unknown): CustomBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  switch (b.kind) {
    case "PICTURE": {
      const clipartId = str(b.clipartId) || undefined;
      const customImageUrl = str(b.customImageUrl) || undefined;
      // a count, once given (even 1), keeps the on-page Fewer/More; none or below 1 means a plain single picture
      const copies = typeof b.count === "number" && Number.isFinite(b.count) ? Math.min(MAX_PICTURE_COPIES, Math.round(b.count)) : 0;
      return {
        kind: "PICTURE",
        ...(clipartId ? { clipartId } : {}),
        ...(customImageUrl ? { customImageUrl } : {}),
        size: oneOf(b.size, SIZES, "M"),
        ...(copies >= 1 ? { count: copies } : {}),
      };
    }
    case "TEXT":
      return { kind: "TEXT", text: str(b.text), size: oneOf(b.size, SIZES, "M"), ...(b.bold ? { bold: true } : {}), ...(b.heading === true ? { heading: true } : {}) };
    case "TRACE":
      return { kind: "TRACE", text: str(b.text) };
    case "BOX":
      return {
        kind: "BOX",
        count: clamp(b.count, 1, 6, 1),
        ...(b.round ? { round: true } : {}),
        ...(str(b.answer) ? { answer: str(b.answer) } : {}),
        ...(b.big === true ? { big: true } : {}),
      };
    case "LINES":
      return { kind: "LINES", ruling: oneOf(b.ruling, RULINGS, "FOUR_LINE"), count: clamp(b.count, 1, 4, 1), ...(str(b.answer) ? { answer: str(b.answer) } : {}) };
    case "TICK":
      return { kind: "TICK", ...(typeof b.answer === "boolean" ? { answer: b.answer } : {}) };
    case "CHOICES": {
      const options = (Array.isArray(b.options) ? b.options : []).filter((o): o is string => typeof o === "string").slice(0, 5);
      while (options.length < 2) options.push("");
      const ci = typeof b.correctIndex === "number" && b.correctIndex >= 0 && b.correctIndex < options.length ? Math.round(b.correctIndex) : undefined;
      return { kind: "CHOICES", options, style: oneOf(b.style, ["CIRCLE", "TICK"] as const, "CIRCLE"), ...(ci !== undefined ? { correctIndex: ci } : {}) };
    }
    case "IMAGE_ANSWER":
      return {
        kind: "IMAGE_ANSWER",
        imageUrl: str(b.imageUrl),
        answerSpace: oneOf(b.answerSpace, ["LINES", "BOX", "NONE"] as const, "LINES"),
        heightMm: clamp(b.heightMm, 20, 150, 50),
      };
    case "ACTIVITY": {
      if (!embeddable(b.type)) return null;
      const type = b.type as string;
      // the same merge a saved activity gets: defaults, then legacy defaults, then what was saved
      const config = b.config && typeof b.config === "object" ? parseKindergartenConfig(type, JSON.stringify(b.config)) : parseKindergartenConfig(type);
      return { kind: "ACTIVITY", type, config };
    }
    default:
      return null;
  }
}

/** Tidies any saved or sent config: unknown or broken blocks are dropped, numbers clamped. Never throws. */
export function normalizeCustomConfig(raw: unknown): CustomActivityConfig {
  const c = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const cells = (Array.isArray(c.cells) ? c.cells : []).map((cell) => {
    const blocks = cell && typeof cell === "object" && Array.isArray((cell as { blocks?: unknown }).blocks) ? (cell as { blocks: unknown[] }).blocks : [];
    return { blocks: blocks.map(normalizeBlock).filter((b): b is CustomBlock => b !== null) };
  });
  const libraryId = str(c.libraryId);
  const shape = str(c.shape);
  const itemLabels = oneOf(c.itemLabels, ["NONE", "LETTERS", "NUMBERS"] as const, "NONE");
  return {
    instruction: str(c.instruction),
    cells,
    perRow: clamp(c.perRow, 1, 4, 3),
    ...(libraryId ? { libraryId } : {}),
    ...(shape ? { shape } : {}),
    ...(itemLabels !== "NONE" ? { itemLabels } : {}),
    ...(c.itemBox === true ? { itemBox: true } : {}),
  };
}

export function customDefaultConfig(): CustomActivityConfig {
  return { instruction: "Look and write.", perRow: 3, cells: [{ blocks: [newBlock("PICTURE"), newBlock("BOX")] }] };
}

export function validateCustomConfig(raw: unknown): { valid: boolean; error?: string } {
  const c = normalizeCustomConfig(raw);
  if (!c.cells.some((cell) => cell.blocks.length > 0)) return { valid: false, error: "Add at least one block." };
  if (JSON.stringify(c).length > CUSTOM_CONFIG_MAX_CHARS) return { valid: false, error: CUSTOM_TOO_LARGE };
  return { valid: true };
}

export function copyCell(c: CustomActivityConfig, index: number): CustomActivityConfig {
  const cells = [...c.cells];
  cells.splice(index + 1, 0, structuredClone(c.cells[index]));
  return { ...c, cells };
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Short enough to share a row with another half-width activity: one per row, few cells, small blocks. */
export function isCustomHalfWidth(c: CustomActivityConfig): boolean {
  if (c.cells.some((cell) => cell.blocks.some((b) => b.kind === "ACTIVITY"))) {
    // an embedded activity: only when it is all there is, and it fits half the page itself
    const only = c.cells.length === 1 && c.cells[0].blocks.length === 1 ? c.cells[0].blocks[0] : undefined;
    if (only?.kind !== "ACTIVITY") return false;
    return embeddable(only.type)?.halfWidth?.(only.config) === true;
  }
  if (c.perRow !== 1 || c.cells.length > 4) return false;
  return c.cells.every((cell) => cell.blocks.length <= 3 && cell.blocks.every((b) => b.kind !== "LINES" && b.kind !== "IMAGE_ANSWER" && b.kind !== "TRACE"));
}

export function customSummary(c: CustomActivityConfig): string {
  const name = (b: CustomBlock) => (b.kind === "ACTIVITY" ? (getKindergartenActivity(b.type)?.shortLabel ?? b.type) : b.kind.toLowerCase().replace("_", " "));
  const kinds = [...new Set(c.cells.flatMap((cell) => cell.blocks.map(name)))];
  return `${c.cells.length} ${c.cells.length === 1 ? "cell" : "cells"} · ${kinds.join(", ")}`;
}
