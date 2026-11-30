import { describe, expect, it } from "vitest";
import { tickPictureDefaultConfig, tickPicturePlugin } from "./tickPicture";
import type { TickPictureConfig } from "../types";

describe("tickPicture halfWidth", () => {
  const row = (options: string[]) => ({ question: "Which?", options, correctIndex: 0 });
  const cfg = (rows: TickPictureConfig["rows"]): TickPictureConfig => ({
    ...tickPictureDefaultConfig(),
    rows,
  });

  it("is true for up to 3 rows when every row has at most 3 options", () => {
    expect(tickPicturePlugin.halfWidth?.(tickPictureDefaultConfig())).toBe(true);
    expect(tickPicturePlugin.halfWidth?.(cfg([row(["apple", "ball"]), row(["cat", "dog", "sun"])]))).toBe(true);
  });

  it("is false for 4 or more rows or any row with 4 options", () => {
    expect(
      tickPicturePlugin.halfWidth?.(cfg([row(["a", "b", "c"]), row(["a", "b", "c"]), row(["a", "b", "c"]), row(["a", "b", "c"])])),
    ).toBe(false);
    expect(tickPicturePlugin.halfWidth?.(cfg([row(["a", "b", "c", "d"])]))).toBe(false);
  });
});
