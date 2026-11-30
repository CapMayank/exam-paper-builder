import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getAllKindergartenActivities } from "../registry";
import { BareFrameContext } from "./_shared";
import type { AnyActivityPlugin } from "../types";

const render = (plugin: AnyActivityPlugin, bare: boolean) => {
  const Print = plugin.renderPrint;
  return renderToStaticMarkup(
    <BareFrameContext.Provider value={bare}>
      <Print config={plugin.defaultConfig()} instructionText="ZZ-INSTRUCTION" marks={3} numberLabel="9." />
    </BareFrameContext.Provider>,
  );
};

describe("bare frame", () => {
  for (const plugin of getAllKindergartenActivities().filter((p) => p.type !== "KDG_CUSTOM")) {
    it(`${plugin.type} draws only its body`, () => {
      const html = render(plugin, true);
      expect(html.length).toBeGreaterThan(0);
      expect(html).not.toContain("ZZ-INSTRUCTION");
      expect(html).not.toContain("Marks");
    });
    it(`${plugin.type} still shows its frame by default`, () => {
      expect(render(plugin, false)).toContain("ZZ-INSTRUCTION");
    });
  }
});
