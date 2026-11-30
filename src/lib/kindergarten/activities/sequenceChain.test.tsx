import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  MAX_BALLOONS_PER_BUNCH,
  MAX_CHAIN_ITEMS,
  SequenceChainBody,
  chainFromRange,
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
  const chain = (theme: SequenceChainConfig["theme"], n: number): SequenceChainConfig => ({ theme, instruction: "", items: chainFromRange(1, n) });
  const half = (theme: SequenceChainConfig["theme"], n: number) => sequenceChainPlugin.halfWidth?.(chain(theme, n));

  it("one cone, flower or bunch fits half the page; a second one does not", () => {
    expect(half("ICE_CREAM", 8)).toBe(true);
    expect(half("ICE_CREAM", 9)).toBe(false);
    expect(half("FLOWER", 8)).toBe(true);
    expect(half("FLOWER", 9)).toBe(false);
    expect(half("BALLOONS", MAX_BALLOONS_PER_BUNCH)).toBe(true);
    expect(half("BALLOONS", MAX_BALLOONS_PER_BUNCH + 1)).toBe(false);
  });

  it("a few stairs or worm circles fit half the page", () => {
    expect(half("STAIRS", 5)).toBe(true);
    expect(half("STAIRS", 6)).toBe(false);
    expect(half("WORM", 5)).toBe(true);
    expect(half("WORM", 6)).toBe(false);
    expect(sequenceChainPlugin.halfWidth?.({ theme: "WORM", instruction: "", items: [] })).toBe(false);
  });

  it("the older themes stay full width, so saved worksheets keep their layout", () => {
    for (const theme of ["CATERPILLAR", "TRAIN", "BUBBLES", "APPLES"] as const) expect(half(theme, 3)).toBe(false);
  });
});
