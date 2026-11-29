import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderEditing } from "../edit-on-page/renderEditing.test-util";
import { addMissingItem, missingLettersDefaultConfig, missingLettersPlugin, removeMissingItem, setMissingWord, toggleMissingBlank } from "./missingLetters";

const Print = missingLettersPlugin.renderPrint;
const hinted = () => ({ ...missingLettersDefaultConfig(), hints: ["a", "e"] });

describe("missing letters on the page", () => {
  it("missing letters print markup is unchanged", () => {
    expect(renderToStaticMarkup(<Print config={missingLettersDefaultConfig()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
    expect(renderToStaticMarkup(<Print config={hinted()} instructionText="" numberLabel="1." marks={2} />)).toMatchSnapshot();
  });

  it("letters, words and pictures are edited on the page", () => {
    const c = missingLettersDefaultConfig();
    const html = renderEditing(<Print config={c} instructionText="" numberLabel="1." marks={2} />, c);
    expect(html.match(/aria-pressed=/g)).toHaveLength(12); // 4 three-letter words
    expect(html.match(/aria-label="Word"/g)).toHaveLength(4);
    expect(html.match(/aria-label="Change picture"/g)).toHaveLength(4);
    expect(html).toContain("+ Add one more");
    expect(html.match(/aria-label="Remove"/g)).toHaveLength(4);
  });

  it("helpers", () => {
    const c = missingLettersDefaultConfig();
    expect(toggleMissingBlank(c, 0, 1).items[0].blanks).toEqual([]);
    expect(toggleMissingBlank(c, 0, 2).items[0].blanks).toEqual([1, 2]);
    expect(setMissingWord(c, 1, "go").items[1]).toMatchObject({ word: "go", blanks: [] });
    expect(setMissingWord(c, 0, "cart").items[0].blanks).toEqual([1]);
    expect(addMissingItem(c).items).toHaveLength(5);
    expect(removeMissingItem({ ...c, items: c.items.slice(0, 1) }, 0).items).toHaveLength(1);
  });

  it("panel shows only the up-front choices", () => {
    const Panel = missingLettersPlugin.renderPanel!;
    const html = renderToStaticMarkup(<Panel config={missingLettersDefaultConfig()} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />);
    for (const t of ["Letter help box", "Show", "Hide", "More choices"]) expect(html).toContain(t);
  });

  it("addMissingItem stops at 8", () => {
    const c = missingLettersDefaultConfig();
    const full = { ...c, items: Array.from({ length: 8 }, () => c.items[0]) };
    expect(addMissingItem(full).items).toHaveLength(8);
  });

  it("a word without a picture can be given one on the page", () => {
    const c = { ...missingLettersDefaultConfig(), items: [{ word: "cat", blanks: [1] }] };
    expect(renderToStaticMarkup(<Print config={c} instructionText="" numberLabel="1." marks={2} />)).not.toContain("Add picture");
    expect(renderEditing(<Print config={c} instructionText="" numberLabel="1." marks={2} />, c)).toContain("Add picture");
  });
});
