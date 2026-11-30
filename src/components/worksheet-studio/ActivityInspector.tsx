"use client";

import { ArrowDown, ArrowUp, Copy, Trash2, X } from "lucide-react";
import { EditorPreviewContext } from "@/lib/kindergarten/activities/_shared";
import { ChoiceChips, NumberStepper } from "@/lib/kindergarten/editor-kit";
import type { ActivityWidth } from "@/lib/kindergarten/types";
import type { Draft } from "./useActivityDrafts";
import type { Activity } from "./types";

const WIDTH_OPTIONS: { value: ActivityWidth; label: string }[] = [
  { value: "AUTO", label: "Auto" },
  { value: "HALF", label: "Half page" },
  { value: "FULL", label: "Full page" },
];

function currentWidth(config: unknown): ActivityWidth {
  const w = config && typeof config === "object" && !Array.isArray(config) ? (config as { width?: unknown }).width : undefined;
  return w === "HALF" || w === "FULL" ? w : "AUTO";
}

function withWidth(config: unknown, width: ActivityWidth): Record<string, unknown> {
  const base = config && typeof config === "object" && !Array.isArray(config) ? (config as Record<string, unknown>) : {};
  if (width === "AUTO") {
    const { width: _removed, ...rest } = base;
    void _removed;
    return rest;
  }
  return { ...base, width };
}

export function ActivityInspector({
  activity,
  index,
  total,
  draft,
  onEdit,
  onMarks,
  onMove,
  onDuplicate,
  onRemove,
  onClose,
  extra,
}: {
  activity: Activity | null;
  index: number;
  total: number;
  draft: Draft | null;
  onEdit: (patch: Partial<Draft>) => void;
  onMarks: (n: number) => void;
  onMove: (dir: "up" | "down") => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onClose: () => void;
  /** More actions under the editor, e.g. a custom activity's "Save to library". */
  extra?: React.ReactNode;
}) {
  if (!activity || !draft) return null;

  // activities edited on the page have a short panel; the rest keep their full editor
  const Editor = activity.plugin.renderPanel ?? activity.plugin.renderEditor;

  return (
    <div className="flex max-h-[55vh] flex-col rounded-t-3xl border border-slate-200 bg-white shadow-[0_-8px_30px_rgba(15,23,42,0.15)] xl:max-h-[calc(100vh-7rem)] xl:rounded-2xl xl:shadow-sm">
      <span className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-300 xl:hidden" aria-hidden />
      <div className="flex items-start gap-2 border-b border-slate-100 px-4 py-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-slate-900">{activity.plugin.shortLabel}</h2>
          <p className="text-[11px] leading-snug text-slate-500">{activity.plugin.description}</p>
        </div>
        <button type="button" aria-label="Close editor" onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
          <X size={16} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {/* the page is the preview; the editor's own copy would be a second one */}
        <EditorPreviewContext.Provider value={false}>
          <Editor
            config={draft.config}
            onChange={(config: Draft["config"]) => onEdit({ config })}
            instructionText={draft.text}
            onInstructionChange={(text: string) => onEdit({ text })}
          />
        </EditorPreviewContext.Provider>
      </div>

      <div className="space-y-2.5 border-t border-slate-100 px-4 py-3">
        {extra}
        <NumberStepper label="Marks" value={activity.section.marksEach} min={1} max={20} onChange={onMarks} />
        <ChoiceChips<ActivityWidth>
          label="Width"
          value={currentWidth(draft.config)}
          options={WIDTH_OPTIONS}
          onChange={(w) => onEdit({ config: withWidth(draft.config, w) })}
        />
        <div className="flex items-center gap-1.5">
          <button type="button" className="btn btn-sm" disabled={index === 0} onClick={() => onMove("up")}>
            <ArrowUp size={13} /> Up
          </button>
          <button type="button" className="btn btn-sm" disabled={index === total - 1} onClick={() => onMove("down")}>
            <ArrowDown size={13} /> Down
          </button>
          <button type="button" className="btn btn-sm" onClick={onDuplicate} title="Add a copy right below">
            <Copy size={13} /> Copy
          </button>
          <button type="button" className="btn btn-sm ml-auto text-red-600" onClick={onRemove}>
            <Trash2 size={13} /> Remove
          </button>
        </div>
      </div>
    </div>
  );
}
