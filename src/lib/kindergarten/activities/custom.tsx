"use client";

/**
 * Custom activity: built by the teacher from blocks instead of written as its own plugin. A list of
 * cells (each a short line-up of blocks) printed `perRow` side by side. See customActivity.ts.
 */
import { useState } from "react";
import { Check, X } from "lucide-react";
import { FourLineGuide } from "../components/FourLineGuide";
import {
  MAX_PICTURE_COPIES,
  newHeadingBlock,
  normalizeCustomConfig,
  validateCustomConfig,
  type BlockSize,
  type CustomActivityConfig,
  type CustomBlock,
} from "../customActivity";
import type { KindergartenActivityPlugin, KindergartenPrintProps } from "../types";
import { BLOCK_KINDS, BLOCK_LABEL, type CustomBlockKind } from "../customActivity";
import { getKindergartenActivity } from "../registry";
import { customSummary, embeddedConfig, isCustomHalfWidth, newActivityBlock } from "../customEmbed";
import { ActivityPickerModal } from "../components/ActivityPickerModal";
import { FigureButton } from "../components/FigureButton";
import { addItem, addPiece, MAX_ITEMS, removeItem, removePiece, startWithShape } from "../customShapes";
import { AddItemTile, canRemove, EditablePicture, EditableText, EditOnPageContext, itemKey, RemovableItem, useEditOnPage, type EditOnPage } from "../edit-on-page";
import { CustomActivityEditor } from "./customEditor";
import { CustomPanel } from "./customPanel";
import { ActivityFrame, Art, BareFrameContext } from "./_shared";

const PX: Record<BlockSize, number> = { S: 32, M: 46, L: 64 };
const TEXT_CLASS: Record<BlockSize, string> = { S: "text-sm", M: "text-lg", L: "text-2xl" };

function KeyText({ text, show }: { text?: string; show?: boolean }) {
  return show && text ? <span className="text-lg font-bold leading-none text-emerald-700">{text}</span> : null;
}

/**
 * A built-in activity printed as a block: only its body (no number, instruction or marks), across the whole item.
 * While the custom activity is edited on the page, the activity's own on-page controls change this block's config.
 */
function EmbeddedActivity({ block, onChange }: { block: Extract<CustomBlock, { kind: "ACTIVITY" }>; onChange: (b: CustomBlock) => void }) {
  const edit = useEditOnPage();
  const plugin = getKindergartenActivity(block.type);
  if (!plugin) return null;
  const Print = plugin.renderPrint;
  const config = embeddedConfig(block);
  const body = (
    <BareFrameContext.Provider value={true}>
      <Print config={config} instructionText="" />
    </BareFrameContext.Provider>
  );
  const inner: EditOnPage | null = edit && {
    config,
    update: (next) => onChange({ ...block, config: next }),
    // its instruction isn't printed, so there is none to change
    instruction: "",
    setInstruction: () => {},
    defaultInstruction: "",
    subject: edit.subject,
  };
  return (
    <div data-embedded={block.type} className="min-w-0 basis-full">
      {inner ? <EditOnPageContext.Provider value={inner}>{body}</EditOnPageContext.Provider> : body}
    </div>
  );
}

