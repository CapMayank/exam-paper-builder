import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readRecentUploads, rememberUpload } from "./recentUploads";

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe("recentUploads", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps 12 of 13 uploads, newest first", () => {
    for (let i = 1; i <= 13; i++) rememberUpload({ url: `/api/uploads/${i}.png`, name: `p${i}` });
    const list = readRecentUploads();
    expect(list).toHaveLength(12);
    expect(list[0].url).toBe("/api/uploads/13.png");
    expect(list[11].url).toBe("/api/uploads/2.png");
  });

  it("moves a re-remembered url to the front without duplicating", () => {
    rememberUpload({ url: "/api/uploads/a.png", name: "a" });
    rememberUpload({ url: "/api/uploads/b.png", name: "b" });
    rememberUpload({ url: "/api/uploads/a.png", name: "a" });
    expect(readRecentUploads().map((u) => u.url)).toEqual(["/api/uploads/a.png", "/api/uploads/b.png"]);
  });

  it("returns [] when localStorage throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(readRecentUploads()).toEqual([]);
    expect(() => rememberUpload({ url: "/x", name: "x" })).not.toThrow();
  });
});
