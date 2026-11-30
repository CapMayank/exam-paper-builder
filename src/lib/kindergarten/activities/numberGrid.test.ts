import { describe, expect, it } from "vitest";
import { numberCells } from "../gridPlacement";
import { numberGridDefaultConfig, numberGridPlugin } from "./numberGrid";
import type { NumberGridConfig } from "../types";

describe("numberGrid halfWidth", () => {
  const mk = (start: number, end: number, columns: number, fillDirection: NumberGridConfig["fillDirection"]): NumberGridConfig => ({
    ...numberGridDefaultConfig(),
    startNumber: start,
    endNumber: end,
    columns,
    fillDirection,
    cells: numberCells(start, end, "ALTERNATE"),
  });

  it("is true when the laid-out grid has 1 to 5 columns", () => {
    expect(numberGridPlugin.halfWidth?.(numberGridDefaultConfig())).toBe(true); // 1–50 COLUMN = 5 cols
    expect(numberGridPlugin.halfWidth?.(mk(1, 20, 5, "ROW"))).toBe(true);
    expect(numberGridPlugin.halfWidth?.(mk(1, 20, 10, "COLUMN"))).toBe(true); // 2 cols in COLUMN mode
  });

  it("is false when the grid needs more than 5 columns or has no cells", () => {
    expect(numberGridPlugin.halfWidth?.(mk(1, 100, 10, "COLUMN"))).toBe(false);
    expect(numberGridPlugin.halfWidth?.(mk(1, 50, 10, "ROW"))).toBe(false);
    expect(numberGridPlugin.halfWidth?.({ ...numberGridDefaultConfig(), cells: [] })).toBe(false);
  });
});
