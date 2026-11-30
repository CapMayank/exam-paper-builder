"use client";

import { EditorShell, InstructionField, MoreChoices, PictureChip, PictureChoice, RowList, TextListField } from "../editor-kit";
import { AddItemTile, canRemove, EditablePicture, EditableText, itemKey, RemovableItem, TapToggle, useEditOnPage } from "../edit-on-page";

import React from "react";
import type {
  KindergartenActivityPlugin,
  KindergartenEditorProps,
  KindergartenPrintProps,
  MissingLettersConfig,
  MissingLettersItem,
} from "../types";
import { ActivityFrame, Art, PreviewBox } from "./_shared";

export const missingLettersDefaultConfig = (): MissingLettersConfig => ({
  instruction: "Look at the picture and fill in the missing letter:",
  hints: [],
  items: [
    { word: "cat", blanks: [1], clipartId: "cat" },
    { word: "dog", blanks: [2], clipartId: "dog" },
    { word: "sun", blanks: [0], clipartId: "sun" },
    { word: "cup", blanks: [1], clipartId: "cup" },
  ],
});

const mapItem = (c: MissingLettersConfig, i: number, f: (it: MissingLettersItem) => MissingLettersItem): MissingLettersConfig => ({
  ...c,
  items: c.items.map((it, k) => (k === i ? f(it) : it)),
});

/** A letter of a word made a blank for the child to write, or filled back in. */
export function toggleMissingBlank(c: MissingLettersConfig, item: number, idx: number): MissingLettersConfig {
  return mapItem(c, item, (it) => ({ ...it, blanks: it.blanks.includes(idx) ? it.blanks.filter((x) => x !== idx) : [...it.blanks, idx].sort((a, b) => a - b) }));
}

/** A retyped word, keeping the blanks that still fall inside it. */
export function setMissingWord(c: MissingLettersConfig, item: number, word: string): MissingLettersConfig {
  return mapItem(c, item, (it) => ({ ...it, word, blanks: it.blanks.filter((b) => b < word.length) }));
}

const MAX_WORDS = 8;

export function addMissingItem(c: MissingLettersConfig): MissingLettersConfig {
  if (c.items.length >= MAX_WORDS) return c;
  const last = c.items[c.items.length - 1] ?? { word: "cat", blanks: [1], clipartId: "cat" };
  return { ...c, items: [...c.items, { ...last, blanks: [...last.blanks] }] };
}

export function removeMissingItem(c: MissingLettersConfig, index: number): MissingLettersConfig {
  return c.items.length <= 1 ? c : { ...c, items: c.items.filter((_, i) => i !== index) };
}

function MissingLettersEditor({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<MissingLettersConfig>) {
  const toggleBlank = (it: MissingLettersItem, idx: number): MissingLettersItem => ({
    ...it,
    blanks: it.blanks.includes(idx) ? it.blanks.filter((x) => x !== idx) : [...it.blanks, idx].sort((a, b) => a - b),
  });

  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_MISSING_LETTERS"
        basic={
          <>
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={config.instruction} />
            <div className="space-y-1.5">
              <TextListField
                label="Use these letters (optional box above the words)"
                values={config.hints ?? []}
                onChange={(hints) => onChange({ ...config, hints })}
                placeholder="a e i o u"
                hint="Leave empty for no box."
              />
              <button
                type="button"
                onClick={() => onChange({ ...config, hints: ["a", "e", "i", "o", "u"] })}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-200"
              >
                Vowels
              </button>
            </div>
            <RowList<MissingLettersItem>
              label="Words — tap a letter to blank it"
              rows={config.items}
              onChange={(items) => onChange({ ...config, items })}
              makeRow={() => ({ word: "", blanks: [], clipartId: undefined })}
              max={8}
              addLabel="Add word"
              renderRow={(it, update) => (
                <div className="flex flex-wrap items-center gap-1.5">
                  <PictureChip clipartId={it.clipartId} onPick={(id) => update({ ...it, clipartId: id })} label="Picture clue" />
                  <input
                    aria-label="Word"
                    value={it.word}
                    maxLength={12}
                    onChange={(e) => update({ ...it, word: e.target.value, blanks: it.blanks.filter((b) => b < e.target.value.length) })}
                    className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm font-bold tracking-widest"
                    placeholder="word"
                  />
                  {it.word.split("").map((ch, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => update(toggleBlank(it, idx))}
                      aria-pressed={it.blanks.includes(idx)}
                      title="Make this letter a blank"
                      className={`flex h-8 w-8 items-center justify-center rounded-md border-2 text-sm font-bold ${
                        it.blanks.includes(idx) ? "border-dashed border-amber-500 bg-amber-50 text-amber-600" : "border-slate-800 bg-white text-slate-900"
                      }`}
                    >
                      {it.blanks.includes(idx) ? "_" : ch}
                    </button>
                  ))}
                </div>
              )}
            />
          </>
        }
      />
      <PreviewBox>
        <MissingLettersPrint config={config} instructionText={instructionText} />
      </PreviewBox>
    </div>
  );
}

