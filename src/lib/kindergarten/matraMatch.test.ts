import { describe, expect, it } from "vitest";
import { matrasIn } from "./activities/hindiMissing";
import { MATRA_PICKER, STARTER_WORDS, matraGlyph, wordMissesMatra } from "./matraMatch";

describe("matra match helpers", () => {
  it("prints a sign on a dotted circle", () => {
    expect(matraGlyph("ि")).toBe("◌ि");
    expect(matraGlyph("आ")).toBe("आ");
  });

  it("flags a word that lacks its matra", () => {
    expect(wordMissesMatra("ि", "किताब")).toBe(false);
    expect(wordMissesMatra("ी", "किताब")).toBe(true);
    expect(wordMissesMatra("ी", "")).toBe(false);
  });

  it("offers the thirteen signs in order", () => {
    expect(MATRA_PICKER.join(" ")).toBe("ा ि ी ु ू ृ े ै ो ौ ं ँ ः");
  });

  it("has a starter word that uses each picker sign", () => {
    for (const s of MATRA_PICKER) expect(matrasIn(STARTER_WORDS[s]), s).toContain(s);
  });
});
