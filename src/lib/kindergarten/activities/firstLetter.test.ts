import { describe, expect, it } from "vitest";
import { hindiFirstLetterDefaultConfig, hindiFirstLetterPlugin } from "./hindiFirstLetter";
import { englishFirstLetterDefaultConfig, englishFirstLetterPlugin } from "./subjectVariants";
import type { HindiFirstLetterConfig } from "../types";

describe("firstLetter halfWidth", () => {
  const writeRows = (count: number): HindiFirstLetterConfig => ({
    ...englishFirstLetterDefaultConfig(),
    answerStyle: "WRITE",
    rows: Array.from({ length: count }, (_, i) => ({
      clipartId: "apple",
      word: `Word${i}`,
      choices: ["W"],
    })),
  });

  it("is true for WRITE mode with 1 to 6 rows", () => {
    expect(englishFirstLetterPlugin.halfWidth?.(englishFirstLetterDefaultConfig())).toBe(true);
    expect(hindiFirstLetterPlugin.halfWidth?.({ ...hindiFirstLetterDefaultConfig(), answerStyle: "WRITE" })).toBe(true);
    expect(hindiFirstLetterPlugin.halfWidth?.(writeRows(6))).toBe(true);
  });

  it("is false for CIRCLE mode, more than 6 rows, or empty rows", () => {
    expect(hindiFirstLetterPlugin.halfWidth?.(hindiFirstLetterDefaultConfig())).toBe(false);
    expect(englishFirstLetterPlugin.halfWidth?.({ ...englishFirstLetterDefaultConfig(), answerStyle: "CIRCLE" })).toBe(false);
    expect(englishFirstLetterPlugin.halfWidth?.(writeRows(7))).toBe(false);
    expect(hindiFirstLetterPlugin.halfWidth?.(writeRows(0))).toBe(false);
  });
});
