import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { followMode } from "../autoInstruction";
import { INSTRUCTIONS, NumberNeighboursBody, neighbourRange, numberNeighboursDefaultConfig, numberNeighboursPlugin } from "./numberNeighbours";
import type { NumberNeighboursConfig } from "./numberNeighbours";

// row numbers off: these check the boxes around the number
const around = (showKey?: boolean) =>
  renderToStaticMarkup(
    <NumberNeighboursBody config={{ mode: "AROUND", rows: [{ a: 15 }], instruction: "", rowNumbers: false } as NumberNeighboursConfig} showKey={showKey} />,
  );
const text = (html: string) => html.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

describe("number neighbours AROUND", () => {
  it("renders an empty box on each side of the number", () => {
    const html = around();
    expect(html.match(/border-2/g)).toHaveLength(2);
    expect(text(html)).toBe("|15|");
    expect(html.indexOf("border-2")).toBeLessThan(html.indexOf(">15<"));
    expect(html.lastIndexOf("border-2")).toBeGreaterThan(html.indexOf(">15<"));
  });
  it("shows before and after in the key", () => {
    expect(text(around(true))).toBe("|14|15|16|");
  });
  it("has the 1-99 range", () => {
    expect(neighbourRange("AROUND")).toEqual({ min: 1, max: 99 });
  });
  it("switches the instruction through followMode", () => {
    expect(INSTRUCTIONS.AROUND).toBe("Write the numbers that come just before and just after:");
    expect(followMode(INSTRUCTIONS.AFTER, INSTRUCTIONS, "AROUND")).toBe(INSTRUCTIONS.AROUND);
    expect(followMode("My own words", INSTRUCTIONS, "AROUND")).toBe("My own words");
  });
});

describe("number neighbours AFTER unchanged", () => {
  it("default render", () => {
    expect(renderToStaticMarkup(<NumberNeighboursBody config={numberNeighboursDefaultConfig()} />)).toMatchSnapshot();
  });
});

describe("number neighbours halfWidth", () => {
  const mk = (count: number): NumberNeighboursConfig => ({
    ...numberNeighboursDefaultConfig(),
    rows: Array.from({ length: count }, (_, i) => ({ a: i + 1 })),
  });

  it("is true for up to 6 rows and false for 7 or more rows", () => {
    expect(numberNeighboursPlugin.halfWidth?.(mk(5))).toBe(true);
    expect(numberNeighboursPlugin.halfWidth?.(mk(6))).toBe(true);
    expect(numberNeighboursPlugin.halfWidth?.(mk(7))).toBe(false);
  });
});
