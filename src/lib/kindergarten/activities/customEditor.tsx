"use client";

/** Editor for the custom activity: cells of blocks, with "Add another like this" for repeated units. */
import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDown, ArrowUp, Copy, ImagePlus, PenTool, X } from "lucide-react";
import { imageUrl, uploadImage } from "@/lib/client";
import { getClipartById } from "../clipartLibrary";
import { ClipartPickerModal } from "../components/ClipartPickerModal";
import {
  BLOCK_KINDS,
  BLOCK_LABEL,
  copyCell,
  customDefaultConfig,
  moveItem,
  newBlock,
  normalizeCustomConfig,
  validateCustomConfig,
  type BlockSize,
  type CustomActivityConfig,
  type CustomBlock,
  type CustomBlockKind,
  type CustomCell,
} from "../customActivity";
import { ChoiceChips, EditorShell, Field, InstructionField, NumberStepper, RowList, ToggleRow } from "../editor-kit";
import type { KindergartenEditorProps, RulingType } from "../types";
import { PreviewBox } from "./_shared";
import { CustomActivityBody } from "./custom";

// the studio is large and browser-only: load it when a teacher first opens it
const FigureStudio = dynamic(() => import("@/components/figure-studio").then((m) => m.FigureStudio), { ssr: false });

/** Uploads a figure drawn in Figure Studio and returns its URL. The drawing itself rides inside the PNG. */
export async function saveFigure(png: Blob, upload: (b: Blob) => Promise<string> = uploadImage): Promise<string> {
  return imageUrl(await upload(png));
}

/** "Draw in Figure Studio", or "Edit figure" once the block has a picture; reopens with the drawing still editable. */
function FigureButton({ url, onSaved }: { url?: string; onSaved: (url: string) => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-500"
      >
        <PenTool size={14} />
        {url ? "Edit figure" : "Draw in Figure Studio"}
      </button>
      {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
      {open && (
        <FigureStudio
          initialImageUrl={url || null}
          onCancel={() => setOpen(false)}
          onDone={async (png) => {
            setOpen(false);
            setError(null);
            try {
              onSaved(await saveFigure(png));
            } catch (e) {
              setError(`Could not save the figure: ${(e as Error).message}`);
            }
          }}
        />
      )}
    </div>
  );
}

const input = "rounded-md border border-slate-300 px-2 py-1 text-sm";
const iconBtn = "flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30";
const SIZE_OPTS: { value: BlockSize; label: string }[] = [
  { value: "S", label: "Small" },
  { value: "M", label: "Medium" },
  { value: "L", label: "Large" },
];
const RULING_OPTS: { value: RulingType; label: string }[] = [
  { value: "FOUR_LINE", label: "4-line" },
  { value: "TWO_LINE", label: "2-line" },
  { value: "SINGLE_LINE", label: "Single" },
  { value: "BOXES", label: "Boxes" },
];

/** Picture button: clipart or an upload. `uploadsOnly` ignores clipart (for "Own picture"). */
function ImageButton({ clipartId, url, onPick, uploadsOnly }: { clipartId?: string; url?: string; onPick: (p: { clipartId?: string; url?: string }) => void; uploadsOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const art = clipartId ? getClipartById(clipartId) : undefined;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={uploadsOnly ? "Upload picture" : "Choose picture"}
        className="flex h-11 min-w-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-1.5 hover:border-indigo-500"
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-9 max-w-20 object-contain" />
        ) : art ? (
          art.renderSvg(28)
        ) : (
          <ImagePlus size={16} className="text-slate-400" />
        )}
      </button>
      <ClipartPickerModal
        isOpen={open}
        title={uploadsOnly ? "Upload your own picture" : undefined}
        onClose={() => setOpen(false)}
        onSelect={(item) => {
          if ("customUrl" in item) onPick({ url: item.customUrl });
          else if (!uploadsOnly) onPick({ clipartId: item.id });
          setOpen(false);
        }}
      />
    </>
  );
}

