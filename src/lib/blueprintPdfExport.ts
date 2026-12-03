"use client";
/**
 * Class-wise blueprint PDFs, made in the browser: each sheet already on the page is drawn to a picture (the browser
 * shapes Hindi and Sanskrit, so nothing needs fonts), cut into A4 pages at row edges, and saved as one PDF per
 * class; several classes come as one zip.
 */
import { getFontEmbedCSS, toCanvas } from "html-to-image";
import { zipSync } from "fflate";
import { buildImagePdf, rowsPerPage, type PdfPageImage } from "./imagePdf";

export type ClassSheets = {
  className: string;
  /** The class's sheets (`.bp-sheet` elements) as rendered, in print order. */
  sheets: HTMLElement[];
};

/** Twice the screen's pixels: sharp when printed, still a small file. */
const PIXEL_RATIO = 2;
const JPEG_QUALITY = 0.9;

export function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim();
}

async function jpegBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  if (!blob) throw new Error("Could not draw the blueprint page.");
  return new Uint8Array(await blob.arrayBuffer());
}

async function capture(el: HTMLElement, fontEmbedCSS: string): Promise<PdfPageImage> {
  const canvas = await toCanvas(el, { pixelRatio: PIXEL_RATIO, backgroundColor: "#ffffff", fontEmbedCSS, cacheBust: false });
  return { jpeg: await jpegBytes(canvas), width: canvas.width, height: canvas.height };
}

/**
 * One sheet as A4 page pictures. A sheet longer than a page is split here, not cut from one picture: each page is
 * its own copy of the sheet holding only its chapter rows (the next pages under "Marks by chapter (continued)"),
 * drawn on its own, so no row is ever cut in half.
 */
async function sheetPages(sheet: HTMLElement, fontEmbedCSS: string): Promise<PdfPageImage[]> {
  const width = sheet.offsetWidth;
  const pageHeight = (width * 297) / 210;
  const tables = sheet.querySelectorAll<HTMLTableElement>(".bp-table");
  const chapterTable = tables.length > 1 ? tables[tables.length - 1] : null;
  if (sheet.offsetHeight <= pageHeight + 1 || !chapterTable) return [await capture(sheet, fontEmbedCSS)];

  const style = getComputedStyle(sheet);
  const padTop = parseFloat(style.paddingTop) || 0;
  const padBottom = parseFloat(style.paddingBottom) || 0;
  // room to spare, as the drawn copy may lay out a little differently from the page
  const slack = 24;
  const top = sheet.getBoundingClientRect().top;
  const bodyRows = Array.from(chapterTable.tBodies[0]?.rows ?? []);
  const heights = bodyRows.map((r) => r.getBoundingClientRect().height);
  const firstRowTop = bodyRows[0] ? bodyRows[0].getBoundingClientRect().top - top : 0;
  const heading = chapterTable.previousElementSibling as HTMLElement | null;
  const headingTop = heading ? heading.getBoundingClientRect().top - top : firstRowTop;
  const totalRow = chapterTable.tFoot?.getBoundingClientRect().height ?? 0;
  const firstRoom = pageHeight - padBottom - slack - firstRowTop;
  // a next page: its top margin, the chapter heading and the table's head row, then rows
  const nextRoom = pageHeight - padBottom - slack - (padTop + (firstRowTop - headingTop));
  const perPage = rowsPerPage(heights, firstRoom, nextRoom, totalRow);

  const pages: PdfPageImage[] = [];
  let from = 0;
  for (const [p, count] of perPage.entries()) {
    const copy = sheet.cloneNode(true) as HTMLElement;
    const copyTables = copy.querySelectorAll<HTMLTableElement>(".bp-table");
    const table = copyTables[copyTables.length - 1];
    Array.from(table.tBodies[0]?.rows ?? []).forEach((r, i) => {
      if (i < from || i >= from + count) r.remove();
    });
    if (p < perPage.length - 1) table.tFoot?.remove();
    if (p > 0) {
      // a next page holds only the chapter list
      for (const el of Array.from(copy.children)) {
        if (el !== table && el !== table.previousElementSibling) el.remove();
      }
      const h2 = table.previousElementSibling as HTMLElement | null;
      if (h2) {
        h2.textContent = `${h2.textContent} (continued)`;
        h2.style.marginTop = "0";
      }
    }
    copy.style.minHeight = p === 0 ? "" : "0";
    sheet.parentElement!.appendChild(copy);
    try {
      pages.push(await capture(copy, fontEmbedCSS));
    } finally {
      copy.remove();
    }
    from += count;
  }
  return pages;
}

function download(bytes: Uint8Array, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Downloads one PDF per class: the PDF itself for one class, a zip of them for several.
 * `fileName(className)` names a class's PDF (without .pdf); `zipName` names the zip (without .zip).
 */
export async function downloadClassPdfs(
  classes: ClassSheets[],
  names: { fileName: (className: string) => string; zipName: string },
  onProgress?: (done: number, total: number, className: string) => void,
): Promise<void> {
  const withSheets = classes.filter((c) => c.sheets.length > 0);
  if (withSheets.length === 0) return;
  // the fonts are read once and shared by every sheet: reading them per sheet is what makes this slow
  const fontEmbedCSS = await getFontEmbedCSS(withSheets[0].sheets[0]);
  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  let first: { name: string; bytes: Uint8Array } | null = null;
  for (const [i, c] of withSheets.entries()) {
    onProgress?.(i, withSheets.length, c.className);
    const pages: PdfPageImage[] = [];
    for (const sheet of c.sheets) pages.push(...(await sheetPages(sheet, fontEmbedCSS)));
    const name = `${safeFileName(names.fileName(c.className))}.pdf`;
    const bytes = buildImagePdf(pages);
    first ??= { name, bytes };
    files[name] = [bytes, { level: 0 }]; // pictures inside are compressed already
  }
  onProgress?.(withSheets.length, withSheets.length, "");
  if (withSheets.length === 1 && first) download(first.bytes, first.name, "application/pdf");
  else download(zipSync(files), `${safeFileName(names.zipName)}.zip`, "application/zip");
}
