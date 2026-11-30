"use client";

/** Draw lines (or objects) according to the given number: the child fills the empty box. */
import { EditorShell, Field, InstructionField, PictureChip, RowList } from "../editor-kit";
import type { KindergartenActivityPlugin, KindergartenEditorProps, KindergartenPrintProps } from "../types";
import { ActivityFrame, Art, PreviewBox } from "./_shared";

export interface DrawPrompt {
  text: string;
  clipartId?: string;
}

export interface DrawForNumberConfig {
  numbers: number[];
  /** Free-text prompts (a number or a shape name) with an optional picture hint. When present they replace `numbers`. */
  prompts?: DrawPrompt[];
  /** What the child draws, used in the instruction. */
  thing: string;
  instruction: string;
}

export const drawForNumberDefaultConfig = (): DrawForNumberConfig => ({
  numbers: [2, 5, 4],
  thing: "lines",
  instruction: "Draw lines according to the given number:",
});

export const isNumberPrompt = (text: string) => /^\d+$/.test(text);

/** The prompts to print: `prompts` when set, otherwise the saved numbers. */
export const promptsOf = (c: DrawForNumberConfig): DrawPrompt[] => c.prompts ?? c.numbers.map((n) => ({ text: String(n) }));

const allNumbers = (c: DrawForNumberConfig) => promptsOf(c).every((p) => isNumberPrompt(p.text));

const autoInstruction = (thing: string) => `Draw ${thing.trim() || "lines"} according to the given number:`;
const SHAPES_INSTRUCTION = "Draw the given shapes:";

/** The automatic instruction for these prompts. */
export const autoInstructionFor = (c: DrawForNumberConfig) => (allNumbers(c) ? autoInstruction(c.thing) : SHAPES_INSTRUCTION);

/** The instruction after the prompts or thing change: replaced only while it is still the old automatic text. */
export const instructionForPrompts = (current: string, before: DrawForNumberConfig, after: DrawForNumberConfig) =>
  !current.trim() || current === autoInstructionFor(before) ? autoInstructionFor(after) : current;

/** The instruction after the thing changes: it follows only while it is still the automatic text. */
export const instructionForThing = (current: string, oldThing: string, thing: string) =>
  !current.trim() || current === autoInstruction(oldThing) ? autoInstruction(thing) : current;

const isLines = (thing: string) => /^(lines?|sticks?|strokes?)$/i.test(thing.trim() || "lines");

/** Height of a box for drawing a named shape. */
const SHAPE_BOX_HEIGHT = 64;

/** One box size for every number: room for the biggest number of lines (or bigger drawn objects). */
export function drawBoxSize(config: DrawForNumberConfig): { width: number; height: number } {
  if (!allNumbers(config)) return { width: 220, height: 80 };
  const most = Math.max(1, ...promptsOf(config).map((p) => Number(p.text)));
  const lines = isLines(config.thing);
  return { width: Math.max(220, most * (lines ? 24 : 40) + 24), height: lines ? 44 : 56 };
}

export function DrawForNumberBody({ config, showKey }: { config: DrawForNumberConfig; showKey?: boolean }) {
  const box = drawBoxSize(config);
  // one grid: labels in the first column, boxes in the second, so every box starts at the same edge
  return (
    <div data-draw-grid className="grid items-center gap-x-3 gap-y-3" style={{ gridTemplateColumns: "max-content 1fr" }}>
      {promptsOf(config).map((p, i) => {
        const isNum = isNumberPrompt(p.text);
        return (
          <div key={i} className="contents">
            <div className="flex items-center justify-end gap-2 text-lg font-bold text-slate-900">
              {isNum ? <span className="w-8 text-right">{p.text}</span> : <span>{p.text}</span>}
              {p.clipartId && <Art id={p.clipartId} size={36} />}
              <span>=</span>
            </div>
            <span
              data-draw-box
              // a shape gets the whole column; a number gets one box size for all, so no box hints at its answer
              style={isNum ? { width: box.width, height: box.height } : { width: "100%", height: SHAPE_BOX_HEIGHT }}
              className="flex max-w-full items-center gap-2 rounded-sm border-2 border-slate-800 px-3 text-xl font-bold text-emerald-700"
            >
              {showKey && isNum && Array.from({ length: Number(p.text) }, (_, k) => <span key={k}>|</span>)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function DrawForNumberEditor({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<DrawForNumberConfig>) {
  const apply = (next: DrawForNumberConfig) => {
    // the teacher's own wording is kept; only the automatic sentence follows the prompts and the thing
    const instruction = instructionForPrompts(instructionText || config.instruction, config, next);
    onChange({ ...next, instruction });
    onInstructionChange(instruction);
  };
  const setThing = (thing: string) => apply({ ...config, thing });
  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_DRAW_FOR_NUMBER"
        basic={
          <>
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={config.instruction} />
            <RowList<DrawPrompt>
              label="Draw in the box (number or shape)"
              rows={promptsOf(config)}
              onChange={(prompts) => apply({ ...config, prompts })}
              makeRow={() => ({ text: "" })}
              max={10}
              addLabel="Add"
              renderRow={(row, update) => (
                <div className="flex items-center gap-1.5">
                  <input
                    aria-label="Number or shape"
                    value={row.text}
                    onChange={(e) => update({ ...row, text: e.target.value })}
                    placeholder="e.g. 3 or circle"
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-semibold"
                  />
                  <PictureChip clipartId={row.clipartId} onPick={(clipartId) => update({ ...row, clipartId })} label="Picture hint" />
                </div>
              )}
            />
            <Field label="What to draw" hint="e.g. lines, circles, stars">
              <input
                aria-label="What to draw"
                value={config.thing}
                onChange={(e) => setThing(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-semibold"
              />
            </Field>
          </>
        }
      />
      <PreviewBox>
        <DrawForNumberBody config={config} showKey />
      </PreviewBox>
    </div>
  );
}

function DrawForNumberPrint({ config, instructionText, numberLabel, marks }: KindergartenPrintProps<DrawForNumberConfig>) {
  return (
    <ActivityFrame numberLabel={numberLabel} instruction={instructionText || config.instruction} marks={marks}>
      <DrawForNumberBody config={config} />
    </ActivityFrame>
  );
}

export const drawForNumberPlugin: KindergartenActivityPlugin<DrawForNumberConfig> = {
  type: "KDG_DRAW_FOR_NUMBER",
  label: "Draw lines / objects for the number",
  shortLabel: "Draw for the Number",
  category: "math",
  description: "The child draws that many lines or objects in the box beside each number.",
  iconName: "Pencil",
  defaultConfig: drawForNumberDefaultConfig,
  validateConfig: (cfg) => {
    const c = cfg as DrawForNumberConfig;
    const list = c && (Array.isArray(c.prompts) || Array.isArray(c.numbers)) ? promptsOf(c) : [];
    if (list.length === 0) return { valid: false, error: "Add at least one number or shape" };
    if (list.some((p) => !p.text.trim())) return { valid: false, error: "Fill in every box (a number or a shape name)" };
    return { valid: true };
  },
  renderEditor: DrawForNumberEditor,
  renderPrint: DrawForNumberPrint,
  // half a page is about 300px of room for the box beside its number; keep short numeric-only lists half-width
  // numbers: the box must fit; shape names: short ones leave plenty of box beside them in half the page
  halfWidth: (config) =>
    allNumbers(config)
      ? drawBoxSize(config).width <= 260 && promptsOf(config).length <= 5
      : promptsOf(config).length <= 6 && promptsOf(config).every((p) => p.text.length <= 10),
  getSummary: (config) => promptsOf(config).map((p) => p.text).join(", "),
};
