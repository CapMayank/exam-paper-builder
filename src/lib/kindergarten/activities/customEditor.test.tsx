import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
// the app reaches the custom activity through the registry; load it first, as the app does
import "../registry";
import { BLOCK_KINDS, BLOCK_LABEL, newBlock, type CustomActivityConfig } from "../customActivity";
import { CustomActivityEditor, saveFigure } from "./customEditor";

const render = (config: CustomActivityConfig) =>
  renderToStaticMarkup(<CustomActivityEditor config={config} onChange={() => {}} instructionText={config.instruction} onInstructionChange={() => {}} />);

describe("custom activity editor", () => {
  it("shows a block row for every block kind", () => {
    const html = render({ instruction: "x", perRow: 1, cells: BLOCK_KINDS.map((k) => ({ blocks: [newBlock(k)] })) });
    for (const k of BLOCK_KINDS) expect(html, k).toContain(`data-block="${k}"`);
    for (const label of ["Picture", "Text", "Trace", "Answer box", "Writing lines", "Tick box", "Choices", "Own picture"]) expect(html).toContain(label);
    expect(Object.values(BLOCK_LABEL)).toHaveLength(9);
  });

  it('offers "Add another like this"', () => {
    expect(render({ instruction: "x", perRow: 3, cells: [{ blocks: [newBlock("PICTURE")] }] })).toContain("Add another like this");
  });

  it("shows the size error", () => {
    const html = render({ instruction: "x", perRow: 1, cells: [{ blocks: [{ kind: "TEXT", text: "a".repeat(61000), size: "M" }] }] });
    expect(html).toContain("too large");
  });
  it("offers Figure Studio on the own-picture block", () => {
    const empty = render({ instruction: "x", perRow: 1, cells: [{ blocks: [newBlock("IMAGE_ANSWER")] }] });
    expect(empty).toContain("Draw in Figure Studio");
    expect(empty).not.toContain("Edit figure");
    const filled = render({ instruction: "x", perRow: 1, cells: [{ blocks: [{ kind: "IMAGE_ANSWER", imageUrl: "/api/uploads/f.png", answerSpace: "NONE", heightMm: 50 }] }] });
    expect(filled).toContain("Edit figure");
  });

  it("saveFigure returns the uploaded URL, and rethrows a failed upload", async () => {
    await expect(saveFigure(new Blob(), async () => "f.png")).resolves.toBe("/api/uploads/f.png");
    await expect(saveFigure(new Blob(), async () => { throw new Error("boom"); })).rejects.toThrow("boom");
  });
});
