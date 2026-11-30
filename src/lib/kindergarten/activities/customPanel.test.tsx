import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { addItem, addPiece, SHAPES, startWithShape } from "../customShapes";
import type { CustomActivityConfig, CustomBlock } from "../customActivity";
import { CustomPanel, EmbeddedBlockPanel, layoutOf, selectedBlock } from "./customPanel";
import { numberNeighboursDefaultConfig } from "./numberNeighbours";

const render = (c: CustomActivityConfig) => renderToStaticMarkup(<CustomPanel config={c} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />);

describe("custom activity panel", () => {
  it("shows shapes, row count and size", () => {
    const html = render(startWithShape("PICTURE_BOX"));
    for (const t of ["Item looks like", "Picture + box", "Question + answer line", "How many in a row", "Size"]) expect(html).toContain(t);
    expect(html).not.toContain("Your own shape");
  });

  it("marks your own shape after a piece is added", () => {
    const html = render(addPiece(startWithShape("PICTURE_BOX"), "TICK"));
    expect(html).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*Your own shape/);
  });

  it("offers 1 to 4 in a row", () => {
    const html = render({ ...startWithShape("QUESTION_LINE"), perRow: 1 });
    const row = html.slice(html.indexOf("How many in a row"), html.indexOf(">Size<"));
    expect([...row.matchAll(/<\/span>(\d)<\/button>/g)].map((m) => m[1])).toEqual(["1", "2", "3", "4"]);
    expect(row).toMatch(/aria-pressed="true"(?:(?!<\/button>).)*>1<\/button>/);
  });

  it("shows shapes in three groups", () => {
    const html = render(startWithShape("PICTURE_BOX"));
    const at = (t: string) => html.indexOf(t);
    expect(at("Item looks like")).toBeGreaterThan(-1);
    expect(at("Item looks like")).toBeLessThan(at("Letters &amp; words"));
    expect(at("Letters &amp; words")).toBeLessThan(at(">Numbers<"));
    expect(at(">Numbers<")).toBeLessThan(at(">Pictures<"));
    for (const s of SHAPES) expect(html, s.label).toContain(s.label.replace("&", "&amp;"));
  });

  it("your own shape appears once after the groups", () => {
    const html = render(addPiece(startWithShape("PICTURE_BOX"), "TICK"));
    expect(html.match(/Your own shape/g)).toHaveLength(1);
    expect(html.indexOf("Your own shape")).toBeGreaterThan(html.indexOf(">Pictures<"));
  });

  describe("an embedded activity", () => {
    const neighbours: CustomBlock = { kind: "ACTIVITY", type: "KDG_NUMBER_NEIGHBOURS", config: numberNeighboursDefaultConfig() };
    const withActivity: CustomActivityConfig = { instruction: "x", perRow: 1, cells: [{ blocks: [{ kind: "PICTURE", clipartId: "apple", size: "M" }, neighbours] }] };

    it("offers to edit each embedded activity", () => {
      const html = render(withActivity);
      expect(html).toMatch(/<button[^>]*>(?:(?!<\/button>).)*Number Neighbours/);
      expect(render(startWithShape("PICTURE_BOX"))).not.toContain("Number Neighbours");
    });

    it("shows that activity's own editor, with a way back and no instruction field", () => {
      const html = renderToStaticMarkup(<EmbeddedBlockPanel config={withActivity} at={{ cell: 0, block: 1 }} onChange={() => {}} onBack={() => {}} />);
      expect(html).toContain("Back to custom activity");
      expect(html.indexOf("Back to custom activity")).toBeLessThan(html.indexOf("Number Neighbours"));
      expect(html).not.toContain('aria-label="Instruction"');
      expect(html).toContain("Find the number"); // the neighbours editor's own choices
    });

    it("stays picked while the activity is edited, and lets go once the blocks move", () => {
      const at = { cell: 0, block: 1 };
      const sel = { at, layout: layoutOf(withActivity) };
      expect(selectedBlock(withActivity, sel)).toEqual(at);
      // its own config changed: still the same block
      const edited = { ...withActivity, cells: [{ blocks: [withActivity.cells[0].blocks[0], { ...neighbours, config: { ...numberNeighboursDefaultConfig(), mode: "BEFORE" } }] }] };
      expect(selectedBlock(edited, sel)).toEqual(at);
      // a piece before it taken out: position 1 is gone or another block
      expect(selectedBlock({ ...withActivity, cells: [{ blocks: [neighbours] }] }, sel)).toBeNull();
      // pieces swapped: position 1 now holds the picture
      expect(selectedBlock({ ...withActivity, cells: [{ blocks: [neighbours, withActivity.cells[0].blocks[0]] }] }, sel)).toBeNull();
      // a second activity of another type put in its place
      expect(selectedBlock({ ...withActivity, cells: [{ blocks: [withActivity.cells[0].blocks[0], { ...neighbours, type: "KDG_VERTICAL_SUM" }] }] }, sel)).toBeNull();
      // an item added
      expect(selectedBlock(addItem(withActivity), sel)).toBeNull();
      expect(selectedBlock(withActivity, null)).toBeNull();
    });
  });
});