function BlockFields({ block, set }: { block: CustomBlock; set: (b: CustomBlock) => void }) {
  switch (block.kind) {
    case "PICTURE":
      return (
        <div className="flex flex-wrap items-center gap-2">
          <ImageButton
            clipartId={block.clipartId}
            url={block.customImageUrl}
            onPick={(p) => set({ kind: "PICTURE", size: block.size, ...(p.url ? { customImageUrl: p.url } : { clipartId: p.clipartId }) })}
          />
          <ChoiceChips label="Size" value={block.size} options={SIZE_OPTS} onChange={(size) => set({ ...block, size })} />
        </div>
      );
    case "TEXT":
      return (
        <div className="space-y-2">
          <input aria-label="Text" value={block.text} onChange={(e) => set({ ...block, text: e.target.value })} className={`${input} w-full`} />
          {!block.heading && <ChoiceChips label="Size" value={block.size} options={SIZE_OPTS} onChange={(size) => set({ ...block, size })} />}
          <ToggleRow label="Bold" checked={!!block.bold} onChange={(bold) => set({ ...block, bold })} />
          <ToggleRow label="Heading" hint="Bold, large, on its own full-width line" checked={!!block.heading} onChange={(heading) => set({ ...block, heading })} />
        </div>
      );
    case "TRACE":
      return <input aria-label="Text to trace" value={block.text} onChange={(e) => set({ ...block, text: e.target.value })} className={`${input} w-full`} />;
    case "BOX":
      return (
        <div className="space-y-2">
          <NumberStepper label="Boxes" value={block.count} min={1} max={6} onChange={(count) => set({ ...block, count })} />
          <ToggleRow label="Round" checked={!!block.round} onChange={(round) => set({ ...block, round })} />
          <input aria-label="Answer (key only)" placeholder="Answer (key only)" value={block.answer ?? ""} onChange={(e) => set({ ...block, answer: e.target.value })} className={`${input} w-full`} />
        </div>
      );
    case "LINES":
      return (
        <div className="space-y-2">
          <ChoiceChips label="Ruling" value={block.ruling} options={RULING_OPTS} onChange={(ruling) => set({ ...block, ruling })} />
          <NumberStepper label="Lines" value={block.count} min={1} max={4} onChange={(count) => set({ ...block, count })} />
          <input aria-label="Answer (key only)" placeholder="Answer (key only)" value={block.answer ?? ""} onChange={(e) => set({ ...block, answer: e.target.value })} className={`${input} w-full`} />
        </div>
      );
    case "TICK":
      return <ToggleRow label="Ticked in the key" checked={!!block.answer} onChange={(answer) => set({ ...block, answer })} />;
    case "CHOICES":
      return (
        <div className="space-y-2">
          <input
            aria-label="Choices"
            placeholder="cat, dog, cow"
            value={block.options.join(", ")}
            onChange={(e) => set({ ...block, options: e.target.value.split(",").map((s) => s.trim()).slice(0, 5) })}
            className={`${input} w-full`}
          />
          <ChoiceChips
            label="Child"
            value={block.style}
            options={[
              { value: "CIRCLE", label: "Circles" },
              { value: "TICK", label: "Ticks" },
            ]}
            onChange={(style) => set({ ...block, style })}
          />
          <ChoiceChips
            label="Right one (key)"
            value={block.correctIndex ?? -1}
            options={[{ value: -1, label: "None" }, ...block.options.map((o, i) => ({ value: i, label: o || `#${i + 1}` }))]}
            onChange={(i) => set({ ...block, correctIndex: i < 0 ? undefined : i })}
          />
        </div>
      );
    case "IMAGE_ANSWER":
      return (
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <ImageButton uploadsOnly url={block.imageUrl || undefined} onPick={(p) => p.url && set({ ...block, imageUrl: p.url })} />
            <FigureButton url={block.imageUrl || undefined} onSaved={(imageUrl) => set({ ...block, imageUrl })} />
          </div>
          <ChoiceChips
            label="Answer space"
            value={block.answerSpace}
            options={[
              { value: "LINES", label: "Lines" },
              { value: "BOX", label: "Box" },
              { value: "NONE", label: "None" },
            ]}
            onChange={(answerSpace) => set({ ...block, answerSpace })}
          />
          <NumberStepper label="Picture height (mm)" value={block.heightMm} min={20} max={150} onChange={(heightMm) => set({ ...block, heightMm })} />
        </div>
      );
  }
}

