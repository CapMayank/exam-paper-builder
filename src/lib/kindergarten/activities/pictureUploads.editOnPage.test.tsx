import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// every picture's picker, in page order, so a test can "pick" in one
type Sel = (item: unknown) => void;
let pickers: Sel[] = [];
vi.mock("../components/ClipartPickerModal", () => ({
  ClipartPickerModal: ({ onSelect }: { onSelect: Sel }) => {
    pickers.push(onSelect);
    return null;
  },
}));

import { EditOnPageContext } from "../edit-on-page/context";
import { compareDefaultConfig, comparePlugin } from "./compare";
import { countItemsDefaultConfig, countItemsPlugin } from "./countItems";
import { missingLettersDefaultConfig, missingLettersPlugin } from "./missingLetters";

const UPLOAD = { customUrl: "/api/uploads/a.png", name: "a" };

/** Renders the print as edited on the page, picks an upload in picture `at` (negative: from the end), and returns the config it saved. */
function pickUpload(plugin: { renderPrint: unknown }, config: unknown, at = 0): unknown {
  pickers = [];
  const update = vi.fn();
  const Print = plugin.renderPrint as React.ComponentType<Record<string, unknown>>;
  renderToStaticMarkup(
    <EditOnPageContext.Provider value={{ config, update, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
      <Print config={config} instructionText="" />
    </EditOnPageContext.Provider>,
  );
  pickers.at(at)!(UPLOAD);
  expect(update).toHaveBeenCalledTimes(1);
  return update.mock.calls[0][0];
}

describe("an uploaded picture picked on the page is kept", () => {
  it("missing letters", () => {
    const next = pickUpload(missingLettersPlugin, missingLettersDefaultConfig()) as ReturnType<typeof missingLettersDefaultConfig>;
    expect(next.items[0].clipartId).toBe(UPLOAD.customUrl);
  });

  it("compare", () => {
    const next = pickUpload(comparePlugin, compareDefaultConfig()) as ReturnType<typeof compareDefaultConfig>;
    expect(next.rows[0].clipartId).toBe(UPLOAD.customUrl);
  });

  it("count items: an extra row", () => {
    const c = { ...countItemsDefaultConfig(), groups: [{ clipartId: "ball", count: 1 }] };
    // the main row's pictures come first; the last picture belongs to the extra row
    const next = pickUpload(countItemsPlugin, c, -1) as typeof c;
    expect(next.groups[0].clipartId).toBe(UPLOAD.customUrl);
  });
});

