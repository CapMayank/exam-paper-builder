import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { numberGridDefaultConfig, numberGridPlugin } from "./numberGrid";

const Print = numberGridPlugin.renderPrint;

describe("number grid on the page", () => {
  it("number grid print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={numberGridDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });
});
