"use client";

import {
  ChoiceChips,
  EditorShell,
  Field,
  InstructionField,
  NumberStepper,
  TextListField,
} from "../editor-kit";

import { ActivityFrame, PreviewBox } from "./_shared";
import React from "react";
import type {
  KindergartenActivityPlugin,
  KindergartenEditorProps,
  KindergartenPrintProps,
  SequenceChainConfig,
  SequenceChainItem,
} from "../types";

export const sequenceChainDefaultConfig = (): SequenceChainConfig => {
  return {
    theme: "CATERPILLAR",
    instruction: "Fill in the missing letters in the caterpillar's body:",
    items: [
      { value: "A", isBlank: false },
      { value: "B", isBlank: true },
      { value: "C", isBlank: false },
      { value: "D", isBlank: true },
      { value: "E", isBlank: false },
      { value: "F", isBlank: true },
      { value: "G", isBlank: false },
    ],
  };
};

const FIGURE_COUNT_LABEL: Partial<Record<SequenceChainConfig["theme"], string>> = {
  ICE_CREAM: "How many cones",
  FLOWER: "How many flowers",
  BALLOONS: "How many bunches",
  STAIRS: "How many staircases",
};

function figureStepperValue(figures?: number): number {
  return figures !== undefined && Number.isInteger(figures)
    ? Math.min(4, Math.max(1, figures))
    : 1;
}

/** Generate items from a number range while preserving existing chain settings such as theme and figure count. */
export function applyChainRange(config: SequenceChainConfig, start: number, end: number): SequenceChainConfig {
  return { ...config, items: chainFromRange(start, end), rowBreak: "TENS" };
}

function RangeForm({ config, onChange }: { config: SequenceChainConfig; onChange: (c: SequenceChainConfig) => void }) {
  const [start, setStart] = React.useState("50");
  const [end, setEnd] = React.useState("31");
  const a = Number(start);
  const b = Number(end);
  const valid = start.trim() !== "" && end.trim() !== "" && Number.isFinite(a) && Number.isFinite(b);
  const capped = valid && Math.abs(Math.round(b) - Math.round(a)) + 1 > MAX_CHAIN_ITEMS;
  const input = "h-9 w-20 rounded-lg border border-slate-300 px-2 text-sm font-bold text-slate-900";
  return (
    <Field label="Make from a range" hint={`A chain holds at most ${MAX_CHAIN_ITEMS} items`}>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold text-slate-600">
          Start
          <input type="number" value={start} onChange={(e) => setStart(e.target.value)} className={`${input} mt-1 block`} />
        </label>
        <label className="text-xs font-bold text-slate-600">
          End
          <input type="number" value={end} onChange={(e) => setEnd(e.target.value)} className={`${input} mt-1 block`} />
        </label>
        <button
          type="button"
          disabled={!valid}
          onClick={() => onChange(applyChainRange(config, a, b))}
          className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-bold text-white disabled:opacity-40"
        >
          Make
        </button>
      </div>
      {capped && (
        <p className="mt-1 text-xs font-bold text-amber-600">
          That is more than {MAX_CHAIN_ITEMS}, so only the first {MAX_CHAIN_ITEMS} numbers are made.
        </p>
      )}
    </Field>
  );
}

