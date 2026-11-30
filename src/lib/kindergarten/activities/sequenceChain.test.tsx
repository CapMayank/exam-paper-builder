import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  MAX_BALLOONS_PER_BUNCH,
  MAX_CHAIN_ITEMS,
  SequenceChainBody,
  applyChainRange,
  chainFromRange,
  figureGroups,
  sequenceChainDefaultConfig,
  sequenceChainPlugin,
  tensRows,
} from "./sequenceChain";
import type { SequenceChainConfig } from "../types";

const six = (theme: SequenceChainConfig["theme"]): SequenceChainConfig => ({
  theme,
  instruction: "",
  items: ["1", "2", "3", "4", "5", "6"].map((value, i) => ({ value, isBlank: i === 1 || i === 4 })),
});
const count = (html: string, attr: string) => (html.match(new RegExp(String.raw`${attr}(?==|\s|>)`, "g")) ?? []).length;

describe("new figure themes", () => {
  for (const theme of ["ICE_CREAM", "WORM", "FLOWER", "BALLOONS", "STAIRS"] as const) {
    it(`${theme}: 6 items, 4 show a value, 2 are blank`, () => {
      const html = renderToStaticMarkup(<SequenceChainBody config={six(theme)} />);
      expect(count(html, "data-chain-item")).toBe(6);
      expect(count(html, "data-blank")).toBe(2);
      for (const v of ["1", "3", "4", "6"]) expect(html).toContain(`>${v}<`);
      expect(html).not.toContain(">2<");
      expect(html).not.toContain(">5<");
    });
  }

  it("ICE_CREAM starts a second cone after 8 scoops", () => {
    const items = Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), isBlank: false }));
    const html = renderToStaticMarkup(<SequenceChainBody config={{ ...six("ICE_CREAM"), items }} />);
    expect(count(html, "data-cone")).toBe(2);
    expect(count(html, "data-chain-item")).toBe(10);
  });

  it("keeps the CATERPILLAR item markup", () => {
    const html = renderToStaticMarkup(<SequenceChainBody config={sequenceChainDefaultConfig()} />);
    expect(html).not.toContain("data-chain-item");
    expect(html).toContain(
      'class="relative aspect-square min-w-0 flex-1 border-3 border-slate-900 flex items-center justify-center font-black rounded-full text-2xl bg-white text-slate-950"',
    );
    expect(html).toContain('class="flex max-w-[4.75rem] items-center"');
  });
});

const rowLengths = (a: number, b: number) =>
  tensRows(chainFromRange(a, b)).map((r) => r.length);

describe("balloons", () => {
  it("keeps each bunch to 4 balloons so it fits a half-width column", () => {
    expect(MAX_BALLOONS_PER_BUNCH).toBe(4);
    const items = Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), isBlank: false }));
    const html = renderToStaticMarkup(<SequenceChainBody config={{ ...six("BALLOONS"), items }} />);
    expect(count(html, "data-bunch")).toBe(3);
    expect(html).toContain("max-w-full");
    expect(html).not.toContain("shrink-0\" style=\"width:34rem");
  });
});

