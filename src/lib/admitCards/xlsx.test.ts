import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { readFirstSheet } from "./xlsx";

function build(opts: {
  sheetPath?: string;
  sheetXml: string;
  sharedStrings?: string;
}): Uint8Array {
  const sheetPath = opts.sheetPath ?? "worksheets/sheet1.xml";
  return zipSync({
    "[Content_Types].xml": strToU8(
      `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>`,
    ),
    "xl/workbook.xml": strToU8(
      `<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<Relationships><Relationship Id="rId2" Type="x" Target="worksheets/other.xml"/><Relationship Target="${sheetPath}" Type="x" Id="rId1"/></Relationships>`,
    ),
    "xl/sharedStrings.xml": strToU8(
      opts.sharedStrings ?? `<sst><si><t>Roll</t></si><si><t>StudentN</t></si></sst>`,
    ),
    [`xl/${sheetPath}`]: strToU8(opts.sheetXml),
  });
}

const wrap = (rows: string) =>
  `<worksheet><sheetData>${rows}</sheetData></worksheet>`;

describe("readFirstSheet", () => {
  it("reads shared strings, numbers and inline strings by cell ref", () => {
    const xml = wrap(
      `<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>` +
        `<row r="2"><c r="A2"><v>1001</v></c><c r="C2" t="inlineStr"><is><t>TEST NAME</t></is></c></row>`,
    );
    expect(readFirstSheet(build({ sheetXml: xml }))).toEqual([
      ["Roll", "StudentN"],
      [1001, null, "TEST NAME"],
    ]);
  });

  it("decodes XML entities", () => {
    const xml = wrap(`<row r="1"><c r="A1" t="s"><v>0</v></c></row>`);
    const out = readFirstSheet(
      build({ sheetXml: xml, sharedStrings: `<sst><si><t>A &amp; B</t></si></sst>` }),
    );
    expect(out).toEqual([["A & B"]]);
  });

  it("joins rich-text runs in shared strings", () => {
    const xml = wrap(`<row r="1"><c r="A1" t="s"><v>0</v></c></row>`);
    const out = readFirstSheet(
      build({
        sheetXml: xml,
        sharedStrings: `<sst><si><r><t>Ab</t></r><r><t xml:space="preserve"> Cd</t></r></si></sst>`,
      }),
    );
    expect(out).toEqual([["Ab Cd"]]);
  });

  it("follows the first sheet in workbook order, not sheet1.xml by name", () => {
    const xml = wrap(`<row r="1"><c r="A1"><v>7</v></c></row>`);
    expect(
      readFirstSheet(build({ sheetPath: "worksheets/sheet3.xml", sheetXml: xml })),
    ).toEqual([[7]]);
  });

  it("handles self-closing cells, missing <v>, any attribute order, str and bool", () => {
    const xml = wrap(
      `<row r="1"><c r="A1"/><c t="str" r="B1"><f>x</f><v>Hi</v></c><c r="C1" t="b"><v>1</v></c><c r="D1" t="s"></c></row>`,
    );
    expect(readFirstSheet(build({ sheetXml: xml }))).toEqual([
      [null, "Hi", 1, null],
    ]);
  });

  it("maps multi-letter columns and skips empty rows as empty arrays", () => {
    const xml = wrap(
      `<row r="1"><c r="AA1"><v>2</v></c></row><row r="3"><c r="A3"><v>3</v></c></row>`,
    );
    const rows = readFirstSheet(build({ sheetXml: xml }));
    expect(rows[0]![26]).toBe(2);
    expect(rows[0]!.slice(0, 26).every((c) => c === null)).toBe(true);
    expect(rows[1]).toEqual([]);
    expect(rows[2]).toEqual([3]);
  });

  it("rejects a non-xlsx file", () => {
    expect(() => readFirstSheet(new TextEncoder().encode("hello"))).toThrow(
      "Not an Excel .xlsx file",
    );
  });
});
