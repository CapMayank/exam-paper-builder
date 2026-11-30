"use client";

/**
 * मात्रा मिलाओ: matra signs in one column (ि, ा, ु…), words in the other, and the child joins each matra
 * to the word that uses it. Same config and print as Match the columns; the left side holds a bare sign,
 * picked from buttons because a matra on its own is awkward to type.
 */
import { EditorShell, Field, InstructionField, PictureChip, RowList, ToggleRow } from "../editor-kit";
import { MATRA_PICKER, STARTER_WORDS, matraGlyph, wordMissesMatra } from "../matraMatch";
import type { KindergartenActivityPlugin, KindergartenEditorProps, KindergartenPrintProps } from "../types";
import { ActivityFrame, PreviewBox } from "./_shared";
import { TextMatchColumns, textMatchPlugin, validTextMatch, type TextMatchConfig, type TextMatchPair } from "./textMatch";

/** The left cell: a bare sign drawn larger than the words, since on its own it is a thin mark. */
const matraCell = (sign: string) => (
  <span data-matra="" className="text-3xl leading-none">
    {matraGlyph(sign)}
  </span>
);

const pair = (left: string, right = STARTER_WORDS[left] ?? ""): TextMatchPair => ({ left, right });

export const hindiMatraMatchDefaultConfig = (): TextMatchConfig => ({
  pairs: ["ा", "ि", "ी", "ु", "े"].map((m) => pair(m)),
  mixRight: true,
  instruction: "मात्रा को उसके शब्द से मिलाओ (Match the matra with its word):",
});

/** A new row takes the first matra no row uses yet, with its starting word. */
function nextPair(pairs: TextMatchPair[]): TextMatchPair {
  const used = new Set(pairs.map((x) => x.left));
  return pair(MATRA_PICKER.find((m) => !used.has(m)) ?? MATRA_PICKER[0]);
}

function MatraPicker({ value, onPick }: { value: string; onPick: (sign: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Matra">
      {MATRA_PICKER.map((m) => (
        <button
          key={m}
          type="button"
          aria-label={m}
          aria-pressed={value === m}
          onClick={() => onPick(m)}
          className={`h-8 w-8 rounded-md border text-lg font-bold leading-none ${
            value === m ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-800 hover:border-indigo-400"
          }`}
        >
          {matraGlyph(m)}
        </button>
      ))}
    </div>
  );
}

function HindiMatraMatchEditor({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<TextMatchConfig>) {
  const input = "min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-semibold";
  const setPair = (i: number, patch: Partial<TextMatchPair>) =>
    onChange({ ...config, pairs: config.pairs.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_HINDI_MATRA_MATCH"
        basic={
          <>
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={config.instruction} />
            <RowList<TextMatchPair>
              label="Pairs — pick a matra, then write a word that uses it"
              rows={config.pairs}
              onChange={(pairs) => onChange({ ...config, pairs })}
              makeRow={() => nextPair(config.pairs)}
              min={2}
              max={8}
              addLabel="Add matra"
              renderRow={(row, update) => (
                <div className="space-y-1.5">
                  <MatraPicker
                    value={row.left}
                    // an empty word gets a starting word for the matra picked
                    onPick={(left) => update({ ...row, left, right: row.right.trim() ? row.right : STARTER_WORDS[left] ?? "" })}
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="w-8 text-center text-xl font-bold text-slate-700">{matraGlyph(row.left)}</span>
                    <span className="text-xs text-slate-400">↔</span>
                    <input aria-label="Word" value={row.right} onChange={(e) => update({ ...row, right: e.target.value })} className={input} />
                  </div>
                  {wordMissesMatra(row.left, row.right) && <p className="text-xs font-semibold text-amber-700">यह शब्द इस मात्रा का नहीं है</p>}
                </div>
              )}
            />
          </>
        }
        advanced={
          <>
            <ToggleRow
              label="Mix up the words"
              hint="Always mixed the same way, and never left straight across"
              checked={config.mixRight}
              onChange={(mixRight) => onChange({ ...config, mixRight })}
            />
            <Field label="Pictures beside the words (optional)">
              <div className="space-y-1.5">
                {config.pairs.map((x, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="w-8 text-center text-base font-bold text-slate-500">{matraGlyph(x.left)}</span>
                    <span className="flex-1 truncate font-semibold">{x.right}</span>
                    {x.rightClipartId && (
                      <button type="button" className="text-slate-400 hover:text-red-600" onClick={() => setPair(i, { rightClipartId: undefined })}>
                        remove
                      </button>
                    )}
                    <PictureChip clipartId={x.rightClipartId} onPick={(id) => setPair(i, { rightClipartId: id })} label={`Picture ${i + 1}`} />
                  </div>
                ))}
              </div>
            </Field>
          </>
        }
      />
      <PreviewBox>
        <TextMatchColumns config={config} leftDisplay={matraCell} showKey />
      </PreviewBox>
    </div>
  );
}

function HindiMatraMatchPrint({ config, instructionText, numberLabel, marks }: KindergartenPrintProps<TextMatchConfig>) {
  return (
    <ActivityFrame numberLabel={numberLabel} instruction={instructionText || config.instruction} marks={marks}>
      <TextMatchColumns config={config} leftDisplay={matraCell} />
    </ActivityFrame>
  );
}

export const hindiMatraMatchPlugin: KindergartenActivityPlugin<TextMatchConfig> = {
  ...textMatchPlugin,
  type: "KDG_HINDI_MATRA_MATCH",
  label: "मात्रा मिलाओ – match the matra to its word",
  shortLabel: "मात्रा मिलाओ",
  category: "hindi",
  description: "Matra signs in one column, words in the other – ि ↔ किताब – the child joins each matra to the word that uses it.",
  defaultConfig: hindiMatraMatchDefaultConfig,
  // a word that misses its matra is only a warning in the editor: a teacher may want a trick row
  validateConfig: validTextMatch,
  renderEditor: HindiMatraMatchEditor,
  renderPrint: HindiMatraMatchPrint,
  halfWidth: (config) => config.pairs.every((x) => !x.leftClipartId && !x.rightClipartId && x.right.length <= 8),
  getSummary: (config) => config.pairs.map((x) => `${matraGlyph(x.left)}–${x.right}`).join(", "),
};
