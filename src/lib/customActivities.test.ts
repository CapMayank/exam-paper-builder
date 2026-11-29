import { describe, expect, it } from "vitest";
import { canManage, cleanEntry } from "./customActivities";
import { customDefaultConfig } from "./kindergarten/customActivity";

const base = { name: "First letters", subject: "English", text: "Write the first letter.", config: customDefaultConfig(), marks: 2 };

describe("custom activity library entries", () => {
  it("cleanEntry trims and requires a name", () => {
    expect(() => cleanEntry({ ...base, name: "   " })).toThrow("Give the activity a name");
    expect(cleanEntry({ ...base, name: `  ${"x".repeat(100)}  ` }).name).toHaveLength(80);
  });

  it("cleanEntry refuses an invalid config", () => {
    expect(() => cleanEntry({ ...base, config: { ...customDefaultConfig(), cells: [] } })).toThrow("Add at least one block");
  });

  it("cleanEntry clamps marks to 1–20, default 2", () => {
    expect(cleanEntry({ ...base, marks: 0 }).marks).toBe(2);
    expect(cleanEntry({ ...base, marks: 99 }).marks).toBe(20);
    expect(cleanEntry({ ...base, marks: -3 }).marks).toBe(1);
  });

  it("cleanEntry keeps an optional class and drops a saved libraryId", () => {
    const e = cleanEntry({ ...base, className: " LKG ", config: { ...customDefaultConfig(), libraryId: "ca-old" } });
    expect(e.className).toBe("LKG");
    expect(e.config.libraryId).toBeUndefined();
    expect(cleanEntry(base).className).toBeUndefined();
  });

  it("canManage: the saver or an administrator", () => {
    expect(canManage({ createdById: "u1" }, { id: "u1", role: "TEACHER" })).toBe(true);
    expect(canManage({ createdById: "u1" }, { id: "u2", role: "TEACHER" })).toBe(false);
    expect(canManage({ createdById: "u1" }, { id: "u2", role: "ADMIN" })).toBe(true);
    expect(canManage({ createdById: "u1" }, { id: "u2", role: "SUPER_ADMIN" })).toBe(true);
  });
});