describe("ranges and rows of ten", () => {
  it("makes a countdown with only the first number written", () => {
    const items = chainFromRange(50, 31);
    expect(items).toHaveLength(20);
    expect(items[0]).toEqual({ value: "50", isBlank: false });
    expect(items.slice(1).every((i) => i.isBlank)).toBe(true);
    expect(items[19].value).toBe("31");
  });
  it("counts up as well", () => {
    expect(chainFromRange(3, 6).map((i) => i.value)).toEqual(["3", "4", "5", "6"]);
  });
  it("caps a long range at 60 items", () => {
    expect(MAX_CHAIN_ITEMS).toBe(60);
    expect(chainFromRange(100, 1)).toHaveLength(60);
  });
  it("ends each row at a number ending in 1 when counting down", () => {
    expect(rowLengths(50, 31)).toEqual([10, 10]);
    expect(rowLengths(47, 25)).toEqual([7, 10, 6]);
    expect(rowLengths(47, 22)).toEqual([7, 10, 9]);
  });
  it("ends each row at a number ending in 0 when counting up", () => {
    expect(rowLengths(1, 20)).toEqual([10, 10]);
    expect(rowLengths(5, 23)).toEqual([6, 10, 3]);
  });
  it("falls back to the even split for non-numbers", () => {
    const items = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"].map((value) => ({ value, isBlank: false }));
    expect(tensRows(items).map((r) => r.length)).toEqual([6, 6]);
  });
  it("breaks rows by tens in the print, for worm, caterpillar and train", () => {
    for (const theme of ["WORM", "CATERPILLAR", "TRAIN"] as const) {
      const items = chainFromRange(47, 25).map((i) => ({ ...i, isBlank: false }));
      const config: SequenceChainConfig = { theme, instruction: "", rowBreak: "TENS", items };
      const html = renderToStaticMarkup(<SequenceChainBody config={config} />);
      const rows = html.split('<div class="flex items-center">').slice(1);
      expect(rows).toHaveLength(3);
      expect(rows[0].match(/aspect-square/g)).toHaveLength(7);
      expect(rows[1].match(/aspect-square/g)).toHaveLength(10);
      expect(rows[1]).toContain(">40<");
      expect(rows[1]).not.toContain(">41<");
      expect(rows[2]).toContain(">30<");
    }
  });
  it("keeps the even split without rowBreak", () => {
    const config: SequenceChainConfig = { theme: "WORM", instruction: "", items: chainFromRange(47, 25) };
    expect(renderToStaticMarkup(<SequenceChainBody config={config} />).match(/<div class="flex items-center">/g)).toHaveLength(3);
    const c2 = { ...config, items: chainFromRange(50, 31) };
    expect(renderToStaticMarkup(<SequenceChainBody config={c2} />).match(/<div class="flex items-center">/g)).toHaveLength(2);
  });
  it("gives the worm's tail its own room so every circle keeps the same width", () => {
    const config: SequenceChainConfig = { theme: "WORM", instruction: "", rowBreak: "TENS", items: chainFromRange(50, 31) };
    const html = renderToStaticMarkup(<SequenceChainBody config={config} />);
    const widths = html.match(/style="width:calc\([^"]*\)"/g) ?? [];
    expect(widths).toHaveLength(20);
    expect(new Set(widths).size).toBe(1);
    expect(html.match(/data-worm-tail/g)).toHaveLength(1);
    const lastItem = html.slice(html.lastIndexOf('style="width:calc('));
    expect(lastItem.indexOf("data-worm-tail")).toBeGreaterThan(lastItem.indexOf("</div></div>"));
  });
  it("shows the range form and the cap hint in the editor", () => {
    const Editor = sequenceChainPlugin.renderEditor;
    const render = (cfg: SequenceChainConfig) =>
      renderToStaticMarkup(
        <Editor config={cfg} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />,
      );
    const html = render(sequenceChainDefaultConfig());
    expect(html).toContain("Make from a range");
    expect(html).toContain("at most 60");
  });
});

