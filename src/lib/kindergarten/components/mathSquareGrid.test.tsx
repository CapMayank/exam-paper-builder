import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MathSquareGrid } from "./MathSquareGrid";

describe("1–100 grid size", () => {
  it("caps each box at 12 mm, so a 10-column grid is at most 120 mm wide", () => {
    const cells = Array.from({ length: 100 }, (_, i) => ({ value: i + 1, isBlank: true }));
    const html = renderToStaticMarkup(<MathSquareGrid cells={cells} columns={10} />);
    expect(html).toContain("width:min(100%, 120mm)");
  });
});
