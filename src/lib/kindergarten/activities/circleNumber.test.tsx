import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KINDERGARTEN_QUESTION_TYPES, QUESTION_TYPE_LABEL } from "../../constants";
import { getKindergartenActivity } from "../registry";
import { circleNumberDefaultConfig, circleNumberPlugin, CircleNumberBody, targetIndex, withMode, type CircleNumberConfig } from "./circleNumber";

const body = (config: CircleNumberConfig, showKey = false) => renderToStaticMarkup(React.createElement(CircleNumberBody, { config, showKey }));

describe("targetIndex", () => {
  it("finds the smallest and the largest", () => {
    expect(targetIndex([12, 5, 30], "SMALLEST")).toBe(1);
    expect(targetIndex([12, 5, 30], "LARGEST")).toBe(2);
  });

  it("takes the first when numbers tie", () => {
    expect(targetIndex([4, 9, 4, 9], "SMALLEST")).toBe(0);
    expect(targetIndex([4, 9, 4, 9], "LARGEST")).toBe(1);
  });
});

describe("Circle the smallest / largest number", () => {
  const cfg = circleNumberDefaultConfig();

  it("says what to circle for each mode", () => {
    expect(cfg.instruction).toBe("Circle the smallest number:");
    expect(circleNumberPlugin.defaultConfig().mode).toBe("SMALLEST");
  });

  it("labels each row in MIXED mode only", () => {
    const mixed: CircleNumberConfig = {
      mode: "MIXED",
      instruction: "Circle the smallest or the largest number as asked:",
      rows: [{ numbers: [12, 5, 30], ask: "SMALLEST" }, { numbers: [7, 2, 9], ask: "LARGEST" }],
    };
    const html = body(mixed);
    expect(html).toContain("Smallest:");
    expect(html).toContain("Largest:");
    expect(body(cfg)).not.toContain("Smallest:");
  });

  it("rings the right number in the key and nothing without it", () => {
    const one: CircleNumberConfig = { ...cfg, rows: [{ numbers: [12, 5, 30] }] };
    expect(body(one)).not.toContain("data-key-ring");
    const html = body(one, true);
    expect(html.match(/data-key-ring/g)).toHaveLength(1);
    expect(html).toMatch(/data-key-ring[^>]*>5</);
  });

  it("rings the largest when asked for it", () => {
    const html = body({ mode: "LARGEST", instruction: "", rows: [{ numbers: [12, 5, 30] }] }, true);
    expect(html).toMatch(/data-key-ring[^>]*>30</);
  });

  it("is half width only for rows of four numbers or fewer", () => {
    expect(circleNumberPlugin.halfWidth?.({ ...cfg, rows: [{ numbers: [1, 2, 3, 4] }] })).toBe(true);
    expect(circleNumberPlugin.halfWidth?.({ ...cfg, rows: [{ numbers: [1, 2, 3, 4, 5] }] })).toBe(false);
  });

  it("is registered in Maths and listed as a kindergarten type", () => {
    const p = getKindergartenActivity("KDG_CIRCLE_NUMBER");
    expect(p).toBeDefined();
    expect(p!.category).toBe("math");
    expect(p!.label).toBe("Circle the smallest / largest number");
    expect(KINDERGARTEN_QUESTION_TYPES).toContain("KDG_CIRCLE_NUMBER");
    expect(QUESTION_TYPE_LABEL.KDG_CIRCLE_NUMBER).toBeTruthy();
  });

  it("validates the numbers in a row", () => {
    expect(circleNumberPlugin.validateConfig(cfg).valid).toBe(true);
    expect(circleNumberPlugin.validateConfig({ ...cfg, rows: [{ numbers: [1, 2] }] }).valid).toBe(false);
    expect(circleNumberPlugin.validateConfig({ ...cfg, rows: [] }).valid).toBe(false);
  });
});

describe("switching mode", () => {
  const cfg = circleNumberDefaultConfig();

  it("follows the automatic instruction to LARGEST and MIXED", () => {
    expect(withMode(cfg, cfg.instruction, "LARGEST").instruction).toBe("Circle the largest number:");
    expect(withMode(cfg, cfg.instruction, "MIXED").instruction).toBe("Circle the smallest or the largest number as asked:");
  });

  it("keeps the teacher's own instruction", () => {
    expect(withMode(cfg, "Ring the biggest one", "LARGEST").instruction).toBe("Ring the biggest one");
  });

  it("treats a MIXED row without ask as smallest", () => {
    const mixed = withMode(cfg, cfg.instruction, "MIXED");
    expect(mixed.rows.every((r) => r.ask === "SMALLEST")).toBe(true);
    const html = body({ mode: "MIXED", instruction: "", rows: [{ numbers: [12, 5, 30] }] }, true);
    expect(html).toContain("Smallest:");
    expect(html).toMatch(/data-key-ring[^>]*>5</);
  });
});
