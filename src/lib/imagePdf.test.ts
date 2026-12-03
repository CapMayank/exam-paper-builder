import { describe, expect, it } from "vitest";
import { buildImagePdf, rowsPerPage } from "./imagePdf";

const latin1 = (b: Uint8Array) => Array.from(b, (c) => String.fromCharCode(c)).join("");

describe("image PDF", () => {
  const jpeg = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 7) % 256);

  it("has one A4 page per image, and every cross-reference points at its object", () => {
    const pdf = latin1(buildImagePdf([{ jpeg: jpeg(300), width: 1000, height: 1414 }, { jpeg: jpeg(120), width: 1000, height: 500 }]));
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdf).toContain("/Count 2");
    expect(pdf.match(/\/Type \/Page /g)).toHaveLength(2);

    const xrefAt = Number(pdf.match(/startxref\n(\d+)/)![1]);
    expect(pdf.slice(xrefAt, xrefAt + 4)).toBe("xref");
    const rows = pdf.slice(xrefAt).split("\n").slice(3, 3 + 8);
    rows.forEach((row, i) => {
      const at = Number(row.slice(0, 10));
      expect(pdf.slice(at, at + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`);
    });
  });

  it("keeps the image bytes as they are and its length right", () => {
    const img = jpeg(256);
    const pdf = latin1(buildImagePdf([{ jpeg: img, width: 10, height: 10 }]));
    expect(pdf).toContain("/Length 256");
    expect(pdf).toContain(latin1(img));
  });

  it("draws a short image from the top of the page", () => {
    const pdf = latin1(buildImagePdf([{ jpeg: jpeg(10), width: 1000, height: 500 }]));
    // 595.28 wide, half as high, so it starts 297.64 below the top of an 841.89 page
    expect(pdf).toContain("q 595.28 0 0 297.64 0 544.25 cm /Im0 Do Q");
  });

  it("fits a picture taller than A4 to the page height, centred", () => {
    const pdf = latin1(buildImagePdf([{ jpeg: jpeg(10), width: 1000, height: 2828 }]));
    // half of A4's width, a quarter in from each side
    expect(pdf).toContain("q 297.7 0 0 841.89 148.79 0 cm /Im0 Do Q");
  });
});

describe("chapter rows on pages", () => {
  it("keeps every row on the first page when they fit", () => {
    expect(rowsPerPage([10, 10, 10], 100, 200, 10)).toEqual([3]);
  });

  it("carries the rows that do not fit on to the next pages", () => {
    // 4 rows of 30 fit the first page's 130, then 6 a next page of 190, then the last 2
    expect(rowsPerPage(Array(12).fill(30), 130, 190, 0)).toEqual([4, 6, 2]);
  });

  it("takes the last row over with the total row when the total does not fit", () => {
    expect(rowsPerPage([30, 30, 30], 95, 200, 20)).toEqual([2, 1]);
  });

  it("puts a row taller than a page on a page of its own", () => {
    expect(rowsPerPage([300, 10], 100, 200, 0)).toEqual([1, 1]);
  });
});
