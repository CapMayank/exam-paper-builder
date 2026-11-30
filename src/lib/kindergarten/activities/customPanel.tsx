"use client";

/** Side panel of the custom activity in the worksheet studio: everything else is changed on the page. */
import { useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { normalizeCustomConfig, type BlockSize, type CustomActivityConfig, type ItemLabels } from "../customActivity";
import { applyShape, SHAPE_GROUPS, SHAPES, setBlockSize, shapeOf, type ShapeId } from "../customShapes";
import { HideInstructionContext, PictureChoice, ToggleRow } from "../editor-kit";
import { getKindergartenActivity } from "../registry";
import { embeddedConfig } from "../customEmbed";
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
  NUMBER_BOXES: <span className="flex items-center gap-1"><span className="text-sm font-black">2</span>{box}{box}</span>,
  BEFORE_AFTER: <span className="flex items-center gap-1">{box}<span className="text-sm font-black">5</span>{box}</span>,
  COUNT_WRITE: <span className="flex items-center gap-0.5"><Art id="apple" size={12} /><Art id="apple" size={12} /><Art id="apple" size={12} />{box}</span>,
  PICTURE_SUM: <span className="flex items-center gap-0.5 text-[10px] font-black"><Art id="apple" size={11} /><Art id="apple" size={11} />+<Art id="apple" size={11} />={box}</span>,
  NUMBER_DRAW: <span className="flex items-center gap-1"><span className="text-sm font-black">3</span><span className="inline-block h-6 w-8 rounded-sm border-2 border-dashed border-slate-500" /></span>,
  PICTURE_CIRCLE_WORD: <span className="flex items-center gap-1 text-[10px] font-black"><Art id="cat" size={16} /><span className="rounded-full px-0.5 ring-1 ring-slate-700">cat</span>cot</span>,
  TRACE_WRITE: <span className="flex flex-col items-start gap-0.5"><span className="text-xs font-black tracking-widest text-slate-400">abc</span>{line}</span>,
  LETTER_WORDS: <span className="flex items-end gap-1"><span className="text-sm font-black">M</span>{line}</span>,
  WORD_DRAW: <span className="flex items-center gap-1"><span className="text-[10px] font-black">ball</span><span className="inline-block h-6 w-8 rounded-sm border-2 border-dashed border-slate-500" /></span>,
  YES_NO: <span className="flex items-center gap-1 text-[9px] font-black"><Art id="elephant" size={16} />☐Y ☐N</span>,
  ODD_ONE_OUT: <span className="flex items-center gap-0.5"><Art id="apple" size={12} /><Art id="mango" size={12} /><Art id="car" size={12} /></span>,
};

/** Where an embedded activity sits in the custom one. */
export type BlockAt = { cell: number; block: number };

const embeddedAt = (config: CustomActivityConfig, at: BlockAt) => {
  const b = config.cells[at.cell]?.blocks[at.block];
  return b?.kind === "ACTIVITY" ? b : undefined;
};

/** An embedded activity picked for editing, with the line-up of blocks it was picked in. */
export type Selection = { at: BlockAt; layout: string };

/** Every item's blocks in order (kinds, and the activity type of each embedded one). */
export const layoutOf = (config: CustomActivityConfig) =>
  config.cells.map((cell) => cell.blocks.map((b) => (b.kind === "ACTIVITY" ? `ACTIVITY:${b.type}` : b.kind)).join(",")).join("|");

/**
 * Where the picked activity still is: none once an item or piece was added, removed or moved, as the position
 * might then hold another block. Editing the activity itself keeps it picked.
 */
export function selectedBlock(config: CustomActivityConfig, selection: Selection | null): BlockAt | null {
  if (!selection || selection.layout !== layoutOf(config) || !embeddedAt(config, selection.at)) return null;
  return selection.at;
}

