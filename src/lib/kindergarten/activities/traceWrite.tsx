"use client";

import { ChoiceChips, EditorShell, Field, InstructionField, MoreChoices, NumberStepper, PictureChip, PictureChoice, PicturePicker, TextListField, ToggleRow, joinPrompt, splitPrompt } from "../editor-kit";
import { AddItemTile, canRemove, EditableInstruction, EditableText, RemovableItem, useEditOnPage } from "../edit-on-page";

import { BareFrameContext, PreviewBox } from "./_shared";
import React from "react";
import { TraceWriteLines } from "../components/FourLineGuide";
import type {
  KindergartenActivityPlugin,
  KindergartenEditorProps,
  KindergartenPrintProps,
  RulingType,
  TraceWriteConfig,
} from "../types";

const RULING_NOTE: Record<RulingType, string> = {
  FOUR_LINE: " (4-line ruling)",
  TWO_LINE: " (2-line ruling)",
  SINGLE_LINE: "",
  BOXES: " in the boxes",
};

/** The automatic English instruction: "trace" only when there are dotted letters to trace over. */
export const traceInstruction = (dotted: boolean, ruling: RulingType) =>
  `${dotted ? "Trace and copy" : "Copy"} the letters neatly${RULING_NOTE[ruling] ?? ""}:`;

/** What saved papers were printed with before the instruction followed the settings. */
const LEGACY_AUTO = "Trace and copy the letters neatly (4-line ruling):";

/** The instruction after tracing or ruling changes; the teacher's own (or Hindi) wording is kept. */
export function nextTraceInstruction(current: string, dotted: boolean, ruling: RulingType, nextDotted: boolean, nextRuling: RulingType): string {
  const text = current.trim();
  const auto = !text || text === traceInstruction(dotted, ruling) || text === LEGACY_AUTO;
  return auto ? traceInstruction(nextDotted, nextRuling) : current;
}

export const traceWriteDefaultConfig = (subject?: string): TraceWriteConfig => {
  const isHindi = subject?.toLowerCase().includes("hindi");
  return {
    rulingType: isHindi ? "TWO_LINE" : "FOUR_LINE",
    fontSizePt: 24,
    instruction: isHindi
      ? "सुंदर अक्षरों में लिखिए (Copy in neat handwriting):"
      : traceInstruction(false, "FOUR_LINE"),
    lines: [
      {
        promptText: isHindi ? "अ  आ  इ  ई  उ  ऊ" : "A  B  C  D  E  F",
        traceDotted: false,
        repeatCount: 2,
      },
    ],
  };
};

const MAX_LINES = 6;

export function addTraceLine(c: TraceWriteConfig): TraceWriteConfig {
  const lines = c.lines ?? [];
  if (lines.length >= MAX_LINES) return c;
  const last = lines[lines.length - 1] ?? { promptText: "A B C", traceDotted: false, repeatCount: 2 };
  return { ...c, lines: [...lines, { ...last }] };
}

export function removeTraceLine(c: TraceWriteConfig, index: number): TraceWriteConfig {
  return (c.lines ?? []).length <= 1 ? c : { ...c, lines: c.lines.filter((_, i) => i !== index) };
}

