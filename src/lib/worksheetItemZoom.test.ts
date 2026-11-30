import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildBlocks, Page, PaperSheets, sliceBlock } from "@/components/PaperSheets";
import { colourDefaultConfig } from "@/lib/kindergarten/activities/colourPicture";
import { circleNumberDefaultConfig } from "@/lib/kindergarten/activities/circleNumber";
import { pictureMatchDefaultConfig } from "@/lib/kindergarten/activities/pictureMatch";
import { traceWriteDefaultConfig } from "@/lib/kindergarten/activities/traceWrite";
import { WORKSHEET_MODE } from "@/lib/constants";
import type { PaperData, PaperItem } from "@/lib/types";
import {
  allAtFloor,
  describeFit,
  FIT_LEVELS,
  getFit,
  nextFitLevel,
  WORKSHEET_FIT_LEVELS,
  WORKSHEET_MAX_PAGES,
  worksheetItemZoom,
} from "./printFit";

function makeItem(id: string, position: number, type: string, config: unknown, sectionId = "sec_ws"): PaperItem {
  return {
    id,
    sectionId,
    position,
    question: {
      id: `q_${id}`,
      bookId: "book_ws",
      chapterId: "ch_ws",
      type,
      text: "",
      options: [JSON.stringify(config)],
      answer: "",
      difficulty: "EASY",
      marks: 2,
      imagePath: null,
      spaceMm: 0,
      showGrid: false,
      createdAt: "2026-11-30T00:00:00.000Z",
      subparts: [],
    },
    orQuestion: null,
  };
}

function makePaper(opts: { worksheet: boolean; layout?: string }): PaperData {
  const colourHalf = { ...colourDefaultConfig(), items: colourDefaultConfig().items.slice(0, 2) };
  const items: PaperItem[] = [
    makeItem("ws_trace", 0, "KDG_TRACE_WRITE", traceWriteDefaultConfig()),
    makeItem("ws_match", 1, "KDG_PICTURE_MATCH", pictureMatchDefaultConfig()),
    makeItem("ws_colour", 2, "KDG_COLOUR", colourHalf),
    makeItem("ws_circle", 3, "KDG_CIRCLE_NUMBER", circleNumberDefaultConfig()),
  ];
  return {
    id: "paper_ws_test",
    title: "Test Worksheet",
    examType: "UNIT_TEST",
    layout: opts.layout ?? "PAGE",
    schoolName: "Test Nursery School",
    examDate: "2026-11-30",
    paperSet: "",
    subjectCode: "",
    language: "en",
    generalInstructions: "",
    status: "DRAFT",
    academicSession: "2026–27",
    schoolLogo: "NONE",
    logoPath: null,
    printDensity: "STANDARD",
    twoColumn: false,
    targetPages: 2,
    numberingStyle: "CONTINUOUS",
    marksStyle: "RIGHT_COLUMN",
    showCandidateDetails: true,
    showSignatures: false,
    blueprint: {
      id: "bp_ws",
      name: "Test Worksheet Blueprint",
      bookId: "book_ws",
      academicSession: "2026–27",
      examType: "UNIT_TEST",
      durationMin: 60,
      subjectCode: "",
      language: "en",
      curriculumMode: opts.worksheet ? WORKSHEET_MODE : undefined,
      book: {
        id: "book_ws",
        title: "Nursery English",
        subject: "English",
        className: "Nursery",
      },
      chapters: [],
      sections: [
        {
          id: "sec_ws",
          position: 0,
          title: "Activities",
          instructions: "",
          type: "KDG_TRACE_WRITE",
          count: items.length,
          marksEach: 2,
        },
      ],
      _count: { papers: 1 },
    },
    items,
    progress: {
      totalMarks: items.length * 2,
      usedMarks: items.length * 2,
      complete: true,
      chapters: [],
      sections: [{ id: "sec_ws", needed: items.length, filled: items.length }],
    },
  };
}

function itemTag(html: string, id: string): string {
  const match = html.match(new RegExp(`<div[^>]*data-ws-item="${id}"[^>]*>`));
  expect(match, `missing [data-ws-item="${id}"]`).not.toBeNull();
  return match![0];
}