describe("half width", () => {
  const chain = (theme: SequenceChainConfig["theme"], n: number, extra: Partial<SequenceChainConfig> = {}): SequenceChainConfig => ({
    theme,
    instruction: "",
    items: chainFromRange(1, n),
    ...extra,
  });
  const half = (theme: SequenceChainConfig["theme"], n: number, extra: Partial<SequenceChainConfig> = {}) =>
    sequenceChainPlugin.halfWidth?.(chain(theme, n, extra));

  it("returns false for empty items across figure and row themes", () => {
    for (const theme of ["WORM", "CATERPILLAR", "ICE_CREAM", "FLOWER", "BALLOONS", "STAIRS"] as const) {
      expect(sequenceChainPlugin.halfWidth?.({ theme, instruction: "", items: [] })).toBe(false);
    }
  });

  it("allows half width only when figures fit side-by-side in half the print width", () => {
    // ICE_CREAM (cap 8; 1 or 2 cones fit side-by-side, 3 cones do not)
    expect(half("ICE_CREAM", 8)).toBe(true);
    expect(half("ICE_CREAM", 9)).toBe(true);
    expect(half("ICE_CREAM", 16)).toBe(true);
    expect(half("ICE_CREAM", 10, { figures: 2 })).toBe(true);
    expect(half("ICE_CREAM", 17)).toBe(false);
    expect(half("ICE_CREAM", 6, { figures: 3 })).toBe(false);

    // FLOWER (cap 8; 1 flower fits, 2 flowers never fit side-by-side in a half-width column)
    expect(half("FLOWER", 8)).toBe(true);
    expect(half("FLOWER", 9)).toBe(false);
    expect(half("FLOWER", 16)).toBe(false);
    expect(half("FLOWER", 6, { figures: 2 })).toBe(false);
    expect(half("FLOWER", 2, { figures: 2 })).toBe(false);
    expect(half("FLOWER", 17)).toBe(false);
    expect(half("FLOWER", 6, { figures: 3 })).toBe(false);

    // BALLOONS (cap MAX_BALLOONS_PER_BUNCH = 4; 1 bunch fits up to 4, 2 bunches fit only with <= 3 total balloons)
    expect(half("BALLOONS", MAX_BALLOONS_PER_BUNCH)).toBe(true);
    expect(half("BALLOONS", 2, { figures: 2 })).toBe(true);
    expect(half("BALLOONS", 3, { figures: 2 })).toBe(true);
    expect(half("BALLOONS", 4, { figures: 2 })).toBe(false);
    expect(half("BALLOONS", MAX_BALLOONS_PER_BUNCH + 1)).toBe(false);
    expect(half("BALLOONS", MAX_BALLOONS_PER_BUNCH * 2)).toBe(false);
    expect(half("BALLOONS", 6, { figures: 2 })).toBe(false);
    expect(half("BALLOONS", MAX_BALLOONS_PER_BUNCH * 2 + 1)).toBe(false);
    expect(half("BALLOONS", 6, { figures: 3 })).toBe(false);

    // STAIRS (cap 5 for 1 staircase; 2 staircases fit only with <= 4 total steps)
    expect(half("STAIRS", 5)).toBe(true);
    expect(half("STAIRS", 6)).toBe(false);
    expect(half("STAIRS", 3, { figures: 2 })).toBe(true);
    expect(half("STAIRS", 4, { figures: 2 })).toBe(true);
    expect(half("STAIRS", 5, { figures: 2 })).toBe(false);
    expect(half("STAIRS", 6, { figures: 2 })).toBe(false);
    expect(half("STAIRS", 10, { figures: 2 })).toBe(false);
    expect(half("STAIRS", 11, { figures: 2 })).toBe(false);
    expect(half("STAIRS", 6, { figures: 3 })).toBe(false);
  });

  it("allows row themes when the longest printed row has at most 5 items", () => {
    for (const theme of ["WORM", "CATERPILLAR", "TRAIN", "BUBBLES", "APPLES"] as const) {
      expect(half(theme, 5)).toBe(true);
      expect(half(theme, 6)).toBe(false);
    }

    // rowBreak: "TENS" splits 17..23 into [17,18,19,20] (4) and [21,22,23] (3) -> fits half width
    expect(
      sequenceChainPlugin.halfWidth?.({
        theme: "CATERPILLAR",
        instruction: "",
        rowBreak: "TENS",
        items: chainFromRange(17, 23),
      }),
    ).toBe(true);
    // without TENS split, evenRows puts all 7 items on one row -> full width
    expect(
      sequenceChainPlugin.halfWidth?.({
        theme: "CATERPILLAR",
        instruction: "",
        items: chainFromRange(17, 23),
      }),
    ).toBe(false);
    // TENS split with a row of 6 (15..20) -> full width
    expect(
      sequenceChainPlugin.halfWidth?.({
        theme: "TRAIN",
        instruction: "",
        rowBreak: "TENS",
        items: chainFromRange(15, 22),
      }),
    ).toBe(false);
  });
});

