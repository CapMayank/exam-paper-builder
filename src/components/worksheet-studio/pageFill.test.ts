import { WORKSHEET_MIN_SCALE } from "@/lib/kindergarten/minScale";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageFillMeter } from "./WorksheetCanvas";
import { pageFill } from "./pageFill";

// The print area of an A4 page is 182 x 267 mm (14 mm margins).
const WIDTH = 700;
const PAGE = WIDTH * (267 / 182);

describe("pageFill", () => {
  it("measures items that fit within 2 pages at full size as 'fits' with scale 1", () => {
    const r = pageFill(
      [
        { heightPx: 0.4 * PAGE, min: 0.65, half: false },
        { heightPx: 0.5 * PAGE, min: 0.85, half: false },
      ],
      0.15 * PAGE,
      WIDTH,
    );
    expect(r).toEqual({ pages: 1.05, level: "fits", scale: 1 });

    const exact = pageFill(
      [
        { heightPx: 0.9 * PAGE, min: 0.65, half: false },
        { heightPx: 0.9 * PAGE, min: 0.85, half: false },
      ],
      0.2 * PAGE,
      WIDTH,
    );
    expect(exact).toEqual({ pages: 2, level: "fits", scale: 1 });
  });

  it("picks the largest fit-level zoom where items fit 2 pages above their floors ('shrinks')", () => {
    // 0.2 + 2.2 * z <= 2  =>  z <= 0.818...  => largest level in WORKSHEET_FIT_LEVELS is 0.80
    const r = pageFill([{ heightPx: 2.2 * PAGE, min: 0.65, half: false }], 0.2 * PAGE, WIDTH);
    expect(r).toEqual({ pages: 2.4, level: "shrinks", scale: 0.8 });
  });

  it("never shrinks an activity below its own min floor and never uses 'tiny'", () => {
    // Item 1 floors at 0.85, item 2 at 0.65:
    // z=0.80 -> 0.2 + 1.0*0.85 + 1.2*0.80 = 2.01 > 2
    // z=0.76 -> 0.2 + 1.0*0.85 + 1.2*0.76 = 1.962 <= 2
    const mixed = pageFill(
      [
        { heightPx: 1.0 * PAGE, min: 0.85, half: false },
        { heightPx: 1.2 * PAGE, min: 0.65, half: false },
      ],
      0.2 * PAGE,
      WIDTH,
    );
    expect(mixed).toEqual({ pages: 2.4, level: "shrinks", scale: 0.76 });

    // Even a 2.9-page worksheet reports "shrinks" (never "tiny") when floors allow fitting
    // z=0.68 -> 0.2 + 2.7*0.68 = 2.036 > 2; z=0.64 -> item clamps to 0.65 => 0.2 + 2.7*0.65 = 1.955 <= 2
    const longButFits = pageFill([{ heightPx: 2.7 * PAGE, min: 0.65, half: false }], 0.2 * PAGE, WIDTH);
    expect(longButFits).toEqual({ pages: 2.9, level: "shrinks", scale: 0.64 });
  });

  it("reports 'overflow' with the smallest zoom when even every item at its floor exceeds 2 pages", () => {
    // High floor (0.85) prevents fitting: 0.2 + 2.2 * 0.85 = 2.07 > 2
    const highFloor = pageFill([{ heightPx: 2.2 * PAGE, min: 0.85, half: false }], 0.2 * PAGE, WIDTH);
    expect(highFloor).toEqual({ pages: 2.4, level: "overflow", scale: 0.4 });

    // Long worksheet overflowing even at 0.40
    const veryLong = pageFill([{ heightPx: 5 * PAGE, min: 0.4, half: false }], 0.2 * PAGE, WIDTH);
    expect(veryLong).toEqual({ pages: 5.2, level: "overflow", scale: 0.4 });
  });

  it("never scales the header at any fit level", () => {
    // If header scaled at 0.65: (1.0 + 1.6) * 0.65 = 1.69 <= 2 (would falsely shrink).
    // With unscaled header: 1.0 + 1.6 * 0.65 = 2.04 > 2 => overflow.
    const overflowBecauseHeaderUnscaled = pageFill([{ heightPx: 1.6 * PAGE, min: 0.65, half: false }], 1.0 * PAGE, WIDTH);
    expect(overflowBecauseHeaderUnscaled).toEqual({ pages: 2.6, level: "overflow", scale: 0.4 });

    // If header scaled: 2.2 * 0.88 = 1.936 <= 2 (would pick 0.88).
    // With unscaled header: at 0.88 -> 0.6 + 1.6*0.88 = 2.008 > 2; at 0.84 -> 0.6 + 1.6*0.84 = 1.944 <= 2.
    const shrinksBecauseHeaderUnscaled = pageFill([{ heightPx: 1.6 * PAGE, min: 0.65, half: false }], 0.6 * PAGE, WIDTH);
    expect(shrinksBecauseHeaderUnscaled).toEqual({ pages: 2.2, level: "shrinks", scale: 0.84 });
  });

  it("pairs consecutive half-width items using max(h1*z1, h2*z2) and leaves unpaired ones on full rows", () => {
    // Two consecutive half-width items share a row of height max(1.5, 1.5) = 1.5 pages -> fits at full size
    const pairedFits = pageFill(
      [
        { heightPx: 1.5 * PAGE, min: 0.65, half: true },
        { heightPx: 1.5 * PAGE, min: 0.65, half: true },
      ],
      0,
      WIDTH,
    );
    expect(pairedFits).toEqual({ pages: 1.5, level: "fits", scale: 1 });

    // Half pair with different floors (0.90 vs 0.65):
    // full = 1.25 + max(1.1, 1.1) = 2.35
    // z=0.84: 1.25*0.84 + max(1.1*0.90, 1.1*0.84) = 1.05 + 0.99 = 2.04 > 2
    // z=0.80: 1.25*0.80 + max(1.1*0.90, 1.1*0.80) = 1.00 + 0.99 = 1.99 <= 2
    const mixedPair = pageFill(
      [
        { heightPx: 1.25 * PAGE, min: 0.65, half: false },
        { heightPx: 1.1 * PAGE, min: 0.9, half: true },
        { heightPx: 1.1 * PAGE, min: 0.65, half: true },
      ],
      0,
      WIDTH,
    );
    expect(mixedPair).toEqual({ pages: 2.35, level: "shrinks", scale: 0.8 });

    // Non-consecutive half items (separated by a full-width item) do not pair
    const separated = pageFill(
      [
        { heightPx: 0.8 * PAGE, min: 0.65, half: true },
        { heightPx: 0.6 * PAGE, min: 0.65, half: false },
        { heightPx: 0.8 * PAGE, min: 0.65, half: true },
      ],
      0,
      WIDTH,
    );
    expect(separated).toEqual({ pages: 2.2, level: "shrinks", scale: 0.88 });

    // Three consecutive half items: balanced 2-column split puts [0.7, 0.5] left (1.2) and [0.8] right (0.8) -> 1.2
    const threeHalves = pageFill(
      [
        { heightPx: 0.7 * PAGE, min: 0.65, half: true },
        { heightPx: 0.5 * PAGE, min: 0.65, half: true },
        { heightPx: 0.8 * PAGE, min: 0.65, half: true },
      ],
      0,
      WIDTH,
    );
    expect(threeHalves).toEqual({ pages: 1.2, level: "fits", scale: 1 });

    // Four-item uneven half-width runs use 2-column balanced split (matching Studio & Print), not pairwise [0,1],[2,3]
    // [0.6, 0.6, 0.9, 0.9] + 0.2 header: pairwise underestimated 1.7, balanced 2+2 is max(1.2, 1.8) + 0.2 = 2
    const fourHalvesBalancedTwoTwo = pageFill(
      [
        { heightPx: 0.6 * PAGE, min: 0.65, half: true },
        { heightPx: 0.6 * PAGE, min: 0.65, half: true },
        { heightPx: 0.9 * PAGE, min: 0.65, half: true },
        { heightPx: 0.9 * PAGE, min: 0.65, half: true },
      ],
      0.2 * PAGE,
      WIDTH,
    );
    expect(fourHalvesBalancedTwoTwo).toEqual({ pages: 2, level: "fits", scale: 1 });

    // [0.5, 0.5, 1.1, 1.1] + 0.2 header: pairwise underestimated 1.8 ("fits"), balanced 3+1 is max(2.1, 1.1) + 0.2 = 2.3 ("shrinks")
    const fourHalvesUneven = pageFill(
      [
        { heightPx: 0.5 * PAGE, min: 0.65, half: true },
        { heightPx: 0.5 * PAGE, min: 0.65, half: true },
        { heightPx: 1.1 * PAGE, min: 0.65, half: true },
        { heightPx: 1.1 * PAGE, min: 0.65, half: true },
      ],
      0.2 * PAGE,
      WIDTH,
    );
    expect(fourHalvesUneven).toEqual({ pages: 2.3, level: "shrinks", scale: 0.84 });

    // Re-balances half-width column split at each zoom when items have different min floors:
    // At z=1: [0.25, 0.25, 0.25, 0.6] splits 3+1 -> 0.75 + 1.35 = 2.10; keeping 3+1 at floors would stay 2.0625 (false overflow).
    // At z=0.68: [0.2375, 0.2375, 0.2375, 0.408] re-splits 2+2 -> max(0.475, 0.6455) + 1.35 = 1.9955 <= 2.
    const rebalancedAtZoom = pageFill(
      [
        { heightPx: 0.25 * PAGE, min: 0.95, half: true },
        { heightPx: 0.25 * PAGE, min: 0.95, half: true },
        { heightPx: 0.25 * PAGE, min: 0.95, half: true },
        { heightPx: 0.6 * PAGE, min: 0.65, half: true },
      ],
      1.35 * PAGE,
      WIDTH,
    );
    expect(rebalancedAtZoom).toEqual({ pages: 2.1, level: "shrinks", scale: 0.68 });
  });

  it("handles empty items, unmeasured width, zero header, and zero-height items", () => {
    expect(pageFill([], 150, WIDTH)).toEqual({ pages: 0, level: "fits", scale: 1 });
    expect(pageFill([{ heightPx: 500, min: 0.65, half: false }], 150, 0)).toEqual({ pages: 0, level: "fits", scale: 1 });
    expect(pageFill([{ heightPx: 0, min: 0.65, half: false }], 150, WIDTH)).toEqual({ pages: 0, level: "fits", scale: 1 });
    expect(pageFill([{ heightPx: 1.5 * PAGE, min: 0.65, half: false }], 0, WIDTH)).toEqual({
      pages: 1.5,
      level: "fits",
      scale: 1,
    });
  });
});