/** One block as printed; while the activity is edited on the page its picture or words can be changed in place. */
function Block({ block, showKey, onChange = () => {} }: { block: CustomBlock; showKey?: boolean; onChange?: (b: CustomBlock) => void }) {
  const edit = useEditOnPage();
  switch (block.kind) {
    case "PICTURE": {
      const one = (key?: number) => (
        <EditablePicture
          key={key}
          onPick={(p) =>
            onChange({ kind: "PICTURE", size: block.size, ...(block.count ? { count: block.count } : {}), ...(p.customUrl ? { customImageUrl: p.customUrl } : { clipartId: p.clipartId }) })
          }
        >
          {block.customImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={block.customImageUrl} alt="" style={{ width: PX[block.size], height: PX[block.size] }} className="object-contain" />
          ) : (
            <Art id={block.clipartId} size={PX[block.size]} />
          )}
        </EditablePicture>
      );
      if (block.count === undefined) return one();
      const n = block.count;
      const step = (d: number) => onChange({ ...block, count: Math.min(MAX_PICTURE_COPIES, Math.max(1, n + d)) });
      const btn = "flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-xs font-black text-white shadow hover:bg-indigo-700";
      return (
        <span className={`inline-flex flex-wrap gap-1${edit ? " relative" : ""}`}>
          {Array.from({ length: n }, (_, i) => one(i))}
          {edit && (
            <span className="absolute -bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1">
              <button type="button" aria-label="Fewer" title="Fewer" disabled={n <= 1} className={`${btn} disabled:opacity-40`} onClick={(e) => (e.stopPropagation(), step(-1))}>−</button>
              <button type="button" aria-label="More" title="More" className={btn} onClick={(e) => (e.stopPropagation(), step(1))}>+</button>
            </span>
          )}
        </span>
      );
    }
    case "TEXT":
      if (block.heading) {
        return (
          <span data-heading className="block w-full min-w-0 basis-full">
            <EditableText value={block.text} label="Heading" onCommit={(text) => onChange({ ...block, text })}>
              <span className={`${TEXT_CLASS.L} font-black min-w-0 break-words leading-tight text-slate-950`}>{block.text}</span>
            </EditableText>
          </span>
        );
      }
      return (
        <EditableText value={block.text} label="Word" onCommit={(text) => onChange({ ...block, text })}>
          <span className={`${TEXT_CLASS[block.size]} ${block.bold ? "font-black" : "font-semibold"} min-w-0 break-words leading-tight text-slate-950`}>{block.text}</span>
        </EditableText>
      );
    case "TRACE":
      return (
        <EditableText value={block.text} label="Text to trace" mode="popover" onCommit={(text) => onChange({ ...block, text })}>
          <FourLineGuide rulingType="FOUR_LINE" promptText={block.text} traceDotted repeatCount={1} fontSizePt={22} className="min-w-0 flex-1" />
        </EditableText>
      );
    case "BOX":
      if (block.big) {
        return (
          <span className="block min-h-24 w-full rounded-md border-2 border-dashed border-slate-500 p-2">
            <KeyText text={block.answer} show={showKey} />
          </span>
        );
      }
      return (
        <span className="inline-flex flex-wrap gap-1.5">
          {Array.from({ length: block.count }).map((_, i) => (
            <span
              key={i}
              className={`inline-flex h-10 w-10 items-center justify-center border-2 border-dashed border-slate-500 bg-white ${block.round ? "rounded-full" : "rounded-md"}`}
            >
              {i === 0 && <KeyText text={block.answer} show={showKey} />}
            </span>
          ))}
        </span>
      );
    case "LINES":
      return (
        <span className="relative block min-w-0 flex-1 basis-40">
          <FourLineGuide rulingType={block.ruling} repeatCount={block.count} fontSizePt={22} />
          {showKey && block.answer && <span className="absolute left-2 top-1 text-lg font-bold text-emerald-700">{block.answer}</span>}
        </span>
      );
    case "TICK":
      return (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-sm border-2 border-slate-800 bg-white">
          {showKey && block.answer && <Check size={18} className="text-emerald-700" />}
        </span>
      );
    case "CHOICES":
      return (
        <span className="inline-flex flex-wrap items-center gap-3">
          {block.options.map((o, i) => {
            const right = showKey && block.correctIndex === i;
            return (
              <span key={i} className="inline-flex items-center gap-1 text-lg font-bold text-slate-950">
                {block.style === "TICK" && <span className="inline-block h-5 w-5 rounded-sm border-2 border-slate-800" />}
                <EditableText value={o} label="Choice" onCommit={(t) => onChange({ ...block, options: block.options.map((x, k) => (k === i ? t : x)) })}>
                  <span className={right ? "rounded-full px-1.5 ring-2 ring-emerald-600" : "px-1.5"}>{o}</span>
                </EditableText>
              </span>
            );
          })}
        </span>
      );
    case "IMAGE_ANSWER":
      return <OwnPicture block={block} onChange={onChange} />;
    case "ACTIVITY":
      return <EmbeddedActivity block={block} onChange={onChange} />;
  }
}

