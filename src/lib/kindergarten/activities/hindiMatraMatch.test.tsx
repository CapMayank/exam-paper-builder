import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "../registry";
import { getKindergartenActivity } from "../registry";
import { MATRA_PICKER } from "../matraMatch";
import { rightColumnOrder, type TextMatchConfig } from "./textMatch";

const plugin = getKindergartenActivity("KDG_HINDI_MATRA_MATCH")!;
const defaultCfg = () => plugin.defaultConfig("Hindi") as TextMatchConfig;
const print = (config: TextMatchConfig) => {
  const Print = plugin.renderPrint;
  return renderToStaticMarkup(<Print config={config} instructionText={config.instruction} />);
};
const edit = (config: TextMatchConfig) => {
  const Editor = plugin.renderEditor;
  return renderToStaticMarkup(<Editor config={config} onChange={() => {}} instructionText={config.instruction} onInstructionChange={() => {}} />);
};

describe("मात्रा मिलाओ", () => {
  it("is registered as a Hindi activity with a valid default", () => {
    expect(plugin).toBeDefined();
    expect(plugin.category).toBe("hindi");
    expect(plugin.validateConfig(defaultCfg()).valid).toBe(true);
  });

  it("prints each matra on a dotted circle", () => {
    const html = print(defaultCfg());
    expect(html).toContain("◌ि");
    expect(html).toContain("किताब");
    // a bare sign is a thin mark: it prints larger than the words so a child can see it
    expect(html).toMatch(/<span data-matra="" class="[^"]*text-3xl[^"]*">◌ि<\/span>/);
  });

  it("still prints an imported left side that is not a sign, and stays valid", () => {
    const cfg = { ...defaultCfg(), pairs: [{ left: "आ", right: "आम" }, { left: "ि", right: "किताब" }] };
    const html = print(cfg);
    expect(html).toContain("आम");
    expect(html).not.toContain("◌आ");
    expect(plugin.validateConfig(cfg).valid).toBe(true);
  });

  it("allows the same matra twice", () => {
    const cfg = { ...defaultCfg(), pairs: [{ left: "ि", right: "किताब" }, { left: "ि", right: "तितली" }] };
    expect(plugin.validateConfig(cfg).valid).toBe(true);
    expect(rightColumnOrder(cfg)).toEqual(rightColumnOrder(cfg));
  });

  it("editor shows the matra picker and warns on a mismatched word", () => {
    const html = edit({ ...defaultCfg(), pairs: [{ left: "ी", right: "किताब" }, { left: "ि", right: "किताब" }] });
    for (const s of MATRA_PICKER) expect(html, s).toContain(`aria-label="${s}"`);
    expect(html.match(/यह शब्द इस मात्रा का नहीं है/g)).toHaveLength(1);
  });

  it("leaves Match the columns printing unchanged", () => {
    const tm = getKindergartenActivity("KDG_TEXT_MATCH")!;
    const Print = tm.renderPrint;
    const cfg = tm.defaultConfig("English") as TextMatchConfig;
    expect(renderToStaticMarkup(<Print config={cfg} instructionText={cfg.instruction} />)).not.toContain("◌");
  });
});
