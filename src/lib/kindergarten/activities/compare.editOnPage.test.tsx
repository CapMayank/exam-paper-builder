import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { CompareConfig } from "../types";
import { renderEditing } from "../edit-on-page/renderEditing.test-util";
import { addCompareRow, compareDefaultConfig, comparePlugin, nudgeCompare, removeCompareRow, setCompareMode } from "./compare";

const Print = comparePlugin.renderPrint;
const ts = (): CompareConfig => ({ ...compareDefaultConfig(), mode: "TALLEST_SHORTEST", rows: [{ clipartId: "tree", left: 2, right: 5, sizes: [2, 5, 3] }] });

describe("compare on the page", () => {
  it("compare print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={compareDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
    expect(renderToStaticMarkup(<Print config={ts()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });

  it("pictures, sizes and pairs are edited on the page", () => {
    const c = compareDefaultConfig();
    const html = renderEditing(<Print config={c} instructionText="" numberLabel="1." marks={2} />, c);
    expect(html).toContain('aria-label="Change picture"');
    expect(html).toContain('aria-label="Bigger"');
    expect(html).toContain('aria-label="Smaller"');
    expect(html).toContain("+ Add one more");
    expect(html.match(/aria-label="Remove"/g)).toHaveLength(3);
  });

  it("helpers", () => {
    const c = compareDefaultConfig();
    expect(addCompareRow(c).rows).toHaveLength(4);
    expect(removeCompareRow({ ...c, rows: c.rows.slice(0, 1) }, 0).rows).toHaveLength(1);
    expect(nudgeCompare(c, 0, 0, 1).rows[0].left).toBe(3);
    expect(nudgeCompare(c, 1, 0, 1).rows[1].left).toBe(5); // capped at 5 for sizes
    const t = nudgeCompare(ts(), 0, 2, -1);
    expect(t.rows[0].sizes).toEqual([2, 5, 2]);
    const { config, instruction } = setCompareMode(c, "", "MORE");
    expect(config.mode).toBe("MORE");
    expect(instruction).toBe("Circle the group that has more:");
  });

  it("panel shows only the up-front choices", () => {
    const Panel = comparePlugin.renderPanel!;
    const html = renderToStaticMarkup(<Panel config={compareDefaultConfig()} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />);
    for (const t of ["What to compare", "Circle the bigger one", "Write T for tallest, S for shortest"]) expect(html).toContain(t);
  });

  it("addCompareRow stops at 6", () => {
    const c = compareDefaultConfig();
    const full = { ...c, rows: Array.from({ length: 6 }, () => c.rows[0]) };
    expect(addCompareRow(full).rows).toHaveLength(6);
  });
});