/**
 * An own picture with its answer space. While edited on the page it also offers Figure Studio, to draw the
 * picture or change the drawing; printed, it is just the picture.
 */
function OwnPicture({ block, onChange }: { block: Extract<CustomBlock, { kind: "IMAGE_ANSWER" }>; onChange: (b: CustomBlock) => void }) {
  const edit = useEditOnPage();
  const picture = (
        <EditablePicture uploadsOnly onPick={(p) => p.customUrl && onChange({ ...block, imageUrl: p.customUrl })}>
        <span className="block w-full min-w-0 space-y-2">
          {block.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={block.imageUrl} alt="" style={{ maxHeight: `${block.heightMm}mm` }} className="mx-auto block max-w-full object-contain" />
          )}
          {block.answerSpace === "LINES" && <FourLineGuide rulingType="SINGLE_LINE" repeatCount={2} fontSizePt={22} />}
          {block.answerSpace === "BOX" && <span className="block h-16 w-full rounded-md border-2 border-dashed border-slate-500" />}
        </span>
        </EditablePicture>
  );
  if (!edit) return picture;
  const button = <FigureButton compact url={block.imageUrl || undefined} onSaved={(imageUrl) => onChange({ ...block, imageUrl })} />;
  // over the picture's corner once there is one; before that, above the answer space so it covers nothing
  return (
    <span className="relative block w-full min-w-0">
      {!block.imageUrl && <span className="no-print mb-1 block">{button}</span>}
      {picture}
      {block.imageUrl && <span className="no-print absolute top-1 right-1 z-10">{button}</span>}
      <AnswerSpaceChips value={block.answerSpace} onChange={(answerSpace) => onChange({ ...block, answerSpace })} />
    </span>
  );
}

const ANSWER_SPACES = [
  { value: "LINES", label: "Lines" },
  { value: "BOX", label: "Box" },
  { value: "NONE", label: "None" },
] as const;

/** On-page switch for what goes under an own picture: writing lines, a box, or nothing. Never printed. */
function AnswerSpaceChips({ value, onChange }: { value: "LINES" | "BOX" | "NONE"; onChange: (v: "LINES" | "BOX" | "NONE") => void }) {
  return (
    <span data-answer-space className="no-print mt-1 flex items-center gap-1 text-xs">
      <span className="font-semibold text-slate-500">Below the picture:</span>
      {ANSWER_SPACES.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={(e) => {
            e.stopPropagation();
            onChange(o.value);
          }}
          className={`rounded-full border px-2 py-0.5 font-semibold ${value === o.value ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-indigo-50"}`}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}

/** "+ piece": adds a kind of block, or a picked activity, to every item (opens a small menu of the kinds). */
function PieceMenu({ onAdd, onAddHeading, onAddActivity, subject }: { onAdd: (k: CustomBlockKind) => void; onAddHeading: () => void; onAddActivity: (type: string) => void; subject?: string }) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const item = "rounded-md px-2 py-1 text-left text-xs font-semibold text-slate-700 hover:bg-indigo-50";
  return (
    <span className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
        className="rounded-md border-2 border-dashed border-indigo-300 px-2 py-1 text-xs font-bold text-indigo-600 hover:bg-indigo-50"
      >
        + piece
      </button>
      {open && (
        <span className="absolute top-full left-0 z-20 mt-1 grid w-44 gap-0.5 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
          {BLOCK_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onAdd(k);
              }}
              className={item}
            >
              {BLOCK_LABEL[k]}
            </button>
          ))}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              onAddHeading();
            }}
            className={item}
          >
            Heading
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              setPicking(true);
            }}
            className={item}
          >
            Activity…
          </button>
        </span>
      )}
      <ActivityPickerModal isOpen={picking} onClose={() => setPicking(false)} onPick={onAddActivity} subject={subject} />
    </span>
  );
}

