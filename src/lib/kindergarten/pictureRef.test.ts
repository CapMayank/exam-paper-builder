import { describe, expect, it } from "vitest";
import { isUploadRef, pictureName } from "./pictureRef";

describe("pictureRef", () => {
  it("recognises upload urls", () => {
    expect(isUploadRef("/api/uploads/ab.png")).toBe(true);
    expect(isUploadRef("apple")).toBe(false);
    expect(isUploadRef(undefined)).toBe(false);
  });

  it("names clipart, not uploads", () => {
    expect(pictureName("apple")).toBe("Apple");
    expect(pictureName("/api/uploads/x.png")).toBe("");
    expect(pictureName(undefined)).toBe("");
  });
});
