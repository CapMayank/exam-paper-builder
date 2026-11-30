import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KINDERGARTEN_QUESTION_TYPES } from "../../constants";
import { getKindergartenActivity } from "../registry";
import type { TraceWriteConfig } from "../types";
import { traceWriteDefaultConfig, traceInstruction, nextTraceInstruction, traceWritePlugin } from "./traceWrite";

describe("trace and write instruction", () => {
  it("says copy, not trace, when the default letters are solid", () => {
    const c = traceWriteDefaultConfig();
    expect(c.lines[0].traceDotted).toBe(false);
    expect(c.instruction).toBe(traceInstruction(false, "FOUR_LINE"));
    expect(c.instruction).not.toMatch(/trace/i);
  });

  it("names the ruling and tracing it asks for", () => {
    expect(traceInstruction(true, "FOUR_LINE")).toMatch(/^Trace and copy.*4-line/);
    expect(traceInstruction(false, "BOXES")).toMatch(/boxes/);
  });

  it("follows the settings, including from the old default wording", () => {
    expect(nextTraceInstruction("Trace and copy the letters neatly (4-line ruling):", false, "FOUR_LINE", true, "FOUR_LINE")).toBe(traceInstruction(true, "FOUR_LINE"));
    expect(nextTraceInstruction(traceInstruction(false, "FOUR_LINE"), false, "FOUR_LINE", false, "BOXES")).toBe(traceInstruction(false, "BOXES"));
  });

  it("keeps a Hindi or hand-written instruction", () => {
    expect(nextTraceInstruction("सुंदर अक्षरों में लिखिए (Copy in neat handwriting):", false, "TWO_LINE", true, "TWO_LINE")).toBe("सुंदर अक्षरों में लिखिए (Copy in neat handwriting):");
  });
});

const printOf = (type: string, config: TraceWriteConfig) => {
  const Print = getKindergartenActivity(type)!.renderPrint as React.ComponentType<{ config: TraceWriteConfig; instructionText: string }>;
  return renderToStaticMarkup(React.createElement(Print, { config, instructionText: "" }));
};

describe("Copy the spelling", () => {
  const plugin = getKindergartenActivity("KDG_COPY_WORD");

  it("is registered as an English activity and listed as a kindergarten type", () => {
    expect(plugin).toBeDefined();
    expect(plugin!.category).toBe("english");
    expect(plugin!.label).toBe("Copy the spelling");
    expect(KINDERGARTEN_QUESTION_TYPES).toContain("KDG_COPY_WORD");
  });

  it("starts with cat, sun and pencil as solid words, each with its picture", () => {
    const cfg = plugin!.defaultConfig() as TraceWriteConfig;
    expect(cfg.instruction).toBe("Look at the word and copy it:");
    expect(cfg.lines.map((l) => l.promptText)).toEqual(["cat", "sun", "pen"]);
    expect(cfg.lines.map((l) => l.clipartId)).toEqual(["cat", "sun", "pencil"]);
    expect(cfg.lines.every((l) => !l.traceDotted && l.repeatCount === 2)).toBe(true);
  });

  it("prints the model word solid, with the picture beside it", () => {
    const html = printOf("KDG_COPY_WORD", plugin!.defaultConfig() as TraceWriteConfig);
    expect(html).toContain("Look at the word and copy it:");
    expect(html).toContain("cat");
    expect(html).toContain('fill="#0f172a"');
    expect(html).not.toContain("#aab5c5");
    expect(html).toContain("<svg");
    expect(html.match(/data-line-picture/g)).toHaveLength(3);
  });

  it("leaves a trace line without a picture exactly as before", () => {
    const html = printOf("KDG_TRACE_WRITE", traceWriteDefaultConfig());
    expect(html).not.toContain("data-line-picture");
    expect(traceWritePlugin.type).toBe("KDG_TRACE_WRITE");
  });
});