function TraceWriteEditor({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<TraceWriteConfig>) {
  const line = config.lines?.[0] || { promptText: "A B C D", traceDotted: false, repeatCount: 2 };

  // only the first line is edited here; keep any further lines an imported paper brought with it
  const follow = (dotted: boolean, ruling: RulingType) => {
    const instruction = nextTraceInstruction(instructionText || config.instruction, line.traceDotted, config.rulingType, dotted, ruling);
    if (instruction !== (instructionText || config.instruction)) onInstructionChange(instruction);
    return instruction;
  };
  const updateLine = (patch: Partial<typeof line>) => {
    const instruction = "traceDotted" in patch ? follow(!!patch.traceDotted, config.rulingType) : config.instruction;
    onChange({ ...config, instruction, lines: [{ ...line, ...patch }, ...(config.lines ?? []).slice(1)] });
  };

  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_TRACE_WRITE"
        basic={
          <>
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={config.instruction} />
            <TextListField
              label="Letters or words to copy"
              values={splitPrompt(line.promptText)}
              onChange={(v) => updateLine({ promptText: joinPrompt(v) })}
              placeholder="A B C or Apple Ball"
            />
            <PicturePicker label="Picture beside the word (optional)" clipartId={line.clipartId} onChange={(clipartId) => updateLine({ clipartId })} />
            <NumberStepper label="Writing rows" value={line.repeatCount} min={1} max={6} onChange={(n) => updateLine({ repeatCount: n })} />
          </>
        }
        advanced={
          <>
            <ChoiceChips<RulingType>
              label="Ruling"
              value={config.rulingType}
              onChange={(rulingType) => onChange({ ...config, rulingType, instruction: follow(line.traceDotted, rulingType) })}
              options={[
                { value: "FOUR_LINE", label: "4-line English" },
                { value: "TWO_LINE", label: "2-line Hindi" },
                { value: "SINGLE_LINE", label: "Single line" },
                { value: "BOXES", label: "Boxes" },
              ]}
            />
            <ChoiceChips<number>
              label="Letter size"
              value={config.fontSizePt}
              onChange={(fontSizePt) => onChange({ ...config, fontSizePt })}
              options={[
                { value: 20, label: "Small (UKG)" },
                { value: 24, label: "Medium (LKG)" },
                { value: 32, label: "Large (Nursery)" },
              ]}
            />
            <ToggleRow label="Dotted letters to trace" hint="Lighter letters the child writes over" checked={line.traceDotted} onChange={(traceDotted) => updateLine({ traceDotted })} />
            {(config.lines?.length ?? 0) > 1 && (
              <p className="text-[11px] text-slate-500">This activity has {config.lines.length} lines of letters; the editor changes the first one.</p>
            )}
          </>
        }
      />
      <PreviewBox>
        <TraceWriteLines rulingType={config.rulingType} fontSizePt={config.fontSizePt} lines={Array.isArray(config.lines) ? config.lines : []} />
      </PreviewBox>
    </div>
  );
}

function TraceWritePrint({
  config,
  instructionText,
  numberLabel,
  marks,
}: KindergartenPrintProps<TraceWriteConfig>) {
  const edit = useEditOnPage<TraceWriteConfig>();
  const lines = Array.isArray(config.lines) ? config.lines : [];
  const bare = React.useContext(BareFrameContext);
  return (
    <div className={bare ? undefined : "my-2 border-2 border-slate-800 rounded-xl p-3 bg-white"}>
      {!bare && (
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-start gap-2">
            {numberLabel && (
              <span className="font-black text-base text-slate-950 min-w-6">{numberLabel}</span>
            )}
            <EditableInstruction>
              <span className="font-bold text-sm text-slate-900 leading-snug">
                {instructionText || config.instruction}
              </span>
            </EditableInstruction>
          </div>
          {marks !== undefined && (
            <span className="font-black text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded-sm shrink-0">
              [{marks} {marks === 1 ? "Mark" : "Marks"}]
            </span>
          )}
        </div>
      )}

      <TraceWriteLines
        rulingType={config.rulingType}
        fontSizePt={config.fontSizePt}
        lines={lines}
        wrapLine={
          edit
            ? (guide, i) => (
                <RemovableItem onRemove={canRemove(lines.length) ? () => edit.update(removeTraceLine(config, i)) : undefined}>
                  <div>
                    {!lines[i].clipartId && (
                      <PictureChip label="Add a picture" onPick={(clipartId) => edit.update({ ...config, lines: lines.map((l, k) => (k === i ? { ...l, clipartId } : l)) })} />
                    )}
                    <EditableText
                      value={lines[i].promptText}
                      label="Text to trace"
                      mode="popover"
                      onCommit={(promptText) => edit.update({ ...config, lines: lines.map((l, k) => (k === i ? { ...l, promptText } : l)) })}
                    >
                      {guide}
                    </EditableText>
                  </div>
                </RemovableItem>
              )
            : undefined
        }
        after={edit ? <AddItemTile onAdd={() => edit.update(addTraceLine(config))} full={lines.length >= MAX_LINES} /> : undefined}
      />
    </div>
  );
}

const rule = (n: number, gap: string) => (
  <span className={`flex w-10 flex-col ${gap}`}>
    {Array.from({ length: n }).map((_, i) => (
      <span key={i} className={`block border-b ${i === 1 && n === 4 ? "border-red-400" : "border-slate-600"}`} />
    ))}
  </span>
);

