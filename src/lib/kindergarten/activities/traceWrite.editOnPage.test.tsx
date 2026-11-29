import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { TraceWriteConfig } from "../types";
import { renderEditing } from "../edit-on-page/renderEditing.test-util";
import { addTraceLine, removeTraceLine, traceWriteDefaultConfig, traceWritePlugin } from "./traceWrite";

const Print = traceWritePlugin.renderPrint;
const twoLines = (): TraceWriteConfig => ({
  ...traceWriteDefaultConfig(),
  lines: [
    { promptText: "A B C", traceDotted: true, repeatCount: 2 },
    { promptText: "cat", traceDotted: false, repeatCount: 1 },
  ],
});

describe("trace & write on the page", () => {
  it("trace & write print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={traceWriteDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
    expect(renderToStaticMarkup(<Print config={twoLines()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });

  it("lines are retyped, added and removed on the page", () => {
    const c = twoLines();
    const html = renderEditing(<Print config={c} instructionText="" numberLabel="1." marks={2} />, c);
    expect(html.match(/aria-label="Text to trace"/g)).toHaveLength(2);
    expect(html.match(/aria-label="Remove"/g)).toHaveLength(2);
    expect(html).toContain("+ Add one more");
    expect(html).toContain('aria-label="Instruction"');
  });

  it("helpers", () => {
    const c = twoLines();
    expect(addTraceLine(c).lines[2]).toEqual(c.lines[1]);
    expect(removeTraceLine(c, 0).lines).toEqual([c.lines[1]]);
    expect(removeTraceLine({ ...c, lines: c.lines.slice(0, 1) }, 0).lines).toHaveLength(1);
  });

  it("panel shows only the up-front choices", () => {
    const Panel = traceWritePlugin.renderPanel!;
    const html = renderToStaticMarkup(<Panel config={traceWriteDefaultConfig()} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />);
    for (const t of ["Lines", "4-line", "2-line", "Single", "Boxes", "Trace or copy", "Dotted", "Solid", "More choices"]) expect(html).toContain(t);
  });

  it("addTraceLine stops at 6", () => {
    const c = twoLines();
    const full = { ...c, lines: Array.from({ length: 6 }, () => c.lines[0]) };
    expect(addTraceLine(full).lines).toHaveLength(6);
  });
});
