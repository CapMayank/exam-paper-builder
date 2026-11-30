/**
 * The custom activity helpers that need the activity plugins: an embedded activity's defaults, half width and
 * label. Client side only (the plugins are client modules); customActivity.ts stays free of the registry so the
 * library API can tidy configs on the server.
 */
// Only called inside functions: registry → custom.tsx → this file (and minScale.ts) form a cycle,
// harmless while nothing here touches the registry or minScale while the modules are still loading.
import { getKindergartenActivity, parseKindergartenConfig } from "./registry";
import { isEmbeddableType, type CustomActivityConfig, type CustomBlock } from "./customActivity";
import { activityMinScale, DEFAULT_MIN_SCALE } from "./minScale";
import { fitsHalfWidth } from "./pairing";

type ActivityBlock = Extract<CustomBlock, { kind: "ACTIVITY" }>;
const MAX_CUSTOM_MIN_SCALE_DEPTH = 4;

/** An ACTIVITY block of this type with its default config; null for KDG_CUSTOM or an unknown type. */
export function newActivityBlock(type: string, subject?: string): CustomBlock | null {
  const plugin = isEmbeddableType(type) ? getKindergartenActivity(type) : undefined;
  return plugin ? { kind: "ACTIVITY", type, config: plugin.defaultConfig(subject) } : null;
}

/**
 * The config an embedded activity prints and edits with: the same merge a saved activity gets (defaults, then
 * legacy defaults, then what was saved); an empty config is the plain defaults. Unchanged without a plugin.
 */
export function embeddedConfig(block: ActivityBlock): unknown {
  if (!getKindergartenActivity(block.type)) return block.config;
  const saved = block.config && typeof block.config === "object" ? block.config : {};
  return Object.keys(saved).length ? parseKindergartenConfig(block.type, JSON.stringify(saved)) : parseKindergartenConfig(block.type);
}

/** Short enough to share a row with another half-width activity: one per row, few cells, small blocks. */
export function isCustomHalfWidth(c: CustomActivityConfig): boolean {
  if (c.cells.some((cell) => cell.blocks.some((b) => b.kind === "ACTIVITY"))) {
    // an embedded activity: only when it is all there is, and it fits half the page itself
    const only = c.cells.length === 1 && c.cells[0].blocks.length === 1 ? c.cells[0].blocks[0] : undefined;
    if (only?.kind !== "ACTIVITY") return false;
    return fitsHalfWidth(getKindergartenActivity(only.type), embeddedConfig(only));
  }
  if (c.perRow !== 1 || c.cells.length > 4) return false;
  return c.cells.every((cell) => cell.blocks.length <= 3 && cell.blocks.every((b) => b.kind !== "LINES" && b.kind !== "IMAGE_ANSWER" && b.kind !== "TRACE"));
}

export function customSummary(c: CustomActivityConfig): string {
  const name = (b: CustomBlock) => (b.kind === "ACTIVITY" ? (getKindergartenActivity(b.type)?.shortLabel ?? b.type) : b.kind.toLowerCase().replace("_", " "));
  const kinds = [...new Set(c.cells.flatMap((cell) => cell.blocks.map(name)))];
  return `${c.cells.length} ${c.cells.length === 1 ? "cell" : "cells"} · ${kinds.join(", ")}`;
}

function customMinScaleAt(config: unknown, depth: number, seen: Set<object>): number {
  let floor = DEFAULT_MIN_SCALE;
  if (!config || typeof config !== "object" || depth >= MAX_CUSTOM_MIN_SCALE_DEPTH || seen.has(config)) {
    return floor;
  }
  const cells = (config as { cells?: unknown }).cells;
  if (!Array.isArray(cells)) return floor;

  const nextSeen = new Set(seen);
  nextSeen.add(config);

  for (const cell of cells) {
    if (!cell || typeof cell !== "object") continue;
    const blocks = (cell as { blocks?: unknown }).blocks;
    if (!Array.isArray(blocks)) continue;
    for (const block of blocks) {
      if (!block || typeof block !== "object") continue;
      const b = block as { kind?: unknown; type?: unknown; config?: unknown };
      if (b.kind === "LINES" || b.kind === "TRACE") {
        floor = Math.max(floor, 0.85);
      } else if (b.kind === "ACTIVITY" && typeof b.type === "string") {
        let blockFloor = DEFAULT_MIN_SCALE;
        try {
          if (!(b.config && typeof b.config === "object" && nextSeen.has(b.config))) {
            const resolved = embeddedConfig({ kind: "ACTIVITY", type: b.type, config: b.config });
            blockFloor =
              b.type === "KDG_CUSTOM"
                ? customMinScaleAt(resolved, depth + 1, nextSeen)
                : activityMinScale(b.type, resolved);
          }
        } catch {
          blockFloor = DEFAULT_MIN_SCALE;
        }
        floor = Math.max(floor, blockFloor);
      }
    }
  }
  return floor;
}

/**
 * Highest print scale floor across all blocks in a custom activity config.
 * LINES / TRACE → 0.85; embedded ACTIVITY → that plugin's floor on embeddedConfig; anything else → 0.65.
 */
export function customMinScale(config: unknown): number {
  return customMinScaleAt(config, 0, new Set());
}
