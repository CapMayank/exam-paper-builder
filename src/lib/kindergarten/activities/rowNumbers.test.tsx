import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "../registry";
import { getKindergartenActivity } from "../registry";

/** Each activity's default config, made to print rows (count items prints rows only with extra groups), and its row count. */
const cases: [string, (c: Record<string, unknown>) => Record<string, unknown>, (c: Record<string, unknown>) => number][] = [
  ["KDG_CIRCLE_NUMBER", (c) => c, (c) => (c.rows as unknown[]).length],
  ["KDG_COUNT_ITEMS", (c) => ({ ...c, groups: [{ clipartId: "ball", count: 3 }, { clipartId: "star", count: 2 }] }), (c) => 1 + (c.groups as unknown[]).length],
  ["KDG_NUMBER_NEIGHBOURS", (c) => c, (c) => (c.rows as unknown[]).length],
  ["KDG_VERTICAL_SUM", (c) => c, (c) => (c.rows as unknown[]).length],
];

const print = (type: string, config: unknown) => {
  const Print = getKindergartenActivity(type)!.renderPrint as unknown as React.ComponentType<Record<string, unknown>>;
  return renderToStaticMarkup(<Print config={config} instructionText="" />);
};

describe("row numbers", () => {
  it.each(cases)("%s numbers its rows by default and can hide them", (type, rows, count) => {
    const cfg = rows(getKindergartenActivity(type)!.defaultConfig("English") as Record<string, unknown>);
    const html = print(type, cfg);
    expect(html.match(/data-row-number/g)).toHaveLength(count(cfg));
    expect(html).toContain("(1)");
    expect(print(type, { ...cfg, rowNumbers: false })).not.toContain("data-row-number");
  });

  it("count & match keeps its row numbers, now from the shared marker", () => {
    const p = getKindergartenActivity("KDG_COUNT_MATCH")!;
    const cfg = p.defaultConfig("English") as { rows: unknown[] };
    expect(print("KDG_COUNT_MATCH", cfg).match(/data-row-number/g)).toHaveLength(cfg.rows.length);
  });

  it.each(cases)("%s offers a switch to hide the numbers", (type, rows) => {
    const p = getKindergartenActivity(type)!;
    const Editor = (p.renderPanel ?? p.renderEditor) as unknown as React.ComponentType<Record<string, unknown>>;
    const cfg = rows(p.defaultConfig("English") as Record<string, unknown>);
    const html = renderToStaticMarkup(<Editor config={cfg} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />);
    expect(html).toContain("Number the rows");
  });
});
