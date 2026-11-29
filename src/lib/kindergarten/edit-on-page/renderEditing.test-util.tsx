import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EditOnPageContext } from "./context";

/** Test helper: markup of `node` as the studio draws it for the selected activity. */
export function renderEditing(node: React.ReactNode, config: unknown = {}): string {
  return renderToStaticMarkup(
    <EditOnPageContext.Provider value={{ config, update: () => {}, instruction: "", setInstruction: () => {}, defaultInstruction: "x" }}>{node}</EditOnPageContext.Provider>,
  );
}
