import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getKindergartenActivity } from "../registry";
import { newHeadingBlock, normalizeCustomConfig, type CustomActivityConfig, type CustomBlock } from "../customActivity";
import { newActivityBlock } from "../customEmbed";
import { CustomActivityBody } from "./custom";
import { EditOnPageContext } from "../edit-on-page";
import { addPiece, startWithShape } from "../customShapes";
import { ActivityPickerModal } from "../components/ActivityPickerModal";
import { numberNeighboursDefaultConfig } from "./numberNeighbours";
import { numberGridDefaultConfig } from "./numberGrid";
import type { NumberGridConfig } from "../types";

// records every tap target drawn on the page, so a test can tap one without a DOM (drawing stays the same)
const taps = vi.hoisted(() => [] as { label: string; onToggle: () => void }[]);
vi.mock("../edit-on-page", async (importOriginal) => {
  const m = await importOriginal<typeof import("../edit-on-page")>();
  return {
    ...m,
    TapToggle: (p: Parameters<typeof m.TapToggle>[0]) => {
      taps.push(p);
      return m.TapToggle(p);
    },
  };
});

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

  describe("an activity as a block", () => {
    const neighbours: CustomBlock = { kind: "ACTIVITY", type: "KDG_NUMBER_NEIGHBOURS", config: numberNeighboursDefaultConfig() };

    it("prints the embedded activity's body without its instruction, across the whole item", () => {
      const html = render(cfg([[neighbours]], 1));
      for (const n of [6, 15, 8, 19, 9]) expect(html).toContain(`>${n}<`);
      expect(html).not.toContain("Write the number that comes after");
      expect(html).toMatch(/class="[^"]*basis-full/);
    });

    it("tapping a blank inside an embedded activity changes that block's config", () => {
      const grid = numberGridDefaultConfig();
      const c = cfg([[{ kind: "ACTIVITY", type: "KDG_NUMBER_GRID", config: grid }, box]], 1);
      const update = vi.fn();
      taps.length = 0;
      renderToStaticMarkup(
        <EditOnPageContext.Provider value={{ config: c, update, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>
          <CustomActivityBody config={c} />
        </EditOnPageContext.Provider>,
      );
      expect(taps).toHaveLength(grid.cells.length);
      taps.find((t) => t.label === String(grid.cells[1].value))!.onToggle();
      const next = update.mock.calls[0][0] as CustomActivityConfig;
      const cells = (next.cells[0].blocks[0] as { config: NumberGridConfig }).config.cells;
      expect(cells[1].isBlank).toBe(!grid.cells[1].isBlank);
      expect(next.cells[0].blocks[1]).toEqual(box);
    });

    it("the picker lists the built-in activities, never the custom one", () => {
      const html = renderToStaticMarkup(<ActivityPickerModal isOpen onClose={() => {}} onPick={() => {}} subject="Maths" />);
      expect(html).toContain("Match pictures with their count");
      expect(html).not.toContain("Custom activity");
      expect(renderToStaticMarkup(<ActivityPickerModal isOpen={false} onClose={() => {}} onPick={() => {}} />)).toBe("");
    });

    it("picking one adds it to every item, like any other piece", () => {
      const c = startWithShape("PICTURE_BOX");
      const next = addPiece(c, newActivityBlock("KDG_COUNT_MATCH")!);
      expect(next.cells.map((cell) => cell.blocks.at(-1)?.kind)).toEqual(c.cells.map(() => "ACTIVITY"));
      expect(next.cells.every((cell) => cell.blocks.length === c.cells[0].blocks.length + 1)).toBe(true);
      // each item gets its own copy
      expect(next.cells[0].blocks.at(-1)).not.toBe(next.cells[1].blocks.at(-1));
    });
  });
});

describe("custom activity labels, box and heading", () => {
  it("prints (a) (b) before each item for LETTERS and 1. 2. for NUMBERS", () => {
    const letters = render({ ...cfg([[pic], [pic]]), itemLabels: "LETTERS" });
    expect(letters).toContain("(a)");
    expect(letters).toContain("(b)");
    const numbers = render({ ...cfg([[pic], [pic]]), itemLabels: "NUMBERS" });
    const labels = [...numbers.matchAll(/data-item-label[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(labels).toEqual(["1.", "2."]);
    expect(render(cfg([[pic], [pic]]))).not.toContain("(a)");
  });

  it("wraps each item in a bordered box when itemBox is on", () => {
    const html = render({ ...cfg([[pic]]), itemBox: true });
    expect(html).toContain("data-item-box");
    expect(render(cfg([[pic]]))).not.toContain("data-item-box");
  });

  it("a heading block is bold, large and full width", () => {
    const html = render(cfg([[{ kind: "TEXT", text: "Title", size: "S", heading: true }, pic]]));
    expect(html).toContain("data-heading");
    expect(html).toContain("basis-full");
    expect(html).toContain("font-black min-w-0");
    expect(html).toContain("text-2xl");
  });

  it("keeps the label left of a full-width ACTIVITY-first item", () => {
    const act = newActivityBlock("KDG_COUNT_MATCH")!;
    const html = render({ ...cfg([[act, box]], 1), itemLabels: "LETTERS" });
    // the label and the whole blocks row are the two children of the item
    expect(html).toMatch(/data-cell[^>]*class="flex min-w-0 items-start gap-2"><span data-item-label[^>]*>\(a\)<\/span><div class="flex min-w-0 flex-1 flex-wrap/);
  });

  it("numbers continuously across a perRow 2 grid", () => {
    const html = render({ ...cfg([[pic], [pic], [pic]], 2), itemLabels: "NUMBERS" });
    expect([...html.matchAll(/data-item-label[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(["1.", "2.", "3."]);
  });

  it("adds a heading block to every item via addPiece(newHeadingBlock())", () => {
    const next = addPiece(cfg([[pic], [pic]]), newHeadingBlock());
    for (const cell of next.cells) expect(cell.blocks[1]).toMatchObject({ kind: "TEXT", heading: true, size: "L" });
  });
});
