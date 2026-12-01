import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// capture each figure button's save callback, so a test can "finish" a drawing
let saves: ((url: string) => void)[] = [];
vi.mock("../components/FigureButton", () => ({
  FigureButton: ({ url, onSaved }: { url?: string; onSaved: (url: string) => void }) => {
    saves.push(onSaved);
    return <button type="button">{url ? "Edit figure" : "Draw in Figure Studio"}</button>;
  },
}));

import "../registry";
import { EditOnPageContext } from "../edit-on-page/context";
import type { CustomActivityConfig } from "../customActivity";
import { customActivityPlugin } from "./custom";

const config: CustomActivityConfig = {
  instruction: "Look and answer:",
  perRow: 1,
  cells: [{ blocks: [{ kind: "IMAGE_ANSWER", imageUrl: "/api/uploads/old.png", answerSpace: "NONE", heightMm: 50 }] }],
};
const Print = customActivityPlugin.renderPrint;

describe("Figure Studio on the page, in a custom activity", () => {
  it("offers Edit figure on an own-picture piece while editing", () => {
    saves = [];
    const html = renderToStaticMarkup(
      <EditOnPageContext.Provider value={{ config, update: () => {}, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
        <Print config={config} instructionText="" />
      </EditOnPageContext.Provider>,
    );
    expect(html).toContain("Edit figure");
  });

  it("puts the button above the answer space while there is no picture yet, not over it", () => {
    const empty: CustomActivityConfig = { ...config, cells: [{ blocks: [{ kind: "IMAGE_ANSWER", imageUrl: "", answerSpace: "LINES", heightMm: 50 }] }] };
    const html = renderToStaticMarkup(
      <EditOnPageContext.Provider value={{ config: empty, update: () => {}, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
        <Print config={empty} instructionText="" />
      </EditOnPageContext.Provider>,
    );
    expect(html).toMatch(/<span class="no-print mb-1 block"><button[^>]*>Draw in Figure Studio/);
  });

  it("does not print the button", () => {
    expect(renderToStaticMarkup(<Print config={config} instructionText="" />)).not.toContain("figure");
  });

  it("lets the teacher switch the lines under the picture to a box or nothing while editing", () => {
    const lined: CustomActivityConfig = { ...config, cells: [{ blocks: [{ kind: "IMAGE_ANSWER", imageUrl: "", answerSpace: "LINES", heightMm: 50 }] }] };
    const html = renderToStaticMarkup(
      <EditOnPageContext.Provider value={{ config: lined, update: () => {}, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
        <Print config={lined} instructionText="" />
      </EditOnPageContext.Provider>,
    );
    expect(html).toContain("data-answer-space");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Lines</);
    expect(html).toMatch(/aria-pressed="false"[^>]*>None</);
    expect(renderToStaticMarkup(<Print config={lined} instructionText="" />)).not.toContain("data-answer-space");
  });

  it("puts a finished drawing in the piece", () => {
    saves = [];
    const update = vi.fn();
    renderToStaticMarkup(
      <EditOnPageContext.Provider value={{ config, update, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
        <Print config={config} instructionText="" />
      </EditOnPageContext.Provider>,
    );
    saves[0]("/api/uploads/new.png");
    const next = update.mock.calls[0][0] as CustomActivityConfig;
    expect(next.cells[0].blocks[0]).toMatchObject({ kind: "IMAGE_ANSWER", imageUrl: "/api/uploads/new.png", answerSpace: "NONE" });
  });
});
