import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderEditing } from "../edit-on-page/renderEditing.test-util";
import { addCountGroup, countItemsDefaultConfig, countItemsPlugin, removeCountGroup } from "./countItems";

const Print = countItemsPlugin.renderPrint;
const grouped = () => ({ ...countItemsDefaultConfig(), answerStyle: "SQUARE_BOX" as const, groups: [{ clipartId: "cat", count: 3 }] });

describe("count items on the page", () => {
  it("count items print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={countItemsDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
    expect(renderToStaticMarkup(<Print config={grouped()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });

  it("pictures can be swapped and groups added on the page", () => {
    const c = countItemsDefaultConfig();
    const html = renderEditing(<Print config={c} instructionText="" numberLabel="1." marks={2} />, c);
    expect(html).toContain('aria-label="Change picture"');
    expect(html).toContain("+ Add one more");
    expect(html).toContain('aria-label="Instruction"');
    const g = grouped();
    expect(renderEditing(<Print config={g} instructionText="" numberLabel="1." marks={2} />, g).match(/aria-label="Remove"/g)).toHaveLength(1);
  });

  it("addCountGroup and removeCountGroup", () => {
    const c = { ...countItemsDefaultConfig(), answerStyle: "CHOICE_OPTIONS" as const };
    const one = addCountGroup(c);
    expect(one.groups).toEqual([{ clipartId: c.clipartId, count: 3 }]);
    expect(one.answerStyle).toBe("SQUARE_BOX");
    const two = addCountGroup({ ...one, groups: [{ clipartId: "cat", count: 5 }] });
    expect(two.groups).toEqual([{ clipartId: "cat", count: 5 }, { clipartId: "cat", count: 3 }]);
    expect(removeCountGroup(two, 0).groups).toEqual([{ clipartId: "cat", count: 3 }]);
  });

  it("panel shows only the up-front choices", () => {
    const Panel = countItemsPlugin.renderPanel!;
    const html = renderToStaticMarkup(<Panel config={countItemsDefaultConfig()} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />);
    for (const t of ["How many", "Answer", "Box", "Circle", "Choose", "Layout", "Row", "Grid", "Scattered"]) expect(html).toContain(t);
  });

  it("addCountGroup stops at 6 rows in all", () => {
    const c = { ...countItemsDefaultConfig(), groups: Array.from({ length: 5 }, () => ({ clipartId: "cat", count: 2 })) };
    expect(addCountGroup(c).groups).toHaveLength(5);
  });
});
