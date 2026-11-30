/**
 * Worksheet packing: how activities sit on the page, and which order fills the pages best.
 *
 * A page is a stack of rows. A row is one full-width activity, or two columns of half-width
 * activities stacked (a tall one can sit beside two short ones). The rows follow from the order
 * alone: every run of consecutive half-width activities becomes one columns row.
 */

import { allAtFloor, WORKSHEET_FIT_LEVELS, WORKSHEET_MAX_PAGES } from "../printFit";
import { DEFAULT_MIN_SCALE } from "./minScale";

export type PackItem = { id: string; half: boolean; height: number };

export type LayoutRow = { kind: "full"; ids: [string] } | { kind: "columns"; left: string[]; right: string[] };

const stackHeight = (heights: number[], gap: number) =>
  heights.length ? heights.reduce((a, b) => a + b, 0) + gap * (heights.length - 1) : 0;

/**
 * How many of a run of half-width activities go in the left column (the rest go right), so the two
 * columns end as close to level as they can. On a tie the left column takes more, so it is never the shorter.
 */
export function splitColumns(heights: number[], gap: number): number {
  const n = heights.length;
  if (n <= 1) return n;
  let best = 1;
  let bestDiff = Infinity;
  for (let k = 1; k < n; k++) {
    const diff = Math.abs(stackHeight(heights.slice(0, k), gap) - stackHeight(heights.slice(k), gap));
    if (diff <= bestDiff) {
      best = k;
      bestDiff = diff;
    }
  }
  return best;
}

/** The rows the activities make in this order. Reading order (and numbering) is unchanged. */
export function rowsFor(items: PackItem[], gap: number): LayoutRow[] {
  const rows: LayoutRow[] = [];
  for (let i = 0; i < items.length; ) {
    if (!items[i].half) {
      rows.push({ kind: "full", ids: [items[i].id] });
      i++;
      continue;
    }
    let j = i;
    while (j < items.length && items[j].half) j++;
    const run = items.slice(i, j);
    const k = splitColumns(
      run.map((x) => x.height),
      gap,
    );
    rows.push({ kind: "columns", left: run.slice(0, k).map((x) => x.id), right: run.slice(k).map((x) => x.id) });
    i = j;
  }
  return rows;
}

/** A row's height: the activity, or the taller of the two columns. */
export function rowHeight(row: LayoutRow, heightOf: Map<string, number>, gap: number): number {
  const h = (ids: string[]) => stackHeight(ids.map((id) => heightOf.get(id) ?? 0), gap);
  return row.kind === "full" ? h(row.ids) : Math.max(h(row.left), h(row.right));
}

/** Usable heights of page 1 (below the worksheet header) and of later pages, and the gap between rows. */
export type PackPages = { page1: number; page2: number; gap: number };

type Laid = { pages: number; blank: number; orphans: number };

/** Lays the rows onto pages: a row that doesn't fit the rest of a page starts the next one. */
function layOut(order: PackItem[], pages: PackPages): Laid {
  const heightOf = new Map(order.map((i) => [i.id, i.height]));
  const rows = rowsFor(order, pages.gap);
  const halves = order.filter((i) => i.half).length;
  let count = 1;
  let used = 0;
  let blank = 0;
  let orphans = 0;
  const cap = () => (count === 1 ? pages.page1 : pages.page2);
  for (const row of rows) {
    const h = rowHeight(row, heightOf, pages.gap);
    const need = used > 0 ? used + pages.gap + h : h;
    // page 1 already carries the worksheet header when page1 < page2, so a row taller than page1 moves to page 2
    const overflowsPage1 = count === 1 && pages.page1 < pages.page2 && h > pages.page1;
    if (need > cap() && (used > 0 || overflowsPage1)) {
      blank += Math.max(0, cap() - used);
      count++;
      used = h;
    } else {
      used = need;
    }
    if (row.kind === "columns") {
      const col = (ids: string[]) => rowHeight({ kind: "full", ids: ids as [string] }, heightOf, pages.gap);
      // the shorter column leaves the space under it empty (half the page width)
      blank += (h - Math.min(col(row.left), col(row.right))) * 0.5;
      if (row.right.length === 0 && halves >= 2) orphans++;
    }
  }
  return { pages: count, blank, orphans };
}

/** How many pages the activities take in this order. */
export function pageCount(order: PackItem[], pages: PackPages): number {
  return layOut(order, pages).pages;
}

/** Empty space in this order: page bottoms before the last page and the space under shorter columns. */
export function blankArea(order: PackItem[], pages: PackPages): number {
  return layOut(order, pages).blank;
}

