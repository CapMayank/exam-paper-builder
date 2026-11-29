import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getKindergartenActivity } from "../registry";
import { normalizeCustomConfig, type CustomActivityConfig, type CustomBlock } from "../customActivity";
import { CustomActivityBody } from "./custom";
import { EditOnPageContext } from "../edit-on-page";
import { startWithShape } from "../customShapes";

const cfg = (blocks: CustomBlock[][], perRow = 3): CustomActivityConfig => ({ instruction: "Do it.", perRow, cells: blocks.map((b) => ({ blocks: b })) });
const pic: CustomBlock = { kind: "PICTURE", clipartId: "apple", size: "M" };
const box: CustomBlock = { kind: "BOX", count: 1 };
const render = (c: unknown, showKey = false) => renderToStaticMarkup(<CustomActivityBody config={c as CustomActivityConfig} showKey={showKey} />);

describe("custom activity print", () => {
  it("renders one element per cell in a perRow grid", () => {
    const html = render(cfg([[pic, box], [pic, box], [pic, box], [pic, box], [pic, box]], 3));
    expect(html).toMatch(/grid-template-columns:\s*repeat\(3/);
    expect(html.match(/data-cell/g)).toHaveLength(5);
  });

  it("prints every block kind", () => {
    const html = render(
      cfg(
        [
          [pic],
          [{ kind: "TEXT", text: "Hello there", size: "M" }],
          [{ kind: "TRACE", text: "abc" }],
          [box],
          [{ kind: "LINES", ruling: "FOUR_LINE", count: 1 }],
          [{ kind: "TICK" }],
          [{ kind: "CHOICES", options: ["cat", "dog"], style: "CIRCLE" }],
          [{ kind: "IMAGE_ANSWER", imageUrl: "/api/uploads/x.png", answerSpace: "BOX", heightMm: 40 }],
        ],
        1,
      ),
    );
    expect(html).toContain("Hello there");
    expect(html).toContain("#aab5c5"); // trace letters print pale for the child to go over
    expect(html).toContain("border-dashed");
    expect(html).toContain("cat");
    expect(html).toContain("dog");
    expect(html).toContain('src="/api/uploads/x.png"');
  });

  it("answers show only with showKey", () => {
    const c = cfg([[{ kind: "BOX", count: 1, answer: "zq" }]]);
    expect(render(c)).not.toContain("zq");
    expect(render(c, true)).toContain("zq");
  });

  it("skips unknown blocks", () => {
    expect(() => render({ instruction: "x", perRow: 2, cells: [{ blocks: [{ kind: "NOPE" }, pic] }] })).not.toThrow();
  });

  it("cells can't overflow", () => {
    const html = render(cfg([[pic, box]]));
    expect(html).toMatch(/data-cell[^>]*class="[^"]*min-w-0[^"]*flex-wrap|data-cell[^>]*class="[^"]*flex-wrap[^"]*min-w-0/);
  });

  it("wraps a long row of boxes inside a narrow cell", () => {
    const html = render(cfg([[{ kind: "BOX", count: 6 }]], 4));
    expect(html).toMatch(/<span class="inline-flex flex-wrap gap-1\.5">/);
  });

  it("custom print markup is unchanged", () => {
    const every: CustomBlock[] = [
      pic,
      { kind: "TEXT", text: "Hello", size: "M" },
      { kind: "TRACE", text: "abc" },
      { kind: "BOX", count: 2, answer: "b" },
      { kind: "LINES", ruling: "FOUR_LINE", count: 1 },
      { kind: "TICK" },
      { kind: "CHOICES", options: ["cat", "dog"], style: "CIRCLE", correctIndex: 0 },
      { kind: "IMAGE_ANSWER", imageUrl: "/api/uploads/x.png", answerSpace: "LINES", heightMm: 40 },
    ];
    expect(render(cfg([every, [pic, box]], 2))).toMatchSnapshot();
  });

  it("is registered", () => {
    expect(getKindergartenActivity("KDG_CUSTOM")?.label).toBe("Custom activity");
  });

  it("selected custom activity is editable on the page", () => {
    const c = startWithShape("PICTURE_BOX");
    const html = renderToStaticMarkup(
      <EditOnPageContext.Provider value={{ config: c, update: () => {}, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
        <CustomActivityBody config={c} />
      </EditOnPageContext.Provider>,
    );
    expect(html.match(/aria-label="Change picture"/g)).toHaveLength(3);
    expect(html).toContain("+ Add one more");
    expect(html).toContain("+ piece");
    expect(html.match(/aria-label="Remove"/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it("prints picture copies", () => {
    const html = render(cfg([[{ kind: "PICTURE", clipartId: "apple", size: "M", count: 3 }]]));
    expect(html.match(/<svg/g)).toHaveLength(3);
  });

  it("prints a big box across the cell", () => {
    const html = render(cfg([[{ kind: "BOX", count: 3, big: true }]], 4));
    expect(html.match(/border-dashed/g)).toHaveLength(1);
    expect(html).toMatch(/class="[^"]*min-h-24[^"]*w-full|class="[^"]*w-full[^"]*min-h-24/);
  });

  it("picture copies get Fewer/More on the page", () => {
    const c = cfg([[{ kind: "PICTURE", clipartId: "apple", size: "M", count: 3 }]]);
    const html = renderToStaticMarkup(
      <EditOnPageContext.Provider value={{ config: c, update: () => {}, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
        <CustomActivityBody config={c} />
      </EditOnPageContext.Provider>,
    );
    expect(html).toContain('aria-label="Fewer"');
    expect(html).toContain('aria-label="More"');
    expect(render(c)).not.toContain('aria-label="Fewer"');
  });

  it("one copy keeps its Fewer/More so the teacher can go back up", () => {
    const c = normalizeCustomConfig(cfg([[{ kind: "PICTURE", clipartId: "apple", size: "M", count: 1 }]]));
    expect(c.cells[0].blocks[0]).toMatchObject({ count: 1 });
    const html = renderToStaticMarkup(
      <EditOnPageContext.Provider value={{ config: c, update: () => {}, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
        <CustomActivityBody config={c} />
      </EditOnPageContext.Provider>,
    );
    expect(html).toContain('aria-label="More"');
    expect(html).toMatch(/aria-label="Fewer"[^>]*disabled|disabled[^>]*aria-label="Fewer"/);
    expect(render(cfg([[pic]]))).not.toContain("Fewer");
  });
});
