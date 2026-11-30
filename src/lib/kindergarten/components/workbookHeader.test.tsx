import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WorkbookHeader } from "./WorkbookHeader";

describe("worksheet header", () => {
  it("has no rating or teacher's remarks", () => {
    const html = renderToStaticMarkup(<WorkbookHeader totalMarks={50} />);
    expect(html).not.toMatch(/Rating|Remarks|Excellent/);
  });

  it("has marks out of the total and a signature", () => {
    const html = renderToStaticMarkup(<WorkbookHeader totalMarks={50} />);
    expect(html).toContain("Marks:");
    expect(html).toContain("/ 50");
    expect(html).toContain("Signature:");
    for (const f of ["Student Name:", "Sec:", "Roll No:"]) expect(html).toContain(f);
  });

  it("leaves the total out when there is none", () => {
    const html = renderToStaticMarkup(<WorkbookHeader totalMarks={0} />);
    expect(html).toContain("Marks:");
    expect(html).not.toContain("/ 0");
  });
});
