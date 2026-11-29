"use client";

/**
 * Custom activity: built by the teacher from blocks instead of written as its own plugin. A list of
 * cells (each a short line-up of blocks) printed `perRow` side by side. See customActivity.ts.
 */
import { Check } from "lucide-react";
import { FourLineGuide } from "../components/FourLineGuide";
import {
  customDefaultConfig,
  customSummary,
  isCustomHalfWidth,
  normalizeCustomConfig,
  validateCustomConfig,
  type BlockSize,
  type CustomActivityConfig,
  type CustomBlock,
} from "../customActivity";
import type { KindergartenActivityPlugin, KindergartenEditorProps, KindergartenPrintProps } from "../types";
import { ActivityFrame, Art } from "./_shared";

const PX: Record<BlockSize, number> = { S: 32, M: 46, L: 64 };
const TEXT_CLASS: Record<BlockSize, string> = { S: "text-sm", M: "text-lg", L: "text-2xl" };

function KeyText({ text, show }: { text?: string; show?: boolean }) {
  return show && text ? <span className="text-lg font-bold leading-none text-emerald-700">{text}</span> : null;
}

function Block({ block, showKey }: { block: CustomBlock; showKey?: boolean }) {
  switch (block.kind) {
    case "PICTURE":
      return block.customImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={block.customImageUrl} alt="" style={{ width: PX[block.size], height: PX[block.size] }} className="object-contain" />
      ) : (
        <Art id={block.clipartId} size={PX[block.size]} />
      );
    case "TEXT":
      return <span className={`${TEXT_CLASS[block.size]} ${block.bold ? "font-black" : "font-semibold"} min-w-0 break-words leading-tight text-slate-950`}>{block.text}</span>;
    case "TRACE":
      return <FourLineGuide rulingType="FOUR_LINE" promptText={block.text} traceDotted repeatCount={1} fontSizePt={22} className="min-w-0 flex-1" />;
    case "BOX":
      return (
        <span className="inline-flex gap-1.5">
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
                <span className={right ? "rounded-full px-1.5 ring-2 ring-emerald-600" : "px-1.5"}>{o}</span>
              </span>
            );
          })}
        </span>
      );
    case "IMAGE_ANSWER":
      return (
        <span className="block w-full min-w-0 space-y-2">
          {block.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={block.imageUrl} alt="" style={{ maxHeight: `${block.heightMm}mm` }} className="mx-auto block max-w-full object-contain" />
          )}
          {block.answerSpace === "LINES" && <FourLineGuide rulingType="SINGLE_LINE" repeatCount={2} fontSizePt={22} />}
          {block.answerSpace === "BOX" && <span className="block h-16 w-full rounded-md border-2 border-dashed border-slate-500" />}
        </span>
      );
  }
}

export function CustomActivityBody({ config, showKey }: { config: CustomActivityConfig; showKey?: boolean }) {
  const c = normalizeCustomConfig(config);
  return (
    <div className="grid gap-x-4 gap-y-3" style={{ gridTemplateColumns: `repeat(${c.perRow}, minmax(0, 1fr))` }}>
      {c.cells.map((cell, i) => (
        <div key={i} data-cell className="flex min-w-0 flex-wrap items-center gap-2">
          {cell.blocks.map((b, j) => (
            <Block key={j} block={b} showKey={showKey} />
          ))}
        </div>
      ))}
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

// replaced by the real editor in customEditor.tsx
function PendingEditor(_props: KindergartenEditorProps<CustomActivityConfig>) {
  return null;
}

export const customActivityPlugin: KindergartenActivityPlugin<CustomActivityConfig> = {
  type: "KDG_CUSTOM",
  label: "Custom activity",
  shortLabel: "Custom",
  category: "general",
  description: "Build your own activity from pictures, text, answer boxes and writing lines.",
  iconName: "Plus",
  defaultConfig: () => customDefaultConfig(),
  validateConfig: validateCustomConfig,
  renderEditor: PendingEditor,
  renderPrint: CustomActivityPrint,
  getSummary: (config) => customSummary(normalizeCustomConfig(config)),
  halfWidth: (config) => isCustomHalfWidth(normalizeCustomConfig(config)),
};
