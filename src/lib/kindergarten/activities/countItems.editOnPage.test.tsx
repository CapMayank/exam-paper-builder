import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { countItemsDefaultConfig, countItemsPlugin } from "./countItems";

const Print = countItemsPlugin.renderPrint;
const grouped = () => ({ ...countItemsDefaultConfig(), answerStyle: "SQUARE_BOX" as const, groups: [{ clipartId: "cat", count: 3 }] });

describe("count items on the page", () => {
  it("count items print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={countItemsDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
    expect(renderToStaticMarkup(<Print config={grouped()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });
});