type Score = [number, number, number, number];

function score(order: PackItem[], pages: PackPages, startIndex: Map<string, number>): Score {
  const { pages: n, orphans, blank } = layOut(order, pages);
  const moved = order.reduce((s, it, k) => s + Math.abs(k - (startIndex.get(it.id) ?? k)), 0);
  return [n, orphans, Math.round(blank), moved];
}

const better = (a: Score, b: Score) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
};

/**
 * A first guess that fills each page in turn: from what is left, take the tallest piece that still fits
 * the rest of the page (a full-width activity, two small ones side by side, or one tall small one beside
 * two short ones stacked), ties going to the one that came first.
 */
function greedyFill(items: PackItem[], pages: PackPages): PackItem[] {
  const index = new Map(items.map((it, k) => [it.id, k]));
  const left = [...items];
  const out: PackItem[] = [];
  let room = pages.page1;
  let used = 0;
  const g = pages.gap;
  while (left.length) {
    const units: { items: PackItem[]; h: number }[] = [];
    const halves = left.filter((i) => i.half);
    for (const it of left) if (!it.half) units.push({ items: [it], h: it.height });
    for (let a = 0; a < halves.length; a++) {
      for (let b = a + 1; b < halves.length; b++) {
        units.push({ items: [halves[a], halves[b]], h: Math.max(halves[a].height, halves[b].height) });
        for (let c = b + 1; c < halves.length; c++) {
          const [t, s1, s2] = [halves[a], halves[b], halves[c]].sort((x, y) => y.height - x.height);
          units.push({ items: [t, s1, s2], h: Math.max(t.height, s1.height + g + s2.height) });
        }
      }
    }
    if (halves.length === 1 && units.length === 0) units.push({ items: halves, h: halves[0].height });
    const space = room - (used > 0 ? used + g : 0);
    const firstAt = (u: { items: PackItem[] }) => Math.min(...u.items.map((i) => index.get(i.id)!));
    const fitting = units.filter((u) => u.h <= space);
    let pick: { items: PackItem[]; h: number };
    if (fitting.length) {
      pick = fitting.reduce((best, u) => (u.h > best.h || (u.h === best.h && firstAt(u) < firstAt(best)) ? u : best));
    } else if (used === 0 && (room >= pages.page2 || pages.page1 >= pages.page2)) {
      pick = units.reduce((best, u) => (firstAt(u) < firstAt(best) ? u : best)); // too tall for any page: it goes alone
    } else {
      room = pages.page2;
      used = 0;
      continue;
    }
    out.push(...pick.items);
    for (const it of pick.items) left.splice(left.indexOf(it), 1);
    used = used > 0 ? used + g + pick.h : pick.h;
  }
  return out;
}

/**
 * Every order one step away: two activities swapped, or a run of 1–3 neighbouring ones taken out and put in
 * somewhere else (a pair of small activities has to move together, or it is split for a step).
 */