function SequenceChainEditor({
  config,
  onChange,
  instructionText,
  onInstructionChange,
}: KindergartenEditorProps<SequenceChainConfig>) {
  const setValues = (values: string[]) => {
    // keep each item's blank choice by position; new items alternate like before
    const items: SequenceChainItem[] = values.map((value, idx) => ({
      value,
      isBlank: config.items[idx]?.isBlank ?? idx % 2 === 1,
    }));
    onChange({ ...config, items });
  };
  const toggleBlank = (idx: number) =>
    onChange({
      ...config,
      items: config.items.map((it, i) =>
        i === idx ? { ...it, isBlank: !it.isBlank } : it,
      ),
    });
  const figureLabel = FIGURE_COUNT_LABEL[config.theme];

  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_SEQUENCE_CHAIN"
        basic={
          <>
            <InstructionField
              value={instructionText}
              onChange={onInstructionChange}
              defaultValue={config.instruction}
            />
            {figureLabel && (
              <NumberStepper
                label={figureLabel}
                value={figureStepperValue(config.figures)}
                min={1}
                max={4}
                onChange={(figures) => onChange({ ...config, figures })}
              />
            )}
            <RangeForm config={config} onChange={onChange} />
            <TextListField
              label="Items in order"
              values={config.items.map((i) => i.value)}
              onChange={setValues}
              placeholder="A B C D or 1 2 3 4"
            />
            <Field
              label="Tap an item to make it a blank"
              hint={`${config.items.filter((i) => i.isBlank).length} blanks`}
            >
              <div className="flex flex-wrap gap-1.5">
                {config.items.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleBlank(idx)}
                    aria-pressed={item.isBlank}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                      item.isBlank
                        ? "border-dashed border-amber-500 bg-amber-50 text-amber-600"
                        : "border-slate-900 bg-white text-slate-950"
                    }`}
                  >
                    {item.isBlank ? "_" : item.value}
                  </button>
                ))}
              </div>
            </Field>
          </>
        }
        advanced={
          <ChoiceChips<SequenceChainConfig["theme"]>
            label="Theme"
            value={config.theme}
            onChange={(theme) => onChange({ ...config, theme })}
            options={[
              { value: "CATERPILLAR", label: "Caterpillar" },
              { value: "TRAIN", label: "Train" },
              { value: "BUBBLES", label: "Bubbles" },
              { value: "APPLES", label: "Apples on a branch" },
              { value: "ICE_CREAM", label: "Ice cream cone" },
              { value: "WORM", label: "Worm" },
              { value: "FLOWER", label: "Flower" },
              { value: "BALLOONS", label: "Balloons" },
              { value: "STAIRS", label: "Stairs" },
            ]}
          />
        }
      />
      <PreviewBox>
        <SequenceChainPrint config={config} instructionText={instructionText} />
      </PreviewBox>
    </div>
  );
}

const MAX_FIGURE_PARTS = 8;
/** A bunch of balloons stays narrow enough for a half-width column. */
export const MAX_BALLOONS_PER_BUNCH = 4;
const MAX_STAIRS_STEPS = 10;

const FIGURE_CAPS: Partial<Record<SequenceChainConfig["theme"], number>> = {
  ICE_CREAM: MAX_FIGURE_PARTS,
  FLOWER: MAX_FIGURE_PARTS,
  BALLOONS: MAX_BALLOONS_PER_BUNCH,
  STAIRS: MAX_STAIRS_STEPS,
};

type Entry = { item: SequenceChainItem; idx: number };

export const MAX_CHAIN_ITEMS = 60;

/** Most items per single figure when printing a figure chain in half the page. */
const HALF_WIDTH_CAP: Partial<Record<SequenceChainConfig["theme"], number>> = {
  ICE_CREAM: MAX_FIGURE_PARTS,
  FLOWER: MAX_FIGURE_PARTS,
  BALLOONS: MAX_BALLOONS_PER_BUNCH,
  STAIRS: 5,
};

/** Most items across 2 side-by-side figures that fit half of the 182 mm print width without wrapping. */
const HALF_WIDTH_TWO_CAP: Partial<Record<SequenceChainConfig["theme"], number>> = {
  ICE_CREAM: MAX_FIGURE_PARTS * 2,
  FLOWER: 0, // 2 flowers (392px) exceed the ~290px inner half-width body
  BALLOONS: 3,
  STAIRS: 4,
};

/**
 * Short enough to share a row with another half-width activity:
 * - Figure themes: 1 figure within its half-width cap, or 2 figures that fit side-by-side in half width.
 * - Row themes: longest printed row has at most 5 items.
 */
export function sequenceChainHalfWidth(config: SequenceChainConfig): boolean {
  if (!Array.isArray(config.items) || config.items.length === 0) return false;
  const cap = HALF_WIDTH_CAP[config.theme];
  if (cap !== undefined) {
    const groups = figureGroups(config.items, config.theme, config.figures);
    if (groups.length === 1) return groups[0].length <= cap;
    if (groups.length === 2) {
      return groups.every((g) => g.length <= cap) && config.items.length <= (HALF_WIDTH_TWO_CAP[config.theme] ?? 0);
    }
    return false;
  }
  const rows = config.rowBreak === "TENS" ? tensRows(config.items) : evenRows(config.items);
  return rows.length >= 1 && Math.max(...rows.map((r) => r.length)) <= 5;
}

/** Every number from start to end (either direction); only the first is written, the rest are blanks. */
export function chainFromRange(start: number, end: number): SequenceChainItem[] {
  if (!Number.isFinite(start) || !Number.isFinite(end)) return [];
  const a = Math.round(start);
  const b = Math.round(end);
  const step = b >= a ? 1 : -1;
  const count = Math.min(Math.abs(b - a) + 1, MAX_CHAIN_ITEMS);
  return Array.from({ length: count }, (_, i) => ({ value: String(a + i * step), isBlank: i > 0 }));
}

/** Even lines of at most ten, as the chain has always been split. */
function evenRows<T>(items: T[]): T[][] {
  const lines = Math.max(1, Math.ceil(items.length / 10));
  const perRow = Math.max(1, Math.ceil(items.length / lines));
  return Array.from({ length: lines }, (_, r) => items.slice(r * perRow, (r + 1) * perRow));
}

/**
 * Rows that end at a number ending in 1 when counting down (50..41 | 40..31) or in 0 when counting up
 * (1..10 | 11..20). Judged from the values; a chain that is not all whole numbers splits evenly.
 */
export function tensRows<T extends SequenceChainItem>(items: T[]): T[][] {
  const nums = items.map((i) => (/^\d+$/.test(i.value.trim()) ? Number(i.value) : NaN));
  if (items.length === 0 || nums.some((x) => Number.isNaN(x))) return evenRows(items);
  const down = nums.length > 1 && nums[1] < nums[0];
  const endDigit = down ? 1 : 0;
  const rows: T[][] = [];
  let row: T[] = [];
  items.forEach((item, i) => {
    row.push(item);
    if (nums[i] % 10 === endDigit && i < items.length - 1) {
      rows.push(row);
      row = [];
    }
  });
  if (row.length) rows.push(row);
  return rows;
}


/** What a figure part shows: the value, nothing when blank (the child writes it), or the value faintly in the key. */
function partText(item: SequenceChainItem, showKey?: boolean) {
  if (!item.isBlank) return item.value;
  return showKey ? <span className="text-slate-400">{item.value}</span> : null;
}

const partAttrs = (item: SequenceChainItem) => ({
  "data-chain-item": "",
  "data-blank": item.isBlank ? "" : undefined,
});

const outline = (item: SequenceChainItem) =>
  `border-3 bg-white border-slate-900 ${item.isBlank ? "border-dashed" : ""}`;

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/**
 * Split items into consecutive groups for figure themes.
 * Without a valid positive integer `figures`, keeps the legacy fixed-cap chunk split;
 * with `figures`, distributes evenly across min(clamp(figures, 1..4), items.length) figures
 * and splits any over-cap group into chunks of the theme's cap.
 */
export function figureGroups<T>(
  items: readonly T[],
  theme: SequenceChainConfig["theme"],
  figures?: number,
): T[][] {
  if (items.length === 0) return [];
  const cap = FIGURE_CAPS[theme];
  if (cap === undefined) return [items.slice()];
  if (figures === undefined || !Number.isInteger(figures) || figures < 1) {
    return chunks(items, cap);
  }
  const n = Math.min(4, Math.max(1, figures));
  const k = Math.min(n, items.length);
  const base = Math.floor(items.length / k);
  const extra = items.length % k;
  const groups: T[][] = [];
  let offset = 0;
  for (let i = 0; i < k; i++) {
    const size = base + (i < extra ? 1 : 0);
    const group = items.slice(offset, offset + size);
    offset += size;
    if (group.length > cap) {
      groups.push(...chunks(group, cap));
    } else {
      groups.push(group);
    }
  }
  return groups;
}

function IceCreamFigure({ entries, figures, showKey }: { entries: Entry[]; figures?: number; showKey?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-8 px-2 py-4">
      {figureGroups(entries, "ICE_CREAM", figures).map((cone, c) => (
        <div key={c} data-cone="" className="flex w-24 flex-col-reverse items-center">
          <svg viewBox="0 0 60 70" className="h-20 w-16 shrink-0" aria-hidden>
            <polygon points="4,2 56,2 30,68" fill="white" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
            <g stroke="#0f172a" strokeWidth="1.5">
              <line x1="14" y1="2" x2="38" y2="40" />
              <line x1="30" y1="2" x2="46" y2="26" />
              <line x1="46" y1="2" x2="22" y2="40" />
              <line x1="30" y1="2" x2="14" y2="26" />
              <line x1="9" y1="22" x2="51" y2="22" />
              <line x1="18" y1="42" x2="42" y2="42" />
            </g>
          </svg>
          {cone.map(({ item, idx }) => (
            <div
              key={idx}
              {...partAttrs(item)}
              className={`relative z-10 -mb-2 flex h-11 w-20 items-center justify-center rounded-full text-2xl font-black text-slate-950 ${outline(item)}`}
            >
              {partText(item, showKey)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function FlowerFigure({ entries, figures, showKey }: { entries: Entry[]; figures?: number; showKey?: boolean }) {
  const size = 11.5; // rem
  const petal = 3.6;
  const radius = 3.9;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6 px-2 py-4">
      {figureGroups(entries, "FLOWER", figures).map((flower, f) => (
        <div key={f} data-flower="" className="relative shrink-0" style={{ width: `${size}rem`, height: `${size}rem` }}>
          <div
            aria-hidden
            className="absolute rounded-full border-3 border-slate-900 bg-white"
            style={{ width: "3rem", height: "3rem", left: `${size / 2 - 1.5}rem`, top: `${size / 2 - 1.5}rem` }}
          />
          {flower.map(({ item, idx }, k) => {
            const a = (k / flower.length) * 2 * Math.PI;
            const cx = size / 2 + radius * Math.sin(a);
            const cy = size / 2 - radius * Math.cos(a);
            return (
              <div
                key={idx}
                {...partAttrs(item)}
                className={`absolute flex items-center justify-center rounded-full text-2xl font-black text-slate-950 ${outline(item)}`}
                style={{ width: `${petal}rem`, height: `${petal}rem`, left: `${cx - petal / 2}rem`, top: `${cy - petal / 2}rem` }}
              >
                {partText(item, showKey)}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function BalloonsFigure({ entries, figures, showKey }: { entries: Entry[]; figures?: number; showKey?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-6 px-2 py-4">
      {figureGroups(entries, "BALLOONS", figures).map((bunch, b) => {
        const k = bunch.length;
        return (
          <div key={b} data-bunch="" className="min-w-0 max-w-full shrink" style={{ width: `${k * 4.25}rem` }}>
            <div className="flex">
              {bunch.map(({ item, idx }) => (
                <div key={idx} className="flex min-w-0 flex-1 justify-center">
                  <div
                    {...partAttrs(item)}
                    className={`flex h-[4.5rem] w-full max-w-14 items-center justify-center rounded-[50%_50%_50%_50%/45%_45%_55%_55%] text-2xl font-black text-slate-950 ${outline(item)}`}
                  >
                    {partText(item, showKey)}
                  </div>
                </div>
              ))}
            </div>
            <svg viewBox={`0 0 ${k * 100} 60`} preserveAspectRatio="none" className="block h-14 w-full" aria-hidden>
              {bunch.map(({ idx }, i) => (
                <line
                  key={idx}
                  x1={i * 100 + 50}
                  y1="0"
                  x2={k * 50}
                  y2="60"
                  stroke="#0f172a"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          </div>
        );
      })}
    </div>
  );
}

function StairsFigure({ entries, figures, showKey }: { entries: Entry[]; figures?: number; showKey?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-6 px-2 py-4">
      {figureGroups(entries, "STAIRS", figures).map((flight, f) => (
        <div
          key={f}
          data-stairs=""
          className="flex min-w-0 max-w-full shrink items-end"
          style={{ width: `${flight.length * 3.75}rem` }}
        >
          {flight.map(({ item, idx }, i) => (
            <div
              key={idx}
              {...partAttrs(item)}
              className={`-ml-[3px] flex min-w-0 max-w-[4.75rem] flex-1 items-start justify-center pt-1 text-2xl font-black text-slate-950 first:ml-0 ${outline(item)}`}
              style={{ height: `${3 + i * 1.4}rem` }}
            >
              {partText(item, showKey)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SequenceChainBody({ config, showKey }: { config: SequenceChainConfig; showKey?: boolean }) {
  const entries: Entry[] = config.items.map((item, idx) => ({ item, idx }));
  if (config.theme === "ICE_CREAM") return <IceCreamFigure entries={entries} figures={config.figures} showKey={showKey} />;
  if (config.theme === "FLOWER") return <FlowerFigure entries={entries} figures={config.figures} showKey={showKey} />;
  if (config.theme === "BALLOONS") return <BalloonsFigure entries={entries} figures={config.figures} showKey={showKey} />;
  if (config.theme === "STAIRS") return <StairsFigure entries={entries} figures={config.figures} showKey={showKey} />;

  const apples = config.theme === "APPLES";
  const worm = config.theme === "WORM";
  // room the caterpillar head / engine takes at the start of the first line; later lines are indented to match
  const headRem =
    config.theme === "CATERPILLAR" ? 4.25 : config.theme === "TRAIN" ? 5.25 : worm ? 4 : 0;
  // the worm's tail has its own fixed room after the last circle, so every circle stays the same size
  const tailRem = worm ? 1 : 0;
  const split = config.rowBreak === "TENS" ? tensRows(entries.map((e) => e.item)) : evenRows(entries.map((e) => e.item));
  const rows = split.map((r, i) => {
    const offset = split.slice(0, i).reduce((sum, prev) => sum + prev.length, 0);
    return entries.slice(offset, offset + r.length);
  });
  const perRow = Math.max(1, ...rows.map((r) => r.length));
  const bubbleText = perRow <= 7 ? "text-2xl" : "text-xl";
  // Chain: up to 10 bubbles a line, shrunk to fit it; a longer chain is split into even lines, each bubble the same size
  return (
    <div className="space-y-4 px-2 py-4">
      {rows.map((row, r) => (
        <div key={r} className="flex items-center">
          {r === 0 ? (
            <>
              {config.theme === "CATERPILLAR" && (
                <div className="relative mr-1 shrink-0 w-16 h-16 rounded-full border-3 border-slate-900 bg-white flex flex-col items-center justify-center text-slate-900 shadow-xs">
                  {/* Antennae */}
                  <div className="absolute -top-3.5 left-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-slate-900 rounded-tr-full" />
                  <div className="absolute -top-3.5 right-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-slate-900 rounded-tl-full" />
                  {/* Eyes */}
                  <div className="flex gap-2.5 mb-0.5">
                    <div className="w-2 h-2 rounded-full bg-slate-900" />
                    <div className="w-2 h-2 rounded-full bg-slate-900" />
                  </div>
                  {/* Smile */}
                  <div className="w-5 h-2.5 border-b-2 border-slate-900 rounded-b-full" />
                </div>
              )}
              {/* Worm head: a plain circle with eyes and a smile */}
              {worm && (
                <div
                  data-worm-head=""
                  className="mr-1 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border-3 border-slate-900 bg-white"
                >
                  <div className="mb-0.5 flex gap-2.5">
                    <div className="h-2 w-2 rounded-full bg-slate-900" />
                    <div className="h-2 w-2 rounded-full bg-slate-900" />
                  </div>
                  <div className="h-2.5 w-5 rounded-b-full border-b-2 border-slate-900" />
                </div>
              )}
              {/* Train Engine if theme is TRAIN */}
              {config.theme === "TRAIN" && (
                <div className="mr-1 shrink-0 w-20 h-16 border-3 border-slate-900 rounded-lg bg-white flex flex-col items-center justify-between p-1">
                  <div className="flex justify-between w-full px-1">
                    <div className="w-3 h-4 bg-slate-900" />
                    <div className="w-5 h-4 border border-slate-900 rounded-xs" />
                  </div>
                  <span className="text-[10px] font-black tracking-widest text-slate-900">
                    ENGINE
                  </span>
                  <div className="flex gap-2">
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-900" />
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-900" />
                  </div>
                </div>
              )}
            </>
          ) : (
            headRem > 0 && (
              <div
                className="shrink-0"
                style={{ width: `${headRem}rem` }}
                aria-hidden
              />
            )
          )}
          {row.map(({ item, idx }) => (
            <div
              key={idx}
              className="flex max-w-[4.75rem] items-center"
              style={{ width: `calc((100% - ${headRem + tailRem}rem) / ${perRow})` }}
            >
              {/* Connecting link; on the apple theme it is the branch */}
              <div className={`w-3 shrink-0 bg-slate-900 ${apples ? "h-1.5" : "h-1"}`} />

              {/* Bubble (an apple with a stem when hanging from the branch) */}
              <div
                data-apple={apples ? "" : undefined}
                {...(worm ? partAttrs(item) : {})}
                className={`relative aspect-square min-w-0 flex-1 border-3 border-slate-900 flex items-center justify-center font-black ${
                  apples ? "rounded-[50%_50%_45%_45%/40%_40%_60%_60%]" : "rounded-full"
                } ${bubbleText} ${
                  item.isBlank
                    ? "bg-slate-50/60 border-dashed border-slate-400"
                    : "bg-white text-slate-950"
                }`}
              >
                {apples && <span aria-hidden className="absolute -top-2.5 left-1/2 h-2.5 w-0.5 bg-slate-900" />}
                {item.isBlank ? (
                  showKey && worm ? (
                    <span className="text-slate-400">{item.value}</span>
                  ) : (
                    <span className="text-slate-300 text-xs font-mono select-none">
                      •
                    </span>
                  )
                ) : (
                  item.value
                )}
              </div>
            </div>
          ))}
          {/* The worm's tail tapers off the last circle, outside the items' widths */}
          {worm && r === rows.length - 1 && (
            <div
              data-worm-tail=""
              aria-hidden
              className="h-4 w-4 shrink-0 bg-slate-900"
              style={{ clipPath: "polygon(0 0, 100% 50%, 0 100%)" }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function SequenceChainPrint({
  config,
  instructionText,
  numberLabel,
  marks,
}: KindergartenPrintProps<SequenceChainConfig>) {
  return (
    <ActivityFrame numberLabel={numberLabel} instruction={instructionText || config.instruction} marks={marks}>
      <SequenceChainBody config={config} />
    </ActivityFrame>
  );
}

export const sequenceChainPlugin: KindergartenActivityPlugin<SequenceChainConfig> =
  {
    type: "KDG_SEQUENCE_CHAIN",
    label: "Missing Sequence Chain (Caterpillar / Train / Cone / Flower)",
    shortLabel: "Missing Sequence",
    category: "general",
    description:
      "Connected chain of letters or numbers with cute caterpillar or train bubbles for missing fill-ins.",
    iconName: "TrendingUp",
    defaultConfig: sequenceChainDefaultConfig,
    validateConfig: (cfg) => {
      if (!cfg || typeof cfg !== "object")
        return { valid: false, error: "Invalid config" };
      return { valid: true };
    },
    renderEditor: SequenceChainEditor,
    renderPrint: SequenceChainPrint,
    halfWidth: sequenceChainHalfWidth,
    getSummary: (config) => {
      return `${config.theme} (${config.items.length} bubbles, ${config.items.filter((i) => i.isBlank).length} missing)`;
    },
  };