/** The panel of one embedded activity: its own side panel (or editor), without an instruction, which it doesn't print. */
export function EmbeddedBlockPanel({ config, at, onChange, onBack }: { config: CustomActivityConfig; at: BlockAt; onChange: (c: CustomActivityConfig) => void; onBack: () => void }) {
  const block = embeddedAt(config, at);
  const plugin = block && getKindergartenActivity(block.type);
  if (!block || !plugin) return null;
  const Editor = plugin.renderPanel ?? plugin.renderEditor;
  const setConfig = (next: unknown) =>
    onChange({
      ...config,
      cells: config.cells.map((cell, ci) => (ci === at.cell ? { blocks: cell.blocks.map((b, bi) => (bi === at.block ? { ...block, config: next } : b)) } : cell)),
    });
  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
        <ArrowLeft size={13} /> Back to custom activity
      </button>
      <span className="block text-sm font-bold text-slate-800">{plugin.shortLabel}</span>
      <HideInstructionContext.Provider value={true}>
        <Editor config={embeddedConfig(block)} onChange={setConfig} instructionText="" onInstructionChange={() => {}} />
      </HideInstructionContext.Provider>
    </div>
  );
}

export function CustomPanel(props: KindergartenEditorProps<CustomActivityConfig>) {
  // the embedded activity being edited here; kept in the panel, as the studio selects whole activities only
  const [selected, setSelected] = useState<Selection | null>(null);
  const config = normalizeCustomConfig(props.config);
  const at = selectedBlock(config, selected);
  // the blocks moved under the selection: back to the custom activity, and stay there
  if (selected && !at) setSelected(null);
  if (at) {
    return <EmbeddedBlockPanel config={config} at={at} onChange={props.onChange} onBack={() => setSelected(null)} />;
  }
  return <CustomShapePanel config={config} onChange={props.onChange} onEditBlock={(pick) => setSelected({ at: pick, layout: layoutOf(config) })} />;
}

function CustomShapePanel({ config, onChange, onEditBlock }: { config: CustomActivityConfig; onChange: (c: CustomActivityConfig) => void; onEditBlock: (at: BlockAt) => void }) {
  const shape = shapeOf(config);
  const embedded = config.cells.flatMap((cell, ci) => cell.blocks.flatMap((b, bi) => (b.kind === "ACTIVITY" ? [{ at: { cell: ci, block: bi }, type: b.type }] : [])));
  const size = (config.cells.flatMap((c) => c.blocks).find((b) => b.kind === "PICTURE" || b.kind === "TEXT") as { size?: BlockSize } | undefined)?.size ?? "M";
  return (
    <div className="space-y-5">
      {embedded.length > 0 && (
        <div className="space-y-1.5">
          <span className="block text-sm font-bold text-slate-800">Activities inside</span>
          {embedded.map(({ at, type }) => (
            <button
              key={`${at.cell}-${at.block}`}
              type="button"
              onClick={() => onEditBlock(at)}
              className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50"
            >
              <Pencil size={12} className="text-indigo-600" />
              <span className="flex-1">{getKindergartenActivity(type)?.shortLabel ?? type}</span>
              {config.cells.length > 1 && <span className="text-slate-400">item {at.cell + 1}</span>}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-3">
        <span className="block text-sm font-bold text-slate-800">Item looks like</span>
        {/* grouped, so 19 tiles stay easy to scan */}
        {SHAPE_GROUPS.map((g) => (
          <PictureChoice<ShapeId | "OWN">
            key={g}
            label={g}
            value={shape ?? "OWN"}
            options={SHAPES.filter((s) => s.group === g).map((s) => ({ value: s.id, label: s.label, preview: PREVIEW[s.id] }))}
            onChange={(id) => id !== "OWN" && onChange(applyShape(config, id))}
          />
        ))}
        {!shape && (
          <PictureChoice<"OWN">
            label=""
            value="OWN"
            options={[{ value: "OWN", label: "Your own shape", preview: <span className="text-lg">✎</span> }]}
            onChange={() => {}}
          />
        )}
      </div>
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
      <PictureChoice<ItemLabels>
        label="Item labels"
        value={config.itemLabels ?? "NONE"}
        options={[
          { value: "NONE", label: "None", preview: <span className="text-xs font-black text-slate-400">—</span> },
          { value: "LETTERS", label: "(a) (b)", preview: <span className="text-xs font-black">(a)</span> },
          { value: "NUMBERS", label: "1. 2.", preview: <span className="text-xs font-black">1.</span> },
        ]}
        onChange={(l) => {
          onChange({ ...config, itemLabels: l === "NONE" ? undefined : l });
        }}
      />
      <ToggleRow
        label="Box around each item"
        checked={!!config.itemBox}
        onChange={(on) => {
          onChange({ ...config, itemBox: on ? true : undefined });
        }}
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
