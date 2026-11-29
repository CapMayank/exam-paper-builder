"use client";

/** Side panel of the custom activity in the worksheet studio: everything else is changed on the page. */
import { normalizeCustomConfig, type BlockSize, type CustomActivityConfig } from "../customActivity";
import { applyShape, SHAPES, setBlockSize, shapeOf, type ShapeId } from "../customShapes";
import { PictureChoice } from "../editor-kit";
import type { KindergartenEditorProps } from "../types";
import { Art } from "./_shared";

const box = <span className="inline-block h-4 w-4 rounded-sm border-2 border-dashed border-slate-500" />;
const line = <span className="inline-block w-6 border-b-2 border-slate-700" />;
const word = <span className="text-xs font-black">cat</span>;

const PREVIEW: Record<ShapeId, React.ReactNode> = {
  PICTURE_BOX: <span className="flex items-center gap-1"><Art id="apple" size={20} />{box}</span>,
  PICTURE_LINE: <span className="flex items-end gap-1"><Art id="apple" size={20} />{line}</span>,
  WORD_LINE: <span className="flex items-end gap-1">{word}{line}</span>,
  CIRCLE: <span className="flex items-center gap-1 text-xs font-black"><span className="rounded-full px-1 ring-2 ring-slate-700">cat</span>dog</span>,
  TICK_PICTURE: <span className="flex items-center gap-1"><Art id="apple" size={20} /><span className="inline-block h-3.5 w-3.5 border-2 border-slate-700" /></span>,
  TRACE: <span className="text-sm font-black tracking-widest text-slate-400">abc</span>,
  OWN_PICTURE: <span className="flex flex-col items-center gap-0.5"><span className="h-4 w-7 rounded-sm bg-slate-300" />{line}</span>,
  QUESTION_LINE: <span className="flex flex-col items-start gap-0.5"><span className="text-[10px] font-black">Q?</span>{line}</span>,
};

export function CustomPanel({ config: raw, onChange }: KindergartenEditorProps<CustomActivityConfig>) {
  const config = normalizeCustomConfig(raw);
  const shape = shapeOf(config);
  const size = (config.cells.flatMap((c) => c.blocks).find((b) => b.kind === "PICTURE" || b.kind === "TEXT") as { size?: BlockSize } | undefined)?.size ?? "M";
  return (
    <div className="space-y-5">
      <PictureChoice<ShapeId | "OWN">
        label="Item looks like"
        value={shape ?? "OWN"}
        options={[
          ...SHAPES.map((s) => ({ value: s.id, label: s.label, preview: PREVIEW[s.id] })),
          ...(shape ? [] : [{ value: "OWN" as const, label: "Your own shape", preview: <span className="text-lg">✎</span> }]),
        ]}
        onChange={(id) => id !== "OWN" && onChange(applyShape(config, id))}
      />
      <PictureChoice
        label="How many in a row"
        value={config.perRow}
        options={[1, 2, 3, 4].map((n) => ({
          value: n,
          label: String(n),
          preview: (
            <span className="flex gap-0.5">
              {Array.from({ length: n }).map((_, i) => (
                <span key={i} className="inline-block h-4 w-3 rounded-sm border-2 border-slate-500" />
              ))}
            </span>
          ),
        }))}
        onChange={(perRow) => onChange({ ...config, perRow })}
      />
      <PictureChoice<BlockSize>
        label="Size"
        value={size}
        options={[
          { value: "S", label: "Small", preview: <Art id="apple" size={16} /> },
          { value: "M", label: "Medium", preview: <Art id="apple" size={24} /> },
          { value: "L", label: "Large", preview: <Art id="apple" size={32} /> },
        ]}
        onChange={(s) => onChange(setBlockSize(config, s))}
      />
    </div>
  );
}
