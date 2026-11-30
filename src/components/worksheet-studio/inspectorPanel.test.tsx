import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { AnyActivityPlugin } from "@/lib/kindergarten/types";
import { getKindergartenActivity } from "@/lib/kindergarten/registry";
import { customDefaultConfig } from "@/lib/kindergarten/customActivity";
import { ActivityInspector } from "./ActivityInspector";
import type { Activity } from "./types";

const base = { type: "X", shortLabel: "X", description: "d", renderEditor: () => <p>FULL-EDITOR</p> };
const makeProps = (plugin: object, config: unknown = {}, onEdit: (patch: { config?: unknown }) => void = () => {}) => ({
  activity: { plugin: plugin as AnyActivityPlugin, item: {}, section: { marksEach: 2 } } as unknown as Activity,
  index: 0,
  total: 1,
  draft: { text: "", config },
  onEdit,
  onMarks: () => {},
  onMove: () => {},
  onDuplicate: () => {},
  onRemove: () => {},
  onClose: () => {},
});
const render = (plugin: object, config: unknown = {}) =>
  renderToStaticMarkup(<ActivityInspector {...makeProps(plugin, config)} />);

function findWidthChipsProps(node: React.ReactNode): { onChange: (v: string) => void; value: string } | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = findWidthChipsProps(child);
      if (hit) return hit;
    }
    return null;
  }
  const el = node as React.ReactElement<{ label?: string; onChange?: (v: string) => void; value?: string; children?: React.ReactNode }>;
  if (el.props?.label === "Width" && typeof el.props?.onChange === "function") {
    return { onChange: el.props.onChange, value: el.props.value ?? "" };
  }
  return findWidthChipsProps(el.props?.children);
}

describe("inspector panel", () => {
  it("shows renderPanel when the plugin has one", () => {
    const html = render({ ...base, renderPanel: () => <p>SHORT-PANEL</p> });
    expect(html).toContain("SHORT-PANEL");
    expect(html).not.toContain("FULL-EDITOR");
  });

  it("shows the full editor otherwise", () => {
    expect(render(base)).toContain("FULL-EDITOR");
  });

  it("renders the Width chips with Auto selected by default and reflects HALF / FULL", () => {
    const extractChecked = (html: string) => {
      const group = html.slice(html.indexOf('aria-label="Width"'));
      return [...group.matchAll(/role="radio"[^>]*aria-checked="(true|false)"[^>]*>([^<]+)</g)].map((m) => [m[2], m[1]]);
    };

    expect(extractChecked(render(base, {}))).toEqual([
      ["Auto", "true"],
      ["Half page", "false"],
      ["Full page", "false"],
    ]);
    expect(extractChecked(render(base, { width: "AUTO" }))).toEqual([
      ["Auto", "true"],
      ["Half page", "false"],
      ["Full page", "false"],
    ]);
    expect(extractChecked(render(base, { width: "HALF" }))).toEqual([
      ["Auto", "false"],
      ["Half page", "true"],
      ["Full page", "false"],
    ]);
    expect(extractChecked(render(base, { width: "FULL" }))).toEqual([
      ["Auto", "false"],
      ["Half page", "false"],
      ["Full page", "true"],
    ]);
  });

  it("renders Width chips for KDG_CUSTOM too", () => {
    const customPlugin = getKindergartenActivity("KDG_CUSTOM")!;
    const html = render(customPlugin, { ...customDefaultConfig(), width: "HALF" });
    expect(html).toContain('aria-label="Width"');
    expect(html).toMatch(/aria-label="Width"[\s\S]*aria-checked="true"[^>]*>Half page</);
  });

  it("writes HALF / FULL to config via onEdit and removes the width key on AUTO", () => {
    const onEdit = vi.fn();

    const treeMissing = ActivityInspector(makeProps(base, { rows: [1, 2] }, onEdit));
    const chipsMissing = findWidthChipsProps(treeMissing);
    expect(chipsMissing).not.toBeNull();
    chipsMissing!.onChange("HALF");
    expect(onEdit).toHaveBeenLastCalledWith({ config: { rows: [1, 2], width: "HALF" } });

    chipsMissing!.onChange("FULL");
    expect(onEdit).toHaveBeenLastCalledWith({ config: { rows: [1, 2], width: "FULL" } });

    const treeHalf = ActivityInspector(makeProps(base, { rows: [1, 2], width: "HALF" }, onEdit));
    const chipsHalf = findWidthChipsProps(treeHalf);
    chipsHalf!.onChange("AUTO");
    const lastCall = onEdit.mock.calls.at(-1)?.[0] as { config: Record<string, unknown> };
    expect(lastCall.config).toEqual({ rows: [1, 2] });
    expect("width" in lastCall.config).toBe(false);
  });
});
