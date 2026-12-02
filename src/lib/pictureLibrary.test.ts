import { describe, expect, it } from "vitest";
import { filterPictures, nameFromFilename, normalizeLabel, OTHER_CATEGORY, type LibraryPicture } from "./pictureLibrary";

describe("nameFromFilename", () => {
  it("turns a file name into words", () => {
    expect(nameFromFilename("red_apple-01.PNG")).toBe("Red apple 01");
  });
  it("gives a plain name for camera or random names", () => {
    expect(nameFromFilename("IMG_20261102_1234.jpg")).toBe("Picture");
    expect(nameFromFilename("3f1c2a9e-1b2c-4d5e-8f90-123456789abc.png")).toBe("Picture");
    expect(nameFromFilename("")).toBe("Picture");
  });
});

describe("normalizeLabel", () => {
  it("keeps a known category and cleans the tags", () => {
    expect(normalizeLabel({ name: "  ice cream cone ", category: "food", tags: ["Ice Cream", "dessert", "ice cream", ""] }, "x")).toEqual({
      name: "Ice cream cone",
      category: "Food",
      tags: ["ice cream", "dessert"],
    });
  });
  it("falls back to Other and the given name on junk", () => {
    expect(normalizeLabel({ category: "Spaceships", tags: "nope" }, "Rocket")).toEqual({ name: "Rocket", category: OTHER_CATEGORY, tags: [] });
    expect(normalizeLabel(null, "Rocket")).toEqual({ name: "Rocket", category: OTHER_CATEGORY, tags: [] });
  });
  it("caps tags at 8", () => {
    const tags = Array.from({ length: 12 }, (_, i) => `t${i}`);
    expect(normalizeLabel({ name: "a", category: "Animals", tags }, "x").tags).toHaveLength(8);
  });
});

describe("filterPictures", () => {
  const pics: LibraryPicture[] = [
    { id: "1", url: "/u/1.png", name: "Ice cream cone", category: "Food", tags: ["dessert"], subject: "English", uploadedByName: "A" },
    { id: "2", url: "/u/2.png", name: "Lion", category: "Animals", tags: ["wild", "big cat"], subject: "EVS", uploadedByName: "B" },
  ];
  it("finds by name, tag or subject, any case", () => {
    expect(filterPictures(pics, "ICE", "all").map((p) => p.id)).toEqual(["1"]);
    expect(filterPictures(pics, "big cat", "all").map((p) => p.id)).toEqual(["2"]);
    expect(filterPictures(pics, "evs", "all").map((p) => p.id)).toEqual(["2"]);
  });
  it("narrows by category", () => {
    expect(filterPictures(pics, "", "Animals").map((p) => p.id)).toEqual(["2"]);
    expect(filterPictures(pics, "", "all")).toHaveLength(2);
  });
});