describe("worksheetItemZoom", () => {
  it("clamps fitZoom to minScale and rounds to 2 decimals", () => {
    expect(worksheetItemZoom(0.6, 0.85)).toBe(0.85);
    expect(worksheetItemZoom(0.9, 0.65)).toBe(0.9);
    expect(worksheetItemZoom(1, 0.65)).toBe(1);
    expect(worksheetItemZoom(0.756, 0.65)).toBe(0.76);
    expect(worksheetItemZoom(0.6, 0.654)).toBe(0.65);
    expect(worksheetItemZoom(1 - 3 * 0.04, 0.65)).toBe(0.88);
  });
});

describe("allAtFloor", () => {
  it("returns true when fitZoom is at or below the smallest floor, and false on empty arrays", () => {
    expect(allAtFloor(0.6, [0.65, 0.85])).toBe(true);
    expect(allAtFloor(0.65, [0.65, 0.85])).toBe(true);
    expect(allAtFloor(0.7, [0.65, 0.85])).toBe(false);
    expect(allAtFloor(0.4, [])).toBe(false);
    expect(allAtFloor(1, [])).toBe(false);
  });

  it("stops the simulated worksheet fit loop once all items reach their floors and preserves overflow status", () => {
    const floors = [0.85, 0.8];
    const simulatedPages = 3; // overflows WORKSHEET_MAX_PAGES (2) at every level
    let level = 0;
    while (true) {
      const fit = getFit(level, WORKSHEET_FIT_LEVELS);
      const next = allAtFloor(fit.zoom, floors)
        ? null
        : nextFitLevel(level, simulatedPages, WORKSHEET_MAX_PAGES, WORKSHEET_FIT_LEVELS.length - 1);
      if (next === null) break;
      level = next;
    }
    // level 5 has zoom = 0.80, matching min(0.85, 0.80)
    expect(level).toBe(5);
    expect(describeFit(level, simulatedPages, WORKSHEET_MAX_PAGES, WORKSHEET_FIT_LEVELS)).toEqual({
      level: 5,
      pages: 3,
      maxPages: 2,
      tightened: true,
      overLimit: true,
      scale: 0.8,
    });
  });
});

