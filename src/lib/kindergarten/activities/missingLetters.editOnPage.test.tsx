import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { missingLettersDefaultConfig, missingLettersPlugin } from "./missingLetters";

const Print = missingLettersPlugin.renderPrint;
const hinted = () => ({ ...missingLettersDefaultConfig(), hints: ["a", "e"] });

describe("missing letters on the page", () => {
  it("missing letters print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={missingLettersDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
    expect(renderToStaticMarkup(<Print config={hinted()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });
});
