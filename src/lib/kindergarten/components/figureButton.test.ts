import { describe, expect, it } from "vitest";
import { finishFigure, saveFigure } from "./FigureButton";

describe("saveFigure", () => {
  it("returns the uploaded URL, and rethrows a failed upload", async () => {
    await expect(saveFigure(new Blob(), async () => "f.png")).resolves.toBe("/api/uploads/f.png");
    await expect(saveFigure(new Blob(), async () => { throw new Error("boom"); })).rejects.toThrow("boom");
  });
});

describe("finishFigure", () => {
  // the studio covers the page: closing it only after the upload means no edit can land in between and be overwritten
  it("keeps the studio open until the figure is saved, then closes it", async () => {
    const log: string[] = [];
    await finishFigure(new Blob(), {
      upload: async () => {
        log.push("upload");
        return "f.png";
      },
      onSaved: (url) => log.push(`saved ${url}`),
      close: () => log.push("close"),
      setError: (e) => log.push(`error ${e}`),
    });
    expect(log).toEqual(["error null", "upload", "saved /api/uploads/f.png", "close"]);
  });

  it("on a failed upload keeps the old picture, closes and shows the error", async () => {
    const log: string[] = [];
    await finishFigure(new Blob(), {
      upload: async () => {
        throw new Error("boom");
      },
      onSaved: () => log.push("saved"),
      close: () => log.push("close"),
      setError: (e) => log.push(`error ${e}`),
    });
    expect(log).toEqual(["error null", "close", "error Could not save the figure: boom"]);
  });
});
