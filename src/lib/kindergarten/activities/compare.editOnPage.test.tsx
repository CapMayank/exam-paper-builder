import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { CompareConfig } from "../types";
import { compareDefaultConfig, comparePlugin } from "./compare";

const Print = comparePlugin.renderPrint;
const ts = (): CompareConfig => ({ ...compareDefaultConfig(), mode: "TALLEST_SHORTEST", rows: [{ clipartId: "tree", left: 2, right: 5, sizes: [2, 5, 3] }] });

describe("compare on the page", () => {
  it("compare print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={compareDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
    expect(renderToStaticMarkup(<Print config={ts()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });
});
