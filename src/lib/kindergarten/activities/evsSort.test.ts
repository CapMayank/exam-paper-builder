import React from "react";
import { describe, expect, it, vi } from "vitest";
import type { ActivityWidth, EvsSortConfig, KindergartenEditorProps } from "../types";
import { evsSortDefaultConfig, evsSortPlugin } from "./evsSort";

type WithWidth = EvsSortConfig & { width?: ActivityWidth };

function findPresetButton(node: React.ReactNode, label: string): (() => void) | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = findPresetButton(child, label);
      if (hit) return hit;
    }
    return null;
  }
  const el = node as React.ReactElement<{ children?: React.ReactNode; basic?: React.ReactNode; onClick?: () => void }>;
  if (el.type === "button" && el.props?.children === label && typeof el.props.onClick === "function") {
    return el.props.onClick;
  }
  return findPresetButton(el.props?.basic, label) ?? findPresetButton(el.props?.children, label);
}

describe("evsSort preset switching", () => {
  it("preserves explicit width (HALF / FULL) when picking a preset and omits width when absent", () => {
    const Editor = evsSortPlugin.renderEditor as (props: KindergartenEditorProps<EvsSortConfig>) => React.ReactNode;
    const onChange = vi.fn();

    const withHalf: WithWidth = { ...evsSortDefaultConfig(), width: "HALF" };
    const treeHalf = Editor({ config: withHalf, onChange, instructionText: withHalf.instruction, onInstructionChange: () => {} });
    const clickToys = findPresetButton(treeHalf, "Animals / Toys");
    expect(clickToys).not.toBeNull();
    clickToys!();
    const afterHalf = onChange.mock.calls.at(-1)?.[0] as WithWidth;
    expect(afterHalf.groupA).toBe("Animal");
    expect(afterHalf.width).toBe("HALF");

    const withFull: WithWidth = { ...evsSortDefaultConfig(), width: "FULL" };
    const treeFull = Editor({ config: withFull, onChange, instructionText: withFull.instruction, onInstructionChange: () => {} });
    findPresetButton(treeFull, "Fruits / Other things")!();
    const afterFull = onChange.mock.calls.at(-1)?.[0] as WithWidth;
    expect(afterFull.groupA).toBe("Fruit");
    expect(afterFull.width).toBe("FULL");

    const plain = evsSortDefaultConfig();
    const treePlain = Editor({ config: plain, onChange, instructionText: plain.instruction, onInstructionChange: () => {} });
    findPresetButton(treePlain, "Animals / Toys")!();
    const afterPlain = onChange.mock.calls.at(-1)?.[0] as WithWidth;
    expect("width" in afterPlain).toBe(false);
  });
});
