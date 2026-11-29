import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PictureChoice } from "../editor-kit";
import { ActivityFrame } from "../activities/_shared";
import { AddItemTile, canRemove, commitText, itemKey, keyAction, popoverWrapperClass, EditablePicture, EditableText, EditOnPageContext, RemovableItem, TapToggle, type EditOnPage } from "./index";

const ctx: EditOnPage = { config: {}, update: () => {}, instruction: "Do it.", setInstruction: () => {}, defaultInstruction: "Do it." };
const editing = (node: React.ReactNode) => renderToStaticMarkup(<EditOnPageContext.Provider value={ctx}>{node}</EditOnPageContext.Provider>);
const plain = <span className="x">a</span>;
const plainHtml = renderToStaticMarkup(plain);

describe("edit on page", () => {
  it("commitText keeps the old value for blank input", () => {
    expect(commitText("cat", "  ")).toBe("cat");
    expect(commitText("cat", " dog ")).toBe("dog");
  });

  it("canRemove", () => {
    expect(canRemove(1)).toBe(false);
    expect(canRemove(2)).toBe(true);
  });

  it("primitives render the plain child without the context", () => {
    expect(renderToStaticMarkup(<EditableText value="a" onCommit={() => {}} label="Word">{plain}</EditableText>)).toBe(plainHtml);
    expect(renderToStaticMarkup(<EditablePicture onPick={() => {}}>{plain}</EditablePicture>)).toBe(plainHtml);
    expect(renderToStaticMarkup(<TapToggle on onToggle={() => {}} label="5">{plain}</TapToggle>)).toBe(plainHtml);
    expect(renderToStaticMarkup(<RemovableItem onRemove={() => {}}>{plain}</RemovableItem>)).toBe(plainHtml);
    expect(renderToStaticMarkup(<AddItemTile onAdd={() => {}} />)).toBe("");
  });

  it("primitives become controls with the context", () => {
    const text = editing(<EditableText value="a" onCommit={() => {}} label="Word">{plain}</EditableText>);
    expect(text).toContain('aria-label="Word"');
    expect(text).toContain('tabindex="0"');
    expect(editing(<TapToggle on onToggle={() => {}} label="5">{plain}</TapToggle>)).toContain('aria-pressed="true"');
    expect(editing(<AddItemTile onAdd={() => {}} />)).toContain("+ Add one more");
    expect(editing(<RemovableItem onRemove={() => {}}>{plain}</RemovableItem>)).toContain('aria-label="Remove"');
    expect(editing(<RemovableItem>{plain}</RemovableItem>)).not.toContain('aria-label="Remove"');
    expect(editing(<EditablePicture onPick={() => {}}>{plain}</EditablePicture>)).toContain('aria-label="Change picture"');
  });

  it("ActivityFrame instruction is plain without context, editable with it", () => {
    const frame = <ActivityFrame instruction="Do it.">x</ActivityFrame>;
    expect(renderToStaticMarkup(frame)).not.toContain('aria-label="Instruction"');
    expect(editing(frame)).toContain('aria-label="Instruction"');
  });

  it("PictureChoice marks the chosen tile", () => {
    const html = renderToStaticMarkup(
      <PictureChoice
        label="Size"
        value="M"
        options={[
          { value: "S", label: "Small", preview: <i /> },
          { value: "M", label: "Medium", preview: <i /> },
        ]}
        onChange={() => {}}
      />,
    );
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain("Small");
    expect(html).toContain("Medium");
  });

  it("Enter while an input method is composing does not commit", () => {
    expect(keyAction("Enter", true)).toBe("none");
    expect(keyAction("Enter", false)).toBe("commit");
    expect(keyAction("Escape", false)).toBe("cancel");
    expect(keyAction("a", false)).toBe("none");
  });

  it("the open popover keeps the element's own layout classes", () => {
    expect(popoverWrapperClass("min-w-0 flex-1")).toBe("relative min-w-0 flex-1");
    expect(popoverWrapperClass(undefined)).toBe("relative block");
  });

  it("itemKey follows an item's content, not only its place", () => {
    expect(itemKey(1, { word: "cat" })).not.toBe(itemKey(1, { word: "dog" }));
    expect(itemKey(0, { word: "cat" })).not.toBe(itemKey(1, { word: "cat" }));
  });
});
