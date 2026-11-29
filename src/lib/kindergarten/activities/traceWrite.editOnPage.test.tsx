import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { TraceWriteConfig } from "../types";
import { traceWriteDefaultConfig, traceWritePlugin } from "./traceWrite";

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
});