function MissingLettersPrint({ config, instructionText, numberLabel, marks }: KindergartenPrintProps<MissingLettersConfig>) {
  const edit = useEditOnPage<MissingLettersConfig>();
  return (
    <ActivityFrame numberLabel={numberLabel} marks={marks} instruction={instructionText || config.instruction}>
      {!!config.hints?.length && (
        <div className="mb-2 flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-400 px-3 py-1.5">
          <span className="text-xs font-bold text-slate-600">Use these letters:</span>
          {config.hints.map((h, i) => (
            <span key={i} className="text-lg font-black text-slate-900">
              {h}
            </span>
          ))}
        </div>
      )}
      {/* two words a line fit up to about six letters; longer words get the whole width */}
      <div className={`grid gap-x-4 gap-y-3 py-1 ${config.items.some((it) => it.word.length > 6) ? "grid-cols-1" : "grid-cols-2"}`}>
        {config.items.map((it, i) => (
          <RemovableItem key={itemKey(i, it)} onRemove={edit && canRemove(config.items.length) ? () => edit.update(removeMissingItem(config, i)) : undefined}>
            <div className="flex items-center gap-3">
              {it.clipartId ? (
                <EditablePicture onPick={(p) => edit?.update(mapItem(config, i, (x) => ({ ...x, clipartId: p.clipartId ?? p.customUrl ?? x.clipartId })))}>
                  <Art id={it.clipartId} size={46} />
                </EditablePicture>
              ) : (
                edit && (
                  <EditablePicture onPick={(p) => edit.update(mapItem(config, i, (x) => ({ ...x, clipartId: p.clipartId ?? p.customUrl ?? x.clipartId })))}>
                    <span className="flex h-11 w-11 items-center justify-center rounded-md border-2 border-dashed border-indigo-300 text-center text-[10px] font-bold leading-tight text-indigo-500">Add picture</span>
                  </EditablePicture>
                )
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                {it.word.split("").map((ch, idx) => {
                  const blank = it.blanks.includes(idx);
                  return (
                    <TapToggle key={idx} on={blank} label={`Letter ${ch}`} onToggle={() => edit?.update(toggleMissingBlank(config, i, idx))}>
                      {blank ? (
                        <span className="inline-block h-9 w-9 rounded-md border-2 border-dashed border-slate-500" />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center text-2xl font-black text-slate-900">{ch}</span>
                      )}
                    </TapToggle>
                  );
                })}
                {edit && (
                  <EditableText value={it.word} label="Word" mode="popover" onCommit={(w) => edit.update(setMissingWord(config, i, w))}>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md text-sm text-indigo-500 hover:bg-indigo-50">✎</span>
                  </EditableText>
                )}
              </div>
            </div>
          </RemovableItem>
        ))}
        {edit && <AddItemTile onAdd={() => edit.update(addMissingItem(config))} full={config.items.length >= MAX_WORDS} />}
      </div>
    </ActivityFrame>
  );
}

const VOWELS = ["a", "e", "i", "o", "u"];

/** Studio panel: whether a box of letters helps the child; words, letters and pictures are changed on the page. */
function MissingLettersPanel({ config, onChange }: KindergartenEditorProps<MissingLettersConfig>) {
  const hints = config.hints ?? [];
  return (
    <div className="space-y-5">
      <PictureChoice<"SHOW" | "HIDE">
        label="Letter help box"
        value={hints.length ? "SHOW" : "HIDE"}
        options={[
          { value: "SHOW", label: "Show", preview: <span className="rounded-sm border border-dashed border-slate-500 px-1 text-xs font-black">a e i</span> },
          { value: "HIDE", label: "Hide", preview: <span className="text-xs font-black text-slate-400">—</span> },
        ]}
        onChange={(v) => onChange({ ...config, hints: v === "SHOW" ? (hints.length ? hints : VOWELS) : [] })}
      />
      <MoreChoices>
        <TextListField label="Letters in the help box" values={hints} onChange={(h) => onChange({ ...config, hints: h })} placeholder="a e i o u" hint="Leave empty for no box." />
      </MoreChoices>
    </div>
  );
}

export const missingLettersPlugin: KindergartenActivityPlugin<MissingLettersConfig> = {
  type: "KDG_MISSING_LETTERS",
  label: "Fill the Missing Letter (with picture)",
  shortLabel: "Missing Letters",
  category: "english",
  description: "Picture + word with blank boxes for the missing letters (c _ t, d _ g).",
  iconName: "Type",
  defaultConfig: missingLettersDefaultConfig,
  validateConfig: (cfg) => {
    const c = cfg as MissingLettersConfig;
    if (!c || !Array.isArray(c.items) || c.items.length === 0) return { valid: false, error: "Add at least one word" };
    return { valid: true };
  },
  renderEditor: MissingLettersEditor,
  renderPrint: MissingLettersPrint,
  renderPanel: MissingLettersPanel,
  getSummary: (c) => `${c.items.length} words, ${c.items.reduce((n, it) => n + it.blanks.length, 0)} blanks`,
};
