import { describe, expect, it } from "vitest";
import { numberCompareSignDefaultConfig, numberCompareSignPlugin, type NumberCompareSignConfig } from "./numberCompareSign";

describe("numberCompareSign halfWidth", () => {
  const mk = (rows: { a: number; b: number }[]): NumberCompareSignConfig => ({
    ...numberCompareSignDefaultConfig(),
    rows,
  });

  it("is true for up to 6 rows with operands up to 3 digits", () => {
    expect(numberCompareSignPlugin.halfWidth?.(numberCompareSignDefaultConfig())).toBe(true);
    expect(
      numberCompareSignPlugin.halfWidth?.(mk(Array.from({ length: 6 }, (_, i) => ({ a: i * 100 + 1, b: 999 })))),
    ).toBe(true);
  });

  it("is false for 7 or more rows or any 4+ digit operand", () => {
    expect(
      numberCompareSignPlugin.halfWidth?.(mk(Array.from({ length: 7 }, (_, i) => ({ a: i + 1, b: i + 2 })))),
    ).toBe(false);
    expect(numberCompareSignPlugin.halfWidth?.(mk([{ a: 1000, b: 5 }]))).toBe(false);
    expect(numberCompareSignPlugin.halfWidth?.(mk([{ a: 5, b: 1000 }]))).toBe(false);
  });
});
