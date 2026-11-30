import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { carryColumns, verticalSumDefaultConfig, verticalSumPlugin, VerticalSumBody, type VerticalSumConfig } from "./verticalSum";
import { parseKindergartenConfig } from "../registry";

describe("vertical sums for KG", () => {
  it("refuses a take-away that goes below zero", () => {
    const c = { ...verticalSumDefaultConfig(), op: "SUBTRACT" as const, rows: [{ a: 5, b: 2 }, { a: 2, b: 7 }] };
    expect(verticalSumPlugin.validateConfig(c).valid).toBe(false);
    expect(verticalSumPlugin.validateConfig({ ...c, rows: [{ a: 5, b: 2 }] }).valid).toBe(true);
  });

  it("leaves a single-digit answer box wide enough to write in", () => {
    const html = renderToStaticMarkup(<VerticalSumBody config={{ ...verticalSumDefaultConfig(), rows: [{ a: 2, b: 3 }] }} />);
    expect(html).toMatch(/min-width:\s*3rem/);
  });
});

describe("carry and borrow boxes", () => {
  const Editor = verticalSumPlugin.renderEditor as unknown as React.ComponentType<Record<string, unknown>>;
  const base = { op: "ADD" as const, rows: [{ a: 47, b: 38 }], placeValue: false, instruction: "Add:" };
  const boxes = (html: string) => (html.match(/border-dashed/g) ?? []).length;
  const render = (c: object, showKey?: boolean) => renderToStaticMarkup(<VerticalSumBody config={{ ...base, ...c } as never} showKey={showKey} />);

  it("finds the carry and borrow columns", () => {
    expect(carryColumns("ADD", 47, 38)).toEqual([1]);
    expect(carryColumns("ADD", 95, 17)).toEqual([1, 2]);
    expect(carryColumns("SUBTRACT", 52, 27)).toEqual([0]);
    expect(carryColumns("ADD", 12, 13)).toEqual([]);
    expect(carryColumns("MULTIPLY", 12, 9)).toEqual([]);
  });
  it("AUTO shows boxes only over the carry columns", () => {
    expect(boxes(render({ carryBoxes: "AUTO" }))).toBe(1);
    expect(boxes(render({ carryBoxes: "AUTO", rows: [{ a: 12, b: 13 }] }))).toBe(0);
  });
  it("ALL shows a box over every column but the ones column", () => {
    expect(boxes(render({ carryBoxes: "ALL", rows: [{ a: 95, b: 17 }] }))).toBe(2);
  });
  it("the key fills the carry box with 1", () => {
    expect(render({ carryBoxes: "AUTO" }, true)).toMatch(/border-dashed[^>]*>1</);
    expect(render({ carryBoxes: "AUTO", op: "SUBTRACT", rows: [{ a: 52, b: 27 }] }, true)).toMatch(/border-dashed[^>]*>1</);
  });
  it("hides the carry option for multiply", () => {
    const html = renderToStaticMarkup(
      <Editor {...({ config: { ...base, op: "MULTIPLY", carryBoxes: "AUTO" }, onChange() {}, instructionText: "", onInstructionChange() {} } as Record<string, unknown>)} />,
    );
    expect(html).not.toContain("Carry boxes");
    const add = renderToStaticMarkup(
      <Editor {...({ config: base, onChange() {}, instructionText: "", onInstructionChange() {} } as Record<string, unknown>)} />,
    );
    expect(add).toContain("Carry boxes");
  });
  it("a saved sum from before carry boxes prints none", () => {
    const saved = JSON.stringify({ op: "ADD", rows: [{ a: 47, b: 38 }], placeValue: false, instruction: "Add:" });
    const cfg = parseKindergartenConfig<VerticalSumConfig>("KDG_VERTICAL_SUM", saved);
    expect(cfg.carryBoxes).toBe("OFF");
    expect(boxes(renderToStaticMarkup(<VerticalSumBody config={cfg} />))).toBe(0);
    expect(boxes(renderToStaticMarkup(<VerticalSumBody config={cfg} showKey />))).toBe(0);
  });
  it("defaults turn carry boxes and place value on", () => {
    expect(verticalSumDefaultConfig()).toMatchObject({ carryBoxes: "AUTO", placeValue: true });
  });
});
