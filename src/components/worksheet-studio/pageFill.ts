import { DEFAULT_MIN_SCALE } from "@/lib/kindergarten/minScale";
import { rowHeight, rowsFor, type PackItem } from "@/lib/kindergarten/worksheetPack";
import { WORKSHEET_FIT_LEVELS, WORKSHEET_MAX_PAGES, worksheetItemZoom } from "@/lib/printFit";

/** The print area of an A4 page: 182 mm wide, 267 mm tall (14 mm margins). */
const A4_HEIGHT_PER_WIDTH = 267 / 182;
/** The smallest size print ever scales a worksheet to; below it the worksheet runs onto a third page. */
const MIN_SCALE = WORKSHEET_FIT_LEVELS[WORKSHEET_FIT_LEVELS.length - 1].zoom;

export type FillLevel = "fits" | "shrinks" | "overflow";

export type FillItem = { heightPx: number; min: number; half: boolean };

/**
 * How many A4 pages the worksheet needs at full size, from measured per-activity heights at print
 * width plus the unscaled header, and the largest fit-level zoom where every activity stays at or
 * above its own `min` floor and still fits within 2 pages (one A4 sheet, front and back).
 */
export function pageFill(
  items: readonly FillItem[],
  headerPx: number,
  widthPx: number,
): { pages: number; level: FillLevel; scale: number } {
  if (items.length === 0 || widthPx <= 0 || !Number.isFinite(widthPx)) {
    return { pages: 0, level: "fits", scale: 1 };
  }
  const safeHeader = Number.isFinite(headerPx) && headerPx > 0 ? headerPx : 0;
  const contentAt = (zoom: number) => {
    const packed: PackItem[] = items.map((it, idx) => {
      const h = Number.isFinite(it.heightPx) && it.heightPx > 0 ? it.heightPx : 0;
      const floor = Number.isFinite(it.min) ? Math.min(1, Math.max(0, it.min)) : DEFAULT_MIN_SCALE;
      return { id: String(idx), half: it.half, height: h * worksheetItemZoom(zoom, floor) };
    });
    const heightOf = new Map(packed.map((it) => [it.id, it.height]));
    return rowsFor(packed, 0).reduce((sum, row) => sum + rowHeight(row, heightOf, 0), 0);
  };

  const fullContent = contentAt(1);
  if (fullContent <= 0) return { pages: 0, level: "fits", scale: 1 };

  const pagePx = widthPx * A4_HEIGHT_PER_WIDTH;
  const maxHeight = WORKSHEET_MAX_PAGES * pagePx;
  const pages = +((safeHeader + fullContent) / pagePx).toFixed(2);
  // 1e-9 relative tolerance absorbs IEEE-754 sum drift without hiding real overflow.
  const limit = maxHeight * (1 + 1e-9);

  for (const fit of WORKSHEET_FIT_LEVELS) {
    if (safeHeader + contentAt(fit.zoom) <= limit) {
      return { pages, level: fit.zoom === 1 ? "fits" : "shrinks", scale: fit.zoom };
    }
  }
  return { pages, level: "overflow", scale: MIN_SCALE };
}
