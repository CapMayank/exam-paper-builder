import { describe, expect, it } from "vitest";
import { rollLabels } from "./labels";

describe("rollLabels", () => {
  it("uses three digits when they are enough", () => {
    expect([...rollLabels(["7720701001", "7720701002"]).values()]).toEqual(["001", "002"]);
  });
  it("lengthens only as far as needed to tell classes apart", () => {
    const l = rollLabels(["7721101001", "7721201001", "7721101002"]);
    expect(l.get("7721101001")).toBe("101001");
    expect(l.get("7721201001")).toBe("201001");
    expect(l.get("7721101002")).toBe("002");
  });
  it("short rolls keep their digits next to long ones", () => {
    const l = rollLabels(["649", "7720701001"]);
    expect(l.get("649")).toBe("649");
    expect(l.get("7720701001")).toBe("001");
  });
  it("a roll that ends another roll keeps its full text while the longer one grows", () => {
    const l = rollLabels(["649", "1649"]);
    expect(l.get("649")).toBe("649");
    expect(l.get("1649")).toBe("1649");
  });
  it("labels are unique for distinct rolls that are not suffixes of each other", () => {
    const rolls = ["7721101001", "7721201001", "7721301001", "7721101002", "55"];
    const labels = [...rollLabels(rolls).values()];
    expect(new Set(labels).size).toBe(rolls.length);
  });
  it("ignores duplicates and empty input", () => {
    expect(rollLabels(["12345", "12345"]).get("12345")).toBe("345");
    expect(rollLabels([]).size).toBe(0);
  });
});