export function CustomActivityBody({ config, showKey }: { config: CustomActivityConfig; showKey?: boolean }) {
  const c = normalizeCustomConfig(config);
  const edit = useEditOnPage<CustomActivityConfig>();
  const update = (next: CustomActivityConfig) => edit?.update(next);
  const setBlock = (ci: number, bi: number, b: CustomBlock) =>
    update({ ...c, cells: c.cells.map((cell, i) => (i === ci ? { blocks: cell.blocks.map((x, j) => (j === bi ? b : x)) } : cell)) });
  return (
    <div className="grid gap-x-4 gap-y-3" style={{ gridTemplateColumns: `repeat(${c.perRow}, minmax(0, 1fr))` }}>
      {c.cells.map((cell, i) => {
        const inner = (
          <>
            {cell.blocks.map((b, j) => {
              const block = <Block key={j} block={b} showKey={showKey} onChange={(nb) => setBlock(i, j, nb)} />;
              // the first item carries the piece controls: a piece taken out there goes from every item
              if (!edit || i !== 0 || cell.blocks.length < 2) return block;
              return (
                <span key={j} className={`group/piece relative inline-flex${b.kind === "ACTIVITY" || (b.kind === "TEXT" && b.heading) ? " min-w-0 basis-full" : ""}`}>
                  {block}
                  <button
                    type="button"
                    aria-label={`Remove ${BLOCK_LABEL[b.kind].toLowerCase()} from every item`}
                    onClick={(e) => {
                      e.stopPropagation();
                      update(removePiece(c, j));
                    }}
                    className="absolute -top-2 -left-2 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-slate-700 text-white opacity-0 group-hover/piece:opacity-100 focus-visible:opacity-100"
                  >
                    <X size={10} />
                  </button>
                </span>
              );
            })}
            {edit && i === 0 && (
              <PieceMenu
                onAdd={(k) => update(addPiece(c, k))}
                onAddHeading={() => update(addPiece(c, newHeadingBlock()))}
                onAddActivity={(type) => {
                  // the worksheet's subject picks the activity's starting content (e.g. Hindi letters)
                  const block = newActivityBlock(type, edit.subject);
                  if (block) update(addPiece(c, block));
                }}
                subject={edit.subject}
              />
            )}
          </>
        );
        const label = c.itemLabels === "LETTERS" ? `(${String.fromCharCode(97 + (i % 26))})` : c.itemLabels === "NUMBERS" ? `${i + 1}.` : "";
        const boxClass = c.itemBox ? " rounded-lg border-2 border-slate-400 p-2" : "";
        const boxAttr = c.itemBox ? { "data-item-box": "" } : {};
        return (
          <RemovableItem key={itemKey(i, cell)} onRemove={canRemove(c.cells.length) ? () => update(removeItem(c, i)) : undefined}>
            {label ? (
              // the label sits left of the whole item, so a full-width block can't push it onto its own line
              <div data-cell {...boxAttr} className={`flex min-w-0 items-start gap-2${boxClass}`}>
                <span data-item-label className="text-lg font-bold leading-tight text-slate-950">{label}</span>
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{inner}</div>
              </div>
            ) : (
              <div data-cell {...boxAttr} className={`flex min-w-0 flex-wrap items-center gap-2${boxClass}`}>
                {inner}
              </div>
            )}
          </RemovableItem>
        );
      })}
      <AddItemTile onAdd={() => update(addItem(c))} full={c.cells.length >= MAX_ITEMS} />
    </div>
  );
}

function CustomActivityPrint({ config, instructionText, numberLabel, marks }: KindergartenPrintProps<CustomActivityConfig>) {
  return (
    <ActivityFrame numberLabel={numberLabel} instruction={instructionText || config.instruction} marks={marks}>
      <CustomActivityBody config={config} />
    </ActivityFrame>
  );
}

export const customActivityPlugin: KindergartenActivityPlugin<CustomActivityConfig> = {
  type: "KDG_CUSTOM",
  label: "Custom activity",
  shortLabel: "Custom",
  category: "general",
  description: "Build your own activity from pictures, text, answer boxes and writing lines.",
  iconName: "Plus",
  defaultConfig: () => startWithShape("PICTURE_BOX"),
  validateConfig: validateCustomConfig,
  renderEditor: CustomActivityEditor,
  renderPanel: CustomPanel,
  renderPrint: CustomActivityPrint,
  getSummary: (config) => customSummary(normalizeCustomConfig(config)),
  halfWidth: (config) => isCustomHalfWidth(normalizeCustomConfig(config)),
};