/** Studio panel: the ruling and whether letters are dotted; the words themselves are typed on the page. */
function TraceWritePanel({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<TraceWriteConfig>) {
  const lines = config.lines?.length ? config.lines : [{ promptText: "A B C", traceDotted: false, repeatCount: 2 }];
  const dotted = lines[0].traceDotted;
  const instruction = (nextDotted: boolean, ruling: RulingType) => {
    const next = nextTraceInstruction(instructionText || config.instruction, dotted, config.rulingType, nextDotted, ruling);
    if (next !== (instructionText || config.instruction)) onInstructionChange(next);
    return next;
  };
  return (
    <div className="space-y-5">
      <PictureChoice<RulingType>
        label="Lines"
        value={config.rulingType}
        options={[
          { value: "FOUR_LINE", label: "4-line", preview: rule(4, "gap-1") },
          { value: "TWO_LINE", label: "2-line", preview: rule(2, "gap-3") },
          { value: "SINGLE_LINE", label: "Single", preview: rule(1, "") },
          { value: "BOXES", label: "Boxes", preview: <span className="flex gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="inline-block h-4 w-4 border border-slate-600" />)}</span> },
        ]}
        onChange={(rulingType) => onChange({ ...config, rulingType, instruction: instruction(dotted, rulingType) })}
      />
      <PictureChoice<"DOTTED" | "SOLID">
        label="Trace or copy"
        value={dotted ? "DOTTED" : "SOLID"}
        options={[
          { value: "DOTTED", label: "Dotted", preview: <span className="text-lg font-black text-slate-300">Aa</span> },
          { value: "SOLID", label: "Solid", preview: <span className="text-lg font-black text-slate-900">Aa</span> },
        ]}
        onChange={(v) => {
          const traceDotted = v === "DOTTED";
          onChange({ ...config, instruction: instruction(traceDotted, config.rulingType), lines: lines.map((l) => ({ ...l, traceDotted })) });
        }}
      />
      {(config.lines?.length ?? 0) > 0 && (
        <Field label="Pictures beside the words">
          <div className="flex flex-wrap gap-2">
            {lines.map((l, i) => (
              <PictureChip
                key={i}
                clipartId={l.clipartId}
                label={`Picture for line ${i + 1}`}
                onPick={(clipartId) => onChange({ ...config, lines: lines.map((x, k) => (k === i ? { ...x, clipartId } : x)) })}
              />
            ))}
          </div>
        </Field>
      )}
      <MoreChoices>
        <ChoiceChips<number>
          label="Letter size"
          value={config.fontSizePt}
          onChange={(fontSizePt) => onChange({ ...config, fontSizePt })}
          options={[
            { value: 20, label: "Small (UKG)" },
            { value: 24, label: "Medium (LKG)" },
            { value: 32, label: "Large (Nursery)" },
          ]}
        />
        <NumberStepper label="Writing rows" value={lines[0].repeatCount} min={1} max={6} onChange={(repeatCount) => onChange({ ...config, lines: lines.map((l) => ({ ...l, repeatCount })) })} />
      </MoreChoices>
    </div>
  );
}

export const traceWritePlugin: KindergartenActivityPlugin<TraceWriteConfig> = {
  type: "KDG_TRACE_WRITE",
  label: "Letter & Word Tracing / 4-Line Writing",
  shortLabel: "Trace & Write",
  category: "english",
  description: "4-line English or 2-line Hindi guide with dotted tracing letters or blank lines.",
  iconName: "PenTool",
  defaultConfig: traceWriteDefaultConfig,
  validateConfig: (cfg) => {
    if (!cfg || typeof cfg !== "object") return { valid: false, error: "Invalid config" };
    return { valid: true };
  },
  renderEditor: TraceWriteEditor,
  renderPrint: TraceWritePrint,
  renderPanel: TraceWritePanel,
  minScale: () => 0.85,
  getSummary: (config) => {
    const text = config.lines?.[0]?.promptText || "Writing guide";
    const kind = { FOUR_LINE: "4-Line", TWO_LINE: "2-Line", SINGLE_LINE: "1-Line", BOXES: "Boxes" }[config.rulingType] ?? "4-Line";
    const more = (config.lines?.length ?? 0) > 1 ? ` (+${config.lines.length - 1} more)` : "";
    return `${kind}: ${text}${more}`;
  },
};

const copyWordLine = (promptText: string, clipartId: string) => ({ promptText, traceDotted: false, repeatCount: 2, clipartId });

export const copyWordDefaultConfig = (): TraceWriteConfig => ({
  rulingType: "FOUR_LINE",
  fontSizePt: 24,
  instruction: "Look at the word and copy it:",
  lines: [copyWordLine("cat", "cat"), copyWordLine("sun", "sun"), copyWordLine("cup", "cup")],
});

/** Copy the spelling: a picture and its word printed solid, with empty lines below to copy it on. */
export const copyWordPlugin: KindergartenActivityPlugin<TraceWriteConfig> = {
  ...traceWritePlugin,
  type: "KDG_COPY_WORD",
  label: "Copy the spelling",
  shortLabel: "Copy the Word",
  category: "english",
  description: "A picture with its word printed beside it; the child copies the spelling on the lines below.",
  defaultConfig: copyWordDefaultConfig,
};
