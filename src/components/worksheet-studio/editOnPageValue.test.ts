import { describe, expect, it, vi } from "vitest";
import type { AnyActivityPlugin } from "@/lib/kindergarten/types";
import { editOnPageValue } from "./editOnPageValue";

const plugin = { label: "Thing", defaultConfig: () => ({ instruction: "Look and write." }) } as unknown as AnyActivityPlugin;

describe("editOnPageValue", () => {
  it("routes edits to the draft", () => {
    const onEdit = vi.fn();
    const v = editOnPageValue({ text: "Old", config: { a: 1 } }, plugin, onEdit);
    expect(v.config).toEqual({ a: 1 });
    expect(v.instruction).toBe("Old");
    expect(v.defaultInstruction).toBe("Look and write.");
    v.update({ a: 2 });
    expect(onEdit).toHaveBeenLastCalledWith({ config: { a: 2 } });
    v.setInstruction("  ");
    expect(onEdit).toHaveBeenLastCalledWith({ text: "Look and write." });
    v.setInstruction(" New ");
    expect(onEdit).toHaveBeenLastCalledWith({ text: "New" });
  });

  it("passes the worksheet's subject on", () => {
    expect(editOnPageValue({ text: "", config: {} }, plugin, () => {}, "Hindi").subject).toBe("Hindi");
    expect("subject" in editOnPageValue({ text: "", config: {} }, plugin, () => {})).toBe(false);
  });

  it("falls back to the plugin label when there is no default instruction", () => {
    const v = editOnPageValue({ text: "", config: {} }, { label: "Thing", defaultConfig: () => ({}) } as unknown as AnyActivityPlugin, () => {});
    expect(v.defaultInstruction).toBe("Thing");
  });

  it("shows the printed instruction when the draft has none", () => {
    const v = editOnPageValue({ text: "", config: { instruction: "Circle the smaller one:" } }, plugin, () => {});
    expect(v.instruction).toBe("Circle the smaller one:");
  });
});
