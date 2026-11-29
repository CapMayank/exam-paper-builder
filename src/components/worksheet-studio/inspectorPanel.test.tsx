import { describe, expect, it } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { AnyActivityPlugin } from "@/lib/kindergarten/types";
import { ActivityInspector } from "./ActivityInspector";
import type { Activity } from "./types";

const base = { type: "X", shortLabel: "X", description: "d", renderEditor: () => <p>FULL-EDITOR</p> };
const render = (plugin: object) =>
  renderToStaticMarkup(
    <ActivityInspector
      activity={{ plugin: plugin as AnyActivityPlugin, item: {}, section: { marksEach: 2 } } as unknown as Activity}
      index={0}
      total={1}
      draft={{ text: "", config: {} }}
      onEdit={() => {}}
      onMarks={() => {}}
      onMove={() => {}}
      onDuplicate={() => {}}
      onRemove={() => {}}
      onClose={() => {}}
    />,
  );

describe("inspector panel", () => {
  it("shows renderPanel when the plugin has one", () => {
    const html = render({ ...base, renderPanel: () => <p>SHORT-PANEL</p> });
    expect(html).toContain("SHORT-PANEL");
    expect(html).not.toContain("FULL-EDITOR");
  });

  it("shows the full editor otherwise", () => {
    expect(render(base)).toContain("FULL-EDITOR");
  });
});
