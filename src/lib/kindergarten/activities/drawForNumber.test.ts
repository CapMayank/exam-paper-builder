import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DrawForNumberBody, autoInstructionFor, drawBoxSize, drawForNumberDefaultConfig, drawForNumberPlugin, instructionForPrompts, instructionForThing, isNumberPrompt, promptsOf } from "./drawForNumber";

describe("draw for the number", () => {
  it("gives drawn objects more room than lines", () => {
    const lines = drawBoxSize({ ...drawForNumberDefaultConfig(), numbers: [10], thing: "lines" });
    const stars = drawBoxSize({ ...drawForNumberDefaultConfig(), numbers: [10], thing: "stars" });
    expect(stars.width / 10).toBeGreaterThanOrEqual(36);
    expect(stars.width).toBeGreaterThan(lines.width);
    expect(stars.height).toBeGreaterThan(lines.height);
  });

  it("sizes every box for the biggest number, so the box never hints at the answer", () => {
    expect(drawBoxSize({ ...drawForNumberDefaultConfig(), numbers: [2, 8] }).width).toBe(drawBoxSize({ ...drawForNumberDefaultConfig(), numbers: [8] }).width);
  });

  it("goes full width when the number boxes are too wide for half a page or there are > 5 numbers", () => {
    expect(drawForNumberPlugin.halfWidth!({ ...drawForNumberDefaultConfig(), numbers: [3, 4] })).toBe(true);
    expect(drawForNumberPlugin.halfWidth!({ ...drawForNumberDefaultConfig(), numbers: [1, 2, 3, 4, 5] })).toBe(true);
    expect(drawForNumberPlugin.halfWidth!({ ...drawForNumberDefaultConfig(), numbers: [1, 2, 3, 4, 5, 6] })).toBe(false);
    expect(drawForNumberPlugin.halfWidth!({ ...drawForNumberDefaultConfig(), numbers: [10], thing: "stars" })).toBe(false);
    // shape names now fill their column, so short ones fit in half the page (see "draw the shapes width")
    expect(drawForNumberPlugin.halfWidth!({ ...drawForNumberDefaultConfig(), prompts: [{ text: "circle" }] })).toBe(true);
  });

  it("follows the thing only while the instruction is still the automatic one", () => {
    expect(instructionForThing("Draw lines according to the given number:", "lines", "stars")).toBe("Draw stars according to the given number:");
    expect(instructionForThing("Draw st according to the given number:", "st", "sta")).toBe("Draw sta according to the given number:");
    expect(instructionForThing("Show the number with lines", "lines", "stars")).toBe("Show the number with lines");
  });
});

describe("draw what is named", () => {
  const body = (config: object) => renderToStaticMarkup(createElement(DrawForNumberBody, { config: config as never }));

  it("maps saved numbers to prompts", () => {
    expect(promptsOf({ ...drawForNumberDefaultConfig(), numbers: [2, 5] })).toEqual([{ text: "2" }, { text: "5" }]);
    expect(isNumberPrompt("12")).toBe(true);
    expect(isNumberPrompt("circle")).toBe(false);
  });

  it("renders a word prompt with its box", () => {
    const html = body({ ...drawForNumberDefaultConfig(), prompts: [{ text: "circle" }] });
    expect(html).toContain(">circle<");
    expect(html).toContain("border-2");
  });

  it("renders the picture hint", () => {
    expect(body({ ...drawForNumberDefaultConfig(), prompts: [{ text: "circle", clipartId: "/api/uploads/x.png" }] })).toContain("/api/uploads/x.png");
  });

  it("renders a legacy config as numbers, unchanged", () => {
    const legacy = { numbers: [2, 5], thing: "lines", instruction: "x" };
    expect(body(legacy)).toBe(body({ ...legacy, prompts: [{ text: "2" }, { text: "5" }] }));
    expect(body(legacy)).not.toContain("<img");
  });

  it("switches the instruction when a word prompt is added", () => {
    const before = drawForNumberDefaultConfig();
    const after = { ...before, prompts: [...promptsOf(before), { text: "circle" }] };
    expect(autoInstructionFor(after)).toBe("Draw the given shapes:");
    expect(instructionForPrompts(before.instruction, before, after)).toBe("Draw the given shapes:");
    expect(instructionForPrompts("My words", before, after)).toBe("My words");
    expect(instructionForPrompts("Draw the given shapes:", after, before)).toBe(before.instruction);
  });

  it("uses a fixed box for word prompts", () => {
    expect(drawBoxSize({ ...drawForNumberDefaultConfig(), prompts: [{ text: "3" }, { text: "star" }] })).toEqual({ width: 220, height: 80 });
  });

  it("validates prompts", () => {
    expect(drawForNumberPlugin.validateConfig({ ...drawForNumberDefaultConfig(), prompts: [{ text: " " }] }).valid).toBe(false);
    expect(drawForNumberPlugin.validateConfig({ ...drawForNumberDefaultConfig(), prompts: [{ text: "star" }] }).valid).toBe(true);
  });
});

describe("draw the shapes layout", () => {
  const shapes = { ...drawForNumberDefaultConfig(), prompts: [{ text: "Circle" }, { text: "Rectangle" }, { text: "Cone" }] };
  const html = renderToStaticMarkup(createElement(DrawForNumberBody, { config: shapes }));

  it("lines every drawing box up in one column, whatever the label length", () => {
    expect(html).toMatch(/data-draw-grid[^>]*style="[^"]*grid-template-columns:max-content 1fr/);
    expect(html.match(/data-draw-box/g)).toHaveLength(3);
  });

  it("gives shape boxes the full column width and a shorter height", () => {
    const styles = [...html.matchAll(/data-draw-box[^>]*style="([^"]*)"/g)].map((m) => m[1]);
    expect(styles).toHaveLength(3);
    for (const st of styles) {
      expect(st).toContain("width:100%");
      expect(st).toContain("height:64px");
    }
  });

  it("keeps number boxes sized for the biggest number", () => {
    const nums = renderToStaticMarkup(createElement(DrawForNumberBody, { config: drawForNumberDefaultConfig() }));
    const w = drawBoxSize(drawForNumberDefaultConfig()).width;
    expect(nums).toContain(`width:${w}px`);
  });
});

describe("draw the shapes width", () => {
  const withPrompts = (texts: string[]) => ({ ...drawForNumberDefaultConfig(), prompts: texts.map((text) => ({ text })) });

  it("fits short shape names in half the page", () => {
    expect(drawForNumberPlugin.halfWidth!(withPrompts(["Circle", "Cone", "Rectangle", "Square", "Triangle"]))).toBe(true);
  });

  it("keeps long prompts or many rows full width", () => {
    expect(drawForNumberPlugin.halfWidth!(withPrompts(["A big red triangle with dots"]))).toBe(false);
    expect(drawForNumberPlugin.halfWidth!(withPrompts(["a", "b", "c", "d", "e", "f", "g"]))).toBe(false);
  });
});