describe("PageFillMeter", () => {
  it("renders expected messages for fits, shrinks, and overflow without any tiny warning", () => {
    const fitsHtml = renderToStaticMarkup(React.createElement(PageFillMeter, { pages: 1.4, level: "fits" }));
    expect(fitsHtml).toContain("About 1.4 of 2 pages (front &amp; back) – prints at full size");

    const shrinksHtml = renderToStaticMarkup(React.createElement(PageFillMeter, { pages: 2.5, level: "shrinks" }));
    expect(shrinksHtml).toContain("Needs about 2.5 pages – activities shrink to fit one sheet; the header stays full size");
    expect(shrinksHtml).not.toContain("little hands");

    const overflowHtml = renderToStaticMarkup(React.createElement(PageFillMeter, { pages: 3.4, level: "overflow" }));
    expect(overflowHtml).toContain("Needs about 3.4 pages – too much for one sheet even at the smallest size");
    expect(overflowHtml).toContain("This would run onto a third page.");
  });
  it("with the shared floor, a worksheet of old high-floor activities now shrinks below 0.8 to fit", () => {
    // before, a 0.8 floor stopped this at 0.8 and it ran onto a third page
    const r = pageFill(
      [
        { heightPx: 1.3 * PAGE, min: WORKSHEET_MIN_SCALE, half: false },
        { heightPx: 1.3 * PAGE, min: WORKSHEET_MIN_SCALE, half: false },
      ],
      0.2 * PAGE,
      WIDTH,
    );
    expect(r.level).toBe("shrinks");
    expect(r.scale).toBeLessThan(0.8);
  });

  it("with the shared floor, a worksheet that fits stays full size", () => {
    expect(pageFill([{ heightPx: 1.5 * PAGE, min: WORKSHEET_MIN_SCALE, half: false }], 0.2 * PAGE, WIDTH)).toMatchObject({ level: "fits", scale: 1 });
  });
});
