import { describe, expect, it } from "vitest";
import { saveFigure } from "./FigureButton";

describe("saveFigure", () => {
  it("returns the uploaded URL, and rethrows a failed upload", async () => {
    await expect(saveFigure(new Blob(), async () => "f.png")).resolves.toBe("/api/uploads/f.png");
    await expect(saveFigure(new Blob(), async () => { throw new Error("boom"); })).rejects.toThrow("boom");
  });
});
