import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KINDERGARTEN_QUESTION_TYPES, QUESTION_TYPE_LABEL } from "../../constants";
import { numberWord } from "../numberWords";
import { getKindergartenActivity } from "../registry";
import { clusterColumns, countMatchDefaultConfig, countMatchPlugin, type CountMatchConfig } from "./countMatch";

const print = (config: CountMatchConfig) => {
  const Print = countMatchPlugin.renderPrint;
  return renderToStaticMarkup(React.createElement(Print, { config, instructionText: "" }));
};

describe("numberWord", () => {
  it("spells numbers in English", () => {
    expect(numberWord(3)).toBe("three");
    expect(numberWord(21)).toBe("twenty-one");
    expect(numberWord(0)).toBe("zero");
    expect(numberWord(10)).toBe("ten");
    expect(numberWord(40)).toBe("forty");
    expect(numberWord(100)).toBe("one hundred");
  });
});

describe("clusterColumns", () => {
  it("widens the cluster as the count grows", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 10].map(clusterColumns)).toEqual([1, 2, 2, 2, 3, 3, 4, 4]);
  });
});

describe("Match pictures with their count", () => {
  const cfg = countMatchDefaultConfig();

  it("starts with apple 3, ball 5, star 2, fish 4", () => {
    expect(cfg.rows.map((r) => r.count)).toEqual([3, 5, 2, 4]);
    expect(cfg.useWords).toBe(false);
    expect(cfg.instruction).toBe("Count and match with the correct number:");
  });

  it("prints 14 pictures and 4 numbers", () => {
    const html = print(cfg);
    expect(html.match(/data-count-picture/g)).toHaveLength(14);
    expect(html.match(/data-count-answer/g)).toHaveLength(4);
  });

  it("mixes the numbers so none sits across from its own row", () => {
    const html = print(cfg);
    const shown = [...html.matchAll(/data-count-answer[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(shown).toHaveLength(4);
    shown.forEach((s, i) => expect(s).not.toBe(String(cfg.rows[i].count)));
    expect([...shown].sort()).toEqual(["2", "3", "4", "5"]);
  });

  it("keeps every number off its own row even when two rows share a count", () => {
    const rows = [{ clipartId: "apple", count: 3 }, { clipartId: "star", count: 3 }, { clipartId: "ball", count: 5 }, { clipartId: "fish", count: 4 }];
    const shown = [...print({ ...cfg, rows }).matchAll(/data-count-answer[^>]*>([^<]*)</g)].map((m) => m[1]);
    shown.forEach((s, i) => expect(s).not.toBe(String(rows[i].count)));
    expect([...shown].sort()).toEqual(["3", "3", "4", "5"]);
  });

  it("clamps counts outside 1 to 10", () => {
    const html = print({ ...cfg, rows: [{ clipartId: "apple", count: 25 }, { clipartId: "ball", count: 0 }, { clipartId: "star", count: 2 }] });
    expect(html.match(/data-count-picture/g)).toHaveLength(10 + 1 + 2);
  });

  it("shows number names when asked", () => {
    expect(print({ ...cfg, useWords: true })).toContain("three");
    expect(print(cfg)).not.toContain("three");
  });

  it("is half width only while every count is 6 or less", () => {
    expect(countMatchPlugin.halfWidth?.(cfg)).toBe(true);
    expect(countMatchPlugin.halfWidth?.({ ...cfg, rows: [...cfg.rows.slice(0, 3), { clipartId: "fish", count: 7 }] })).toBe(false);
  });

  it("is registered in Maths and listed as a kindergarten type", () => {
    const p = getKindergartenActivity("KDG_COUNT_MATCH");
    expect(p).toBeDefined();
    expect(p!.category).toBe("math");
    expect(p!.label).toBe("Match pictures with their count");
    expect(KINDERGARTEN_QUESTION_TYPES).toContain("KDG_COUNT_MATCH");
    expect(QUESTION_TYPE_LABEL.KDG_COUNT_MATCH).toBeTruthy();
  });

  it("validates the row count and the counts", () => {
    expect(countMatchPlugin.validateConfig(cfg).valid).toBe(true);
    expect(countMatchPlugin.validateConfig({ ...cfg, rows: cfg.rows.slice(0, 2) }).valid).toBe(false);
    expect(countMatchPlugin.validateConfig({ ...cfg, rows: cfg.rows.map((r) => ({ ...r, count: 11 })) }).valid).toBe(false);
  });
});

describe("count & match layout", () => {
  const boxWidths = (html: string) => [...html.matchAll(/data-count-box[^>]*style="width:(\d+)px/g)].map((m) => Number(m[1]));

  it("gives every picture box the same width, wide enough for its largest group", () => {
    const html = print({
      ...countMatchDefaultConfig(),
      rows: [
        { clipartId: "apple", count: 1 },
        { clipartId: "star", count: 10 },
        { clipartId: "fish", count: 4 },
      ],
    });
    const widths = boxWidths(html);
    expect(widths).toHaveLength(3);
    expect(new Set(widths).size).toBe(1);
    // 10 pictures sit 4 to a row at the smaller size
    expect(widths[0]).toBeGreaterThanOrEqual(4 * (22 + 4));
  });

  it("uses the larger pictures when no group is above 6", () => {
    const widths = boxWidths(print(countMatchDefaultConfig()));
    expect(widths[0]).toBeGreaterThanOrEqual(3 * (28 + 4));
  });

  it("never lets a picture box be squeezed", () => {
    const html = print(countMatchDefaultConfig());
    expect(html).toMatch(/data-count-box[^>]*class="[^"]*shrink-0/);
    expect(html).not.toMatch(/data-count-box[^>]*class="[^"]*min-w-0/);
  });

  it("gives every number box the same size", () => {
    const html = print(countMatchDefaultConfig());
    const boxes = [...html.matchAll(/data-count-answer[^>]*class="([^"]*)"/g)].map((m) => m[1]);
    expect(boxes.length).toBe(countMatchDefaultConfig().rows.length);
    for (const c of boxes) expect(c).toMatch(/\bw-12\b.*\bh-11\b|\bh-11\b.*\bw-12\b/);
  });
});

describe("count & match width", () => {
  it("keeps number words full width, where the wider answer boxes don't fit beside fixed picture boxes in half the page", () => {
    expect(countMatchPlugin.halfWidth!({ ...countMatchDefaultConfig(), useWords: true })).toBe(false);
    expect(countMatchPlugin.halfWidth!({ ...countMatchDefaultConfig(), useWords: false })).toBe(true);
  });
});
