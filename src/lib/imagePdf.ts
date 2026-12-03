/**
 * A minimal PDF of A4 pages, each one JPEG image laid across the page width from the top. Enough for printing
 * a page drawn by the browser (the browser shapes Hindi and Sanskrit, so the PDF needs no fonts). Safe on client
 * and server.
 */

export type PdfPageImage = {
  /** JPEG bytes. */
  jpeg: Uint8Array;
  /** The image's size in pixels. */
  width: number;
  height: number;
};

/** A4 in PDF points. */
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;

const enc = new TextEncoder();

export function buildImagePdf(pages: PdfPageImage[]): Uint8Array {
  if (pages.length === 0) throw new Error("A PDF needs at least one page.");
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? enc.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, ...parts: Array<string | Uint8Array>) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    for (const p of parts) push(p);
    push("\nendobj\n");
  };

  // 1 catalog, 2 page tree, then three objects a page: page, its drawing, its image
  const pageId = (i: number) => 3 + i * 3;
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  pages.forEach((p, i) => {
    const id = pageId(i);
    // across the page width from the top; a picture taller than A4 is fitted to the height instead, centred
    let w = A4_WIDTH_PT;
    let h = (A4_WIDTH_PT * p.height) / p.width;
    if (h > A4_HEIGHT_PT) {
      w = (A4_HEIGHT_PT * p.width) / p.height;
      h = A4_HEIGHT_PT;
    }
    const draw = `q ${fmt(w)} 0 0 ${fmt(h)} ${fmt((A4_WIDTH_PT - w) / 2)} ${fmt(A4_HEIGHT_PT - h)} cm /Im0 Do Q`;
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH_PT} ${A4_HEIGHT_PT}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`,
    );
    object(id + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    object(
      id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`,
      p.jpeg,
      "\nendstream",
    );
  });

  const count = 3 + pages.length * 3;
  const xrefAt = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/**
 * Which chapter rows go on which page: as many as fit on the first page under the question pattern, then as many
 * as fit under a repeated chapter heading on each next page. The total row must end on the last page with a row.
 * `rows` are the rows' heights; returns each page's row count.
 */
export function rowsPerPage(rows: number[], firstRoom: number, nextRoom: number, totalRow: number): number[] {
  const pages: number[] = [];
  let room = firstRoom;
  let count = 0;
  for (const h of rows) {
    if (h > room && count > 0) {
      pages.push(count);
      count = 0;
      room = nextRoom;
    }
    count++;
    room -= h;
  }
  if (totalRow > room && count > 1) {
    // the total row does not fit: the last row goes over with it
    pages.push(count - 1);
    count = 1;
  }
  pages.push(count);
  return pages;
}