function CellEditor({ cell, update, onCopy }: { cell: CustomCell; update: (c: CustomCell) => void; onCopy: () => void }) {
  const setBlocks = (blocks: CustomBlock[]) => update({ ...cell, blocks });
  return (
    <div className="space-y-1.5">
      {cell.blocks.map((b, i) => (
        <div key={i} data-block={b.kind} className="rounded-md border border-slate-200 bg-white p-2">
          <div className="mb-1.5 flex items-center gap-1">
            <span className="flex-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{BLOCK_LABEL[b.kind]}</span>
            <button type="button" aria-label="Move block up" disabled={i === 0} onClick={() => setBlocks(moveItem(cell.blocks, i, i - 1))} className={iconBtn}>
              <ArrowUp size={12} />
            </button>
            <button type="button" aria-label="Move block down" disabled={i === cell.blocks.length - 1} onClick={() => setBlocks(moveItem(cell.blocks, i, i + 1))} className={iconBtn}>
              <ArrowDown size={12} />
            </button>
            <button type="button" aria-label="Remove block" onClick={() => setBlocks(cell.blocks.filter((_, j) => j !== i))} className={iconBtn}>
              <X size={12} />
            </button>
          </div>
          <BlockFields block={b} set={(nb) => setBlocks(cell.blocks.map((x, j) => (j === i ? nb : x)))} />
        </div>
      ))}
      <div className="flex items-center gap-2">
        <select
          aria-label="Add a block"
          value=""
          disabled={cell.blocks.length >= 8}
          onChange={(e) => e.target.value && setBlocks([...cell.blocks, newBlock(e.target.value as CustomBlockKind)])}
          className={`${input} text-xs`}
        >
          <option value="">+ block</option>
          {BLOCK_KINDS.map((k) => (
            <option key={k} value={k}>
              {BLOCK_LABEL[k]}
            </option>
          ))}
        </select>
        <button type="button" onClick={onCopy} className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline">
          <Copy size={11} /> Copy
        </button>
      </div>
    </div>
  );
}

export function CustomActivityEditor({ config: raw, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<CustomActivityConfig>) {
  const config = normalizeCustomConfig(raw);
  const check = validateCustomConfig(config);
  const last = config.cells[config.cells.length - 1];
  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_CUSTOM"
        basic={
          <>
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={customDefaultConfig().instruction} />
            <NumberStepper label="Side by side" value={config.perRow} min={1} max={4} onChange={(perRow) => onChange({ ...config, perRow })} />
            {!check.valid && <p className="rounded-md bg-red-50 px-2 py-1.5 text-xs font-semibold text-red-700">{check.error}</p>}
            <Field label="" hint="Build one cell, then add more like it and change the picture or word.">
              <RowList<CustomCell>
                label="Cells"
                rows={config.cells}
                min={1}
                max={40}
                addLabel="Add another like this"
                makeRow={() => (last ? structuredClone(last) : { blocks: [newBlock("PICTURE")] })}
                onChange={(cells) => onChange({ ...config, cells })}
                renderRow={(cell, update, i) => <CellEditor cell={cell} update={update} onCopy={() => onChange(copyCell(config, i))} />}
              />
            </Field>
          </>
        }
      />
      <PreviewBox>
        <CustomActivityBody config={config} showKey />
      </PreviewBox>
    </div>
  );
}