describe("worksheet print per-item zoom rendering", () => {
  it("emits no zoom style anywhere at level 0 while tagging each activity with data-ws-min", () => {
    const paper = makePaper({ worksheet: true });
    const html = renderToStaticMarkup(createElement(PaperSheets, { paper, view: "reading" }));

    expect(html).not.toMatch(/zoom\s*:/);
    expect(html).toContain('style="width:182mm"');
    expect(itemTag(html, "ws_trace")).toContain('data-ws-min="0.85"');
    expect(itemTag(html, "ws_match")).toContain('data-ws-min="0.65"');
    expect(itemTag(html, "ws_colour")).toContain('data-ws-min="0.8"');
    expect(itemTag(html, "ws_colour")).toContain('data-ws-half="1"');
    expect(itemTag(html, "ws_circle")).toContain('data-ws-min="0.65"');
    expect(itemTag(html, "ws_circle")).toContain('data-ws-half="1"');
  });

  it("applies per-item zoom clamped to minScale while keeping the header and sheet wrapper unzoomed", () => {
    const paper = makePaper({ worksheet: true });
    // level 8 => fit.zoom = 0.68
    const fit = getFit(8, WORKSHEET_FIT_LEVELS);
    expect(fit.zoom).toBe(0.68);
    const blocks = buildBlocks(paper, false, false, false, fit);
    const html = renderToStaticMarkup(
      createElement(Page, { n: 1, total: 2, blocks, zoom: 1, fit: undefined }),
    );

    // Header (kdg-header) and sheet wrapper are unzoomed: no zoom anywhere before the first [data-ws-item] tag opens
    const firstItemAt = html.indexOf("data-ws-item=");
    expect(firstItemAt).toBeGreaterThan(0);
    const beforeFirstItemTag = html.slice(0, html.lastIndexOf("<div", firstItemAt));
    expect(beforeFirstItemTag).not.toMatch(/zoom\s*:/);
    expect(html).not.toContain(`${182 / (fit.layoutZoom ?? fit.zoom)}mm`);

    // Each activity gets max(0.68, minScale)
    expect(itemTag(html, "ws_trace")).toMatch(/zoom:\s*0\.85/);
    expect(itemTag(html, "ws_match")).toMatch(/zoom:\s*0\.68/);
    // Half-width pair with different floors (0.8 vs 0.65) zooms each item independently inside 2-column grid
    expect(itemTag(html, "ws_colour")).toMatch(/zoom:\s*0\.8/);
    expect(itemTag(html, "ws_circle")).toMatch(/zoom:\s*0\.68/);
    expect(html).toContain("grid-template-columns:minmax(0, 1fr) minmax(0, 1fr)");
  });

  it("sliceBlock divides by 1 for worksheets and by fit.zoom for booklets", () => {
    const sample = { key: "b1", keepWithNext: false, node: createElement("div", null, "body") };
    const slice = { i: 0, from: 100, to: 300 };

    const wsSliced = sliceBlock(sample, slice, 1, "en", false);
    const wsHtml = renderToStaticMarkup(createElement("div", null, wsSliced!.render!({ isContinuation: false })));
    expect(wsHtml).toContain("height:200px");
    expect(wsHtml).toContain("margin-top:-100px");

    const bookletSliced = sliceBlock(sample, slice, 0.8, "en", true);
    const bookletHtml = renderToStaticMarkup(createElement("div", null, bookletSliced!.render!({ isContinuation: false })));
    expect(bookletHtml).toContain("height:250px");
    expect(bookletHtml).toContain("margin-top:-125px");
  });

  it("leaves non-worksheet pre-primary booklet papers on whole-page zoom without data-ws-min", () => {
    const paper = makePaper({ worksheet: false, layout: "BOOKLET_A4" });
    const fit = getFit(2, FIT_LEVELS); // zoom = 0.97
    const blocks = buildBlocks(paper, false, true, false, fit);
    const html = renderToStaticMarkup(
      createElement(Page, { n: 1, total: 2, blocks, isA5: true, zoom: fit.zoom, fit }),
    );

    expect(html).toContain(`zoom:${fit.zoom}`);
    expect(itemTag(html, "ws_trace")).not.toContain("data-ws-min");
    expect(itemTag(html, "ws_trace")).not.toMatch(/zoom\s*:/);
    expect(itemTag(html, "ws_match")).not.toContain("data-ws-min");
    expect(itemTag(html, "ws_match")).not.toMatch(/zoom\s*:/);
  });

  it("balances half-width column runs using per-item scaled heights at the active fit level", () => {
    const colourHalf = { ...colourDefaultConfig(), items: colourDefaultConfig().items.slice(0, 2) };
    const paper = makePaper({ worksheet: true });
    paper.items = [
      makeItem("h1", 0, "KDG_COLOUR", colourHalf), // minScale 0.8
      makeItem("h2", 1, "KDG_COLOUR", colourHalf), // minScale 0.8
      makeItem("h3", 2, "KDG_COLOUR", colourHalf), // minScale 0.8
      makeItem("h4", 3, "KDG_CIRCLE_NUMBER", circleNumberDefaultConfig()), // minScale 0.65
    ];
    const activityHeights = { h1: 100, h2: 100, h3: 100, h4: 200 };

    // At level 0 (zoom 1): [100, 100, 100, 200] tie-breaks splitColumns to k=3 (h1,h2,h3 left; h4 right)
    const html0 = renderToStaticMarkup(
      createElement(Page, { n: 1, total: 1, blocks: buildBlocks(paper, false, false, false, getFit(0, WORKSHEET_FIT_LEVELS), activityHeights) }),
    );
    expect(html0.indexOf('data-ws-item="h3"')).toBeLessThan(html0.indexOf('data-ws-item="h4"'));

    // At level 9 (fit.zoom = 0.64): scaled [80, 80, 80, 128] splits k=2 (160 vs 208), moving h3 into the right column
    const blocks9 = buildBlocks(paper, false, false, false, getFit(9, WORKSHEET_FIT_LEVELS), activityHeights);
    const html9 = renderToStaticMarkup(createElement(Page, { n: 1, total: 1, blocks: blocks9 }));
    const gridBody = html9.slice(html9.indexOf("grid-template-columns"));
    // Two column wrappers inside the grid: first column contains h1,h2; second column contains h3,h4
    const secondColAt = gridBody.indexOf('data-ws-item="h3"');
    const colStartBeforeH3 = gridBody.lastIndexOf("<div style=\"min-width:0\">", secondColAt);
    const colStartBeforeH1 = gridBody.indexOf("<div style=\"min-width:0\">");
    expect(colStartBeforeH3).toBeGreaterThan(colStartBeforeH1);
    expect(gridBody.slice(colStartBeforeH1, colStartBeforeH3)).not.toContain('data-ws-item="h3"');
    expect(gridBody.slice(colStartBeforeH3)).toContain('data-ws-item="h4"');
  });
});
