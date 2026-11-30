import { describe, expect, it, vi } from "vitest";
import { canManage, cleanEntry } from "./customActivities";
import { customDefaultConfig, normalizeCustomConfig, validateCustomConfig } from "./kindergarten/customActivity";

// As in a Next route handler: the activity plugins are client modules, so the registry knows none of them.
vi.mock("./kindergarten/registry", () => ({
  getKindergartenActivity: () => undefined,
  getAllKindergartenActivities: () => [],
  parseKindergartenConfig: () => {
    throw new Error("no plugins on the server");
  },
}));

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

describe("embedded activities saved through the library API (no plugins on the server)", () => {
  const sum = { op: "ADD", rows: [{ a: 47, b: 38 }], placeValue: false, instruction: "Add:" };
  const withActivity = { instruction: "Add.", perRow: 1, cells: [{ blocks: [{ kind: "ACTIVITY", type: "KDG_VERTICAL_SUM", config: sum }] }] };

  it("normalizing keeps a known ACTIVITY block and its config as saved", () => {
    expect(normalizeCustomConfig(withActivity).cells[0].blocks).toEqual([{ kind: "ACTIVITY", type: "KDG_VERTICAL_SUM", config: sum }]);
    expect(validateCustomConfig(withActivity)).toEqual({ valid: true });
    const junk = normalizeCustomConfig({ cells: [{ blocks: [{ kind: "ACTIVITY", type: "KDG_CUSTOM", config: {} }, { kind: "ACTIVITY", type: "KDG_NOPE", config: {} }] }] });
    expect(junk.cells[0].blocks).toEqual([]);
  });

  it("cleanEntry saves an activity made only of an embedded block", () => {
    const e = cleanEntry({ ...base, config: withActivity });
    expect(e.config.cells[0].blocks).toEqual([{ kind: "ACTIVITY", type: "KDG_VERTICAL_SUM", config: sum }]);
  });
});
