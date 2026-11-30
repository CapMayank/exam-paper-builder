import { afterEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

type Sel = (item: unknown) => void;
let select: Sel = () => {};
vi.mock("../components/ClipartPickerModal", () => ({
  ClipartPickerModal: ({ onSelect }: { onSelect: Sel }) => {
    select = onSelect;
    return null;
  },
}));

import { PictureChip, PicturePicker } from "./index";
import { Art, PictureArt } from "../activities/_shared";

afterEach(() => vi.restoreAllMocks());

describe("picture pickers accept uploads", () => {
  it("PictureChip passes the upload url to onPick", () => {
    const onPick = vi.fn();
    renderToStaticMarkup(<PictureChip onPick={onPick} />);
    select({ customUrl: "/api/uploads/a.png", name: "a" });
    expect(onPick).toHaveBeenCalledWith("/api/uploads/a.png");
  });

  it("PicturePicker passes the upload url to onChange", () => {
    const onChange = vi.fn();
    renderToStaticMarkup(<PicturePicker label="Pic" onChange={onChange} />);
    select({ customUrl: "/api/uploads/a.png", name: "a" });
    expect(onChange).toHaveBeenCalledWith("/api/uploads/a.png");
  });

  it("still passes a clipart id", () => {
    const onPick = vi.fn();
    renderToStaticMarkup(<PictureChip onPick={onPick} />);
    select({ id: "apple", name: "Apple" });
    expect(onPick).toHaveBeenCalledWith("apple");
  });

  it("shows a chosen upload instead of the empty-picture icon", () => {
    const html = renderToStaticMarkup(<PictureChip clipartId="/api/uploads/a.png" onPick={() => {}} />);
    expect(html).toContain('src="/api/uploads/a.png"');
  });
});

describe("Art with an upload", () => {
  it("renders the image inside a fixed 40x40 box", () => {
    const html = renderToStaticMarkup(<Art id="/api/uploads/a.png" size={40} />);
    expect(html).toMatch(/<span[^>]*style="width:40px;height:40px"[^>]*><img [^>]*src="\/api\/uploads\/a\.png"/);
    expect(html).toContain("object-contain");
  });

  it("marks the picture failed on error, then keeps the box but drops the image", () => {
    const setFailed = vi.fn();
    const useState = vi.spyOn(React, "useState");
    useState.mockReturnValue([undefined, setFailed] as never);
    const box = PictureArt({ id: "/api/uploads/a.png", size: 40 }) as React.ReactElement<{ children: React.ReactElement<{ onError: () => void }> }>;
    box.props.children.props.onError();
    expect(setFailed).toHaveBeenCalledWith("/api/uploads/a.png");

    useState.mockReturnValue(["/api/uploads/a.png", setFailed] as never);
    const html = renderToStaticMarkup(PictureArt({ id: "/api/uploads/a.png", size: 40 }));
    expect(html).toContain("width:40px;height:40px");
    expect(html).not.toContain("<img");
    expect(html).not.toMatch(/error/i);

    // Swapping to a different upload after the first one failed shows the new one.
    const swapped = renderToStaticMarkup(PictureArt({ id: "/api/uploads/b.png", size: 40 }));
    expect(swapped).toContain('src="/api/uploads/b.png"');
  });
});
