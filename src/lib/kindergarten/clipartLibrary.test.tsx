import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CLIPART_CATEGORIES, CLIPART_LIBRARY, getClipartById } from "./clipartLibrary";

describe("clipart library", () => {
  it("has at least 85 items with unique ids", () => {
    expect(CLIPART_LIBRARY.length).toBeGreaterThanOrEqual(85);
    const ids = CLIPART_LIBRARY.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every item at least one search keyword", () => {
    for (const item of CLIPART_LIBRARY) expect(item.tags.length, item.id).toBeGreaterThanOrEqual(1);
  });

  it("contains the required pictures", () => {
    const required = "oval crescent hexagon pentagon cone cylinder cube sphere icecream bus aeroplane parrot ant hand eye chair umbrella cloud".split(" ");
    for (const id of required) expect(getClipartById(id), id).toBeDefined();
  });

  it("lists every used category in the picker", () => {
    const listed = new Set(CLIPART_CATEGORIES.map((c) => c.id));
    for (const item of CLIPART_LIBRARY) expect(listed.has(item.category), item.category).toBe(true);
  });

  it("renders every item as an outline svg", () => {
    for (const item of CLIPART_LIBRARY) {
      const html = renderToStaticMarkup(<>{item.renderSvg(40)}</>);
      expect(html, item.id).toContain("<svg");
      expect(html, item.id).toContain("viewBox=");
      expect(html, item.id).toContain('stroke="currentColor"');
    }
  });
});
