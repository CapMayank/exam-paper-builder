import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SequenceChainBody, sequenceChainDefaultConfig } from "./sequenceChain";
import type { SequenceChainConfig } from "../types";

const six = (theme: SequenceChainConfig["theme"]): SequenceChainConfig => ({
  theme,
  instruction: "",
  items: ["1", "2", "3", "4", "5", "6"].map((value, i) => ({ value, isBlank: i === 1 || i === 4 })),
});
const count = (html: string, attr: string) => (html.match(new RegExp(`${attr}(?==|\s|>)`, "g")) ?? []).length;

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