describe("several figures in the chain", () => {
  const mkItems = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ value: String(i + 1), isBlank: i % 2 === 1 }));
  const groupSizes = (n: number, theme: SequenceChainConfig["theme"], figures?: number) =>
    figureGroups(mkItems(n), theme, figures).map((g) => g.length);

  it("splits items into balanced consecutive groups when figures is set", () => {
    expect(groupSizes(6, "ICE_CREAM", 2)).toEqual([3, 3]);
    expect(groupSizes(7, "ICE_CREAM", 2)).toEqual([4, 3]);
    expect(groupSizes(9, "ICE_CREAM", 4)).toEqual([3, 2, 2, 2]);
    expect(figureGroups(mkItems(7), "ICE_CREAM", 2).map((g) => g.map((x) => x.value))).toEqual([
      ["1", "2", "3", "4"],
      ["5", "6", "7"],
    ]);
  });

  it("splits over-cap groups further according to each theme's cap", () => {
    expect(groupSizes(20, "ICE_CREAM", 1)).toEqual([8, 8, 4]);
    expect(groupSizes(20, "FLOWER", 1)).toEqual([8, 8, 4]);
    expect(groupSizes(10, "BALLOONS", 2)).toEqual([4, 1, 4, 1]);
    expect(groupSizes(12, "STAIRS", 2)).toEqual([6, 6]);
    expect(groupSizes(24, "STAIRS", 2)).toEqual([10, 2, 10, 2]);
  });

  it("keeps today's chunk split when figures is missing or non-positive/non-integer", () => {
    expect(groupSizes(10, "ICE_CREAM")).toEqual([8, 2]);
    expect(groupSizes(10, "FLOWER")).toEqual([8, 2]);
    expect(groupSizes(10, "BALLOONS")).toEqual([4, 4, 2]);
    expect(groupSizes(12, "STAIRS")).toEqual([10, 2]);
    expect(groupSizes(10, "ICE_CREAM", 0)).toEqual([8, 2]);
    expect(groupSizes(10, "ICE_CREAM", -2)).toEqual([8, 2]);
    expect(groupSizes(10, "ICE_CREAM", 1.5)).toEqual([8, 2]);
    expect(groupSizes(10, "ICE_CREAM", Number.NaN)).toEqual([8, 2]);
  });

  it("clamps figures to 1..4, avoids empty figures when items < figures, and handles empty or non-figure inputs", () => {
    expect(groupSizes(10, "ICE_CREAM", 6)).toEqual([3, 3, 2, 2]);
    expect(groupSizes(2, "ICE_CREAM", 4)).toEqual([1, 1]);
    expect(figureGroups([], "ICE_CREAM", 2)).toEqual([]);
    expect(groupSizes(5, "CATERPILLAR", 2)).toEqual([5]);
  });

  it("renders 2 cones for 6 ICE_CREAM items with figures: 2, keeping blanks and showKey", () => {
    const cfg: SequenceChainConfig = { ...six("ICE_CREAM"), figures: 2 };
    const html = renderToStaticMarkup(<SequenceChainBody config={cfg} />);
    expect(count(html, "data-cone")).toBe(2);
    expect(html).toContain("flex-wrap");
    expect(html).toContain("justify-center");
    const cones = html.split('data-cone=""').slice(1);
    expect(cones).toHaveLength(2);
    expect(count(cones[0], "data-chain-item")).toBe(3);
    expect(count(cones[1], "data-chain-item")).toBe(3);
    expect(count(html, "data-blank")).toBe(2);
    expect(html).not.toContain(">2<");
    const keyHtml = renderToStaticMarkup(<SequenceChainBody config={cfg} showKey />);
    expect(keyHtml).toContain(">2<");
    expect(keyHtml).toContain(">5<");
  });

  it("renders FLOWER, BALLOONS, and STAIRS side by side, wrapping and centred, for figures: 2", () => {
    const cases = [
      { theme: "FLOWER", attr: "data-flower" },
      { theme: "BALLOONS", attr: "data-bunch" },
      { theme: "STAIRS", attr: "data-stairs" },
    ] as const;
    for (const { theme, attr } of cases) {
      const cfg: SequenceChainConfig = { ...six(theme), figures: 2 };
      const html = renderToStaticMarkup(<SequenceChainBody config={cfg} />);
      expect(count(html, attr)).toBe(2);
      expect(html).toContain("flex-wrap");
      expect(html).toContain("justify-center");
      const figs = html.split(`${attr}=""`).slice(1);
      expect(figs).toHaveLength(2);
      expect(count(figs[0], "data-chain-item")).toBe(3);
      expect(count(figs[1], "data-chain-item")).toBe(3);
      expect(count(html, "data-blank")).toBe(2);
      expect(renderToStaticMarkup(<SequenceChainBody config={cfg} showKey />)).toContain(">2<");
    }
    const stairsHtml = renderToStaticMarkup(<SequenceChainBody config={{ ...six("STAIRS"), figures: 2 }} />);
    expect(stairsHtml).toMatch(/data-stairs=""[^>]*style="width:/);

    const legacyStairs = renderToStaticMarkup(
      <SequenceChainBody config={{ theme: "STAIRS", instruction: "", items: mkItems(12) }} />,
    );
    const legacyFlights = legacyStairs.split('data-stairs=""').slice(1);
    expect(legacyFlights).toHaveLength(2);
    expect(count(legacyFlights[0], "data-chain-item")).toBe(10);
    expect(count(legacyFlights[1], "data-chain-item")).toBe(2);
  });

  it("shows the 1-4 figure stepper only for figure themes with theme-specific labels", () => {
    const Editor = sequenceChainPlugin.renderEditor;
    const render = (cfg: SequenceChainConfig) =>
      renderToStaticMarkup(
        <Editor config={cfg} onChange={() => {}} instructionText="" onInstructionChange={() => {}} />,
      );

    const expectedLabels = {
      ICE_CREAM: "How many cones",
      FLOWER: "How many flowers",
      BALLOONS: "How many bunches",
      STAIRS: "How many staircases",
    } as const;
    for (const [theme, label] of Object.entries(expectedLabels) as [keyof typeof expectedLabels, string][]) {
      const html = render({ ...six(theme), figures: 3 });
      expect(html).toContain(label);
      expect(html).toContain(`aria-label="${label}"`);
      expect(html).toContain('value="3"');
      expect(html).toContain(`aria-label="Fewer ${label}"`);
      expect(html).toContain(`aria-label="More ${label}"`);
    }

    expect(render(six("ICE_CREAM"))).toContain('aria-label="Fewer How many cones" disabled=""');
    expect(render({ ...six("ICE_CREAM"), figures: 4 })).toContain('aria-label="More How many cones" disabled=""');
    expect(render({ ...six("ICE_CREAM"), figures: 9 })).toContain('value="4"');

    for (const theme of ["CATERPILLAR", "TRAIN", "BUBBLES", "APPLES", "WORM"] as const) {
      const html = render(six(theme));
      expect(html).not.toContain("How many");
    }
  });

  it("preserves figures when generating a range and splits the range across the figures in print", () => {
    const initial: SequenceChainConfig = {
      theme: "ICE_CREAM",
      instruction: "",
      items: [],
      figures: 2,
    };
    const next = applyChainRange(initial, 1, 10);
    expect(next.figures).toBe(2);
    expect(next.items).toHaveLength(10);
    expect(next.rowBreak).toBe("TENS");
    const html = renderToStaticMarkup(<SequenceChainBody config={next} />);
    const cones = html.split('data-cone=""').slice(1);
    expect(cones).toHaveLength(2);
    expect(count(cones[0], "data-chain-item")).toBe(5);
    expect(count(cones[1], "data-chain-item")).toBe(5);
    expect(cones[0]).toContain(">1<");
    expect(count(html, "data-blank")).toBe(9);
  });
});
