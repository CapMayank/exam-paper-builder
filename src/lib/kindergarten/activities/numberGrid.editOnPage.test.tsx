import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderEditing } from "../edit-on-page/renderEditing.test-util";
import { numberGridDefaultConfig, numberGridPlugin, toggleGridCell } from "./numberGrid";

const Print = numberGridPlugin.renderPrint;

describe("number grid on the page", () => {
  it("number grid print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={numberGridDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });

  it("cells are tap-to-blank on the page", () => {
    const c = numberGridDefaultConfig();
    const html = renderEditing(<Print config={c} instructionText="" numberLabel="1." marks={2} />, c);
    expect(html.match(/aria-pressed=/g)).toHaveLength(c.cells.length);
    expect(html).toContain('aria-label="Instruction"');
  });

  it("toggleGridCell flips only that cell", () => {
    const c = numberGridDefaultConfig();
    const next = toggleGridCell(c, 1);
    expect(next.cells[1].isBlank).toBe(!c.cells[1].isBlank);
    expect(next.cells.filter((x, i) => i !== 1)).toEqual(c.cells.filter((x, i) => i !== 1));
  });

  it("panel shows only the up-front choices", () => {
    const Panel = numberGridPlugin.renderPanel!;
    const html = renderToStaticMarkup(<Panel config={numberGridDefaultConfig()} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />);
    for (const t of ["Which numbers", "1–20", "1–50", "1–100", "Which are blank", "Every 2nd", "More choices"]) expect(html).toContain(t);
    expect(html).not.toContain("Tap a box");
  });
});