function* neighbours(order: PackItem[]): Generator<PackItem[]> {
  for (let i = 0; i < order.length; i++) {
    for (let j = i + 1; j < order.length; j++) {
      const swapped = [...order];
      [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
      yield swapped;
    }
  }
  for (let len = 1; len <= 3; len++) {
    for (let i = 0; i + len <= order.length; i++) {
      const run = order.slice(i, i + len);
      const rest = [...order.slice(0, i), ...order.slice(i + len)];
      for (let j = 0; j <= rest.length; j++) {
        if (j === i) continue; // back where it was
        yield [...rest.slice(0, j), ...run, ...rest.slice(j)];
      }
    }
  }
}

/**
 * How many orders one packing may try. A count, not a clock, so the same worksheet always packs the same way;
 * enough for a normal worksheet to finish, and it keeps a very long one from holding up the print preview.
 */
export const PACK_BUDGET = 6000;

/** One packing pass: the better of the given order and a page-filling guess, improved one step at a time. */
function packOnce(items: PackItem[], pages: PackPages, budget: { left: number }): PackItem[] {
  const startIndex = new Map(items.map((it, k) => [it.id, k]));
  const greedy = greedyFill(items, pages);
  let best = better(score(greedy, pages, startIndex), score(items, pages, startIndex)) ? greedy : [...items];
  let bestScore = score(best, pages, startIndex);
  for (let pass = 0; pass < 200 && budget.left > 0; pass++) {
    let improved = false;
    for (const next of neighbours(best)) {
      if (--budget.left < 0) break;
      const s = score(next, pages, startIndex);
      if (better(s, bestScore)) {
        best = next;
        bestScore = s;
        improved = true;
        break;
      }
    }
    if (!improved) break;
  }
  return best;
}

/**
 * The order that fills the pages best: fewest pages, then no small activity left without a partner,
 * then the least empty space, then as close to the given order as possible. The same input always gives
 * the same answer, and packing its own answer again changes nothing.
 */
export function packWorksheet(items: PackItem[], pages: PackPages): string[] {
  const budget = { left: PACK_BUDGET };
  let order = packOnce(items, pages, budget);
  // repeat until packing the result finds nothing better, so a second run is a no-op
  for (let k = 0; k < 5 && budget.left > 0; k++) {
    const again = packOnce(order, pages, budget);
    if (again.every((it, i) => it.id === order[i].id)) break;
    order = again;
  }
  return order.map((it) => it.id);
}

/** What the print preview measured for a worksheet at full size (px). `order` is the printed order. */
export type WorksheetMeasure = {
  order: string[];
  heights: Record<string, number>;
  half: Record<string, boolean>;
  /** Minimum print scale floor per activity id (missing entry falls back to DEFAULT_MIN_SCALE). */
  min?: Record<string, number>;
  /** Height of the worksheet header (school name, student details) above the first activity on page 1. */
  headerPx: number;
  pageHeightPx: number;
  /** Space print leaves between one activity (or row) and the next. */
  gapPx?: number;
};

/** Packing leaves this share of each page free, so small measuring differences never spill onto a third page. */
export const PACK_SAFETY = 0.97;

/**
 * Page heights for packing in real unscaled px: the worksheet header is never zoomed, so page 1 keeps its
 * real unscaled height minus the unscaled header, and the gap between rows is unscaled.
 */
export function packPagesAt(m: WorksheetMeasure, _zoom = 1): PackPages {
  void _zoom;
  const page = m.pageHeightPx * PACK_SAFETY;
  return { page1: page - m.headerPx, page2: page, gap: m.gapPx ?? 0 };
}

/** Per-item print floor from `m.min`, defaulting to DEFAULT_MIN_SCALE when missing or non-finite. */
export const itemFloor = (m: WorksheetMeasure, id: string): number => {
  const floor = m.min?.[id];
  return typeof floor === "number" && Number.isFinite(floor) ? floor : DEFAULT_MIN_SCALE;
};

/**
 * The largest print size (one of the sizes print steps through) at which the worksheet can be arranged on
 * 2 pages under per-item zoom floors — the size the arrangement is made for. Stops once every item has
 * reached its floor, since further levels cannot shrink anything.
 */
export function printZoomFor(m: WorksheetMeasure): number {
  const zooms = WORKSHEET_FIT_LEVELS.map((f) => f.zoom);
  const pages = packPagesAt(m, 1);
  const floors = m.order.map((id) => itemFloor(m, id));
  for (const zoom of zooms) {
    const items = itemsOf(m, zoom);
    // even perfectly packed, the activities need at least this much page (small ones count half)
    const need = items.reduce((sum, it) => sum + (it.half ? it.height / 2 : it.height), 0);
    if (need <= pages.page1 + pages.page2 && pageCount(inOrderOf(items, packWorksheet(items, pages)), pages) <= WORKSHEET_MAX_PAGES) {
      return zoom;
    }
    if (allAtFloor(zoom, floors)) return zoom;
  }
  return zooms[zooms.length - 1];
}

/**
 * The order the print preview should save, or null when nothing would change (or it can't tell). Arranged
 * for `zoom` when given (the size print actually settled on), otherwise for printZoomFor(m).
 */
export function arrangeForPrint(m: WorksheetMeasure, zoom?: number): string[] | null {
  if (m.order.length < 2 || m.order.some((id) => typeof m.heights[id] !== "number")) return null;
  const targetZoom = zoom ?? printZoomFor(m);
  const next = packWorksheet(itemsOf(m, targetZoom), packPagesAt(m, targetZoom));
  return next.every((id, i) => id === m.order[i]) ? null : next;
}

const itemsOf = (m: WorksheetMeasure, zoom: number): PackItem[] =>
  m.order.map((id) => ({
    id,
    half: Boolean(m.half[id]),
    height: (m.heights[id] ?? 0) * Math.max(zoom, itemFloor(m, id)),
  }));

const inOrderOf = (items: PackItem[], ids: string[]) => {
  const byId = new Map(items.map((i) => [i.id, i]));
  return ids.map((id) => byId.get(id)!);
};
