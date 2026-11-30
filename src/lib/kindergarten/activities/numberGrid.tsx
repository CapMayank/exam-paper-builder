"use client";

import { ChoiceChips, EditorShell, Field, InstructionField, MoreChoices, NumberStepper, PictureChoice } from "../editor-kit";
import { EditableInstruction, TapToggle, useEditOnPage } from "../edit-on-page";

import React from "react";
import { MathSquareGrid } from "../components/MathSquareGrid";
import { BareFrameContext, PreviewBox } from "./_shared";
import { blankPattern, decadeLead, gridOrder, gridShape, numberCells, type BlankPattern, type GridDirection } from "../gridPlacement";
import type {
  KindergartenActivityPlugin,
  KindergartenEditorProps,
  KindergartenPrintProps,
  NumberGridCell,
  NumberGridConfig,
} from "../types";

export const numberGridDefaultConfig = (): NumberGridConfig => {
  const startNumber = 1;
  const endNumber = 50;
  const columns = 10;
  const cells: NumberGridCell[] = [];

  for (let n = startNumber; n <= endNumber; n++) {
    // Leave some cells blank for students to fill in
    const isBlank = n % 2 === 0;
    cells.push({ value: n, isBlank });
  }

  return {
    startNumber,
    endNumber,
    columns,
    fillDirection: "COLUMN",
    descending: false,
    step: 1,
    cells,
    instruction: "Fill in the missing numbers in the grid (1 to 50):",
  };
};

/** The grid with one box blanked or filled in. */
export function toggleGridCell(config: NumberGridConfig, index: number): NumberGridConfig {
  return { ...config, cells: config.cells.map((c, i) => (i === index ? { ...c, isBlank: !c.isBlank } : c)) };
}

/** New range or pattern; a hand-made pattern keeps the blanks it had for numbers still in range. */
export function rebuildGrid(config: NumberGridConfig, start: number, end: number, next: BlankPattern | "CUSTOM", desc: boolean): NumberGridConfig {
  const lo = Math.min(start, end);
  const hi = Math.max(start, end);
  let cells: NumberGridCell[];
  if (next === "CUSTOM") {
    const was = new Map(config.cells.map((c) => [Number(c.value), c.isBlank]));
    cells = numberCells(lo, hi, "NONE", desc).map((c) => ({ ...c, isBlank: was.get(c.value) ?? false }));
  } else {
    cells = numberCells(lo, hi, next, desc);
  }
  return { ...config, startNumber: lo, endNumber: hi, descending: desc, cells };
}

const BLANK_OPTIONS: { value: BlankPattern; label: string }[] = [
  { value: "NONE", label: "None" },
  { value: "ALTERNATE", label: "Every 2nd" },
  { value: "EVERY_THIRD", label: "Every 3rd" },
  { value: "ALL_BLANK", label: "All but first" },
];

const PRESETS: { label: string; start: number; end: number; columns: number; pattern: BlankPattern; descending?: boolean }[] = [
  { label: "1–20, half missing", start: 1, end: 20, columns: 5, pattern: "ALTERNATE" },
  { label: "1–50, half missing", start: 1, end: 50, columns: 5, pattern: "ALTERNATE" },
  { label: "1–100, half missing", start: 1, end: 100, columns: 10, pattern: "ALTERNATE" },
  { label: "Write 1–50", start: 1, end: 50, columns: 5, pattern: "ALL_BLANK" },
  { label: "Write 100 → 1", start: 1, end: 100, columns: 10, pattern: "ALL_BLANK", descending: true },
];

function NumberGridEditor({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<NumberGridConfig>) {
  const pattern = blankPattern(config.cells);
  const direction = config.fillDirection ?? "ROW";
  const lead = direction === "COLUMN" ? decadeLead(config.cells) : 0;
  const shape = gridShape(config.cells.length, config.columns, direction, lead);
  const columnOptions = [5, 10].includes(config.columns) ? [5, 10] : [config.columns, 5, 10].sort((a, b) => a - b);

  const rebuild = (start: number, end: number, next: BlankPattern | "CUSTOM" = pattern, desc: boolean = !!config.descending) =>
    onChange(rebuildGrid(config, start, end, next, desc));
  const toggleCell = (index: number) => onChange(toggleGridCell(config, index));

  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_NUMBER_GRID"
        basic={
          <>
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={config.instruction} />
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    onChange({ ...config, startNumber: p.start, endNumber: p.end, columns: p.columns, fillDirection: p.descending ? "ROW" : "COLUMN", descending: !!p.descending, cells: numberCells(p.start, p.end, p.pattern, p.descending) })
                  }
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <NumberStepper label="From" value={config.startNumber} min={0} max={100} onChange={(n) => rebuild(n, config.endNumber)} />
            <NumberStepper label="To" value={config.endNumber} min={1} max={100} onChange={(n) => rebuild(config.startNumber, n)} />
            <ChoiceChips<BlankPattern | "CUSTOM">
              label="Numbers left blank"
              value={pattern}
              onChange={(p) => rebuild(config.startNumber, config.endNumber, p)}
              options={pattern === "CUSTOM" ? [...BLANK_OPTIONS, { value: "CUSTOM", label: "Picked by hand" }] : BLANK_OPTIONS}
            />
          </>
        }
        advanced={
          <>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <input type="checkbox" checked={!!config.descending} onChange={(e) => rebuild(config.startNumber, config.endNumber, pattern, e.target.checked)} />
              Count backwards (100 → 1)
            </label>
            <ChoiceChips<GridDirection>
              label="Count"
              value={direction}
              onChange={(fillDirection) => onChange({ ...config, fillDirection })}
              options={[
                { value: "COLUMN", label: "↓ Down each column" },
                { value: "ROW", label: "→ Across each row" },
              ]}
            />
            {/* counting down, each column is one ten (1–10, 11–20 …), so the count of columns follows the range */}
            {direction === "ROW" && (
              <ChoiceChips<number>
                label="Columns"
                value={config.columns}
                onChange={(columns) => onChange({ ...config, columns })}
                options={columnOptions.map((n) => ({ value: n, label: String(n) }))}
              />
            )}
            <Field label="Tap a box to blank it or fill it in" hint={`${config.cells.filter((c) => c.isBlank).length} blanks`}>
              <div className="grid max-h-64 overflow-y-auto rounded-md border-2 border-slate-900 bg-white" style={{ gridTemplateColumns: `repeat(${Math.max(1, shape.columns)}, minmax(0, 1fr))` }}>
                {gridOrder(config.cells.length, config.columns, direction, lead).map((idx, pos) => {
                  const cell = idx === null ? undefined : config.cells[idx];
                  if (!cell || idx === null) return <span key={pos} className="aspect-square border-r border-b border-slate-200 bg-slate-50" />;
                  return (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => toggleCell(idx)}
                      aria-pressed={cell.isBlank}
                      aria-label={`${cell.value}${cell.isBlank ? " (blank)" : ""}`}
                      className={`aspect-square border-r border-b border-slate-200 text-center text-xs font-bold transition-colors ${
                        cell.isBlank ? "bg-amber-50 text-amber-500 hover:bg-amber-100" : "bg-white text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      {cell.isBlank ? "·" : cell.value}
                    </button>
                  );
                })}
              </div>
            </Field>
          </>
        }
      />
      <PreviewBox>
        <MathSquareGrid cells={config.cells} columns={config.columns} direction={direction} />
      </PreviewBox>
    </div>
  );
}

/** Tiny grid picture of a blank pattern, for the panel's tiles. */
function MiniGrid({ blank }: { blank: (i: number) => boolean }) {
  return (
    <span className="grid grid-cols-5 gap-px">
      {Array.from({ length: 15 }).map((_, i) => (
        <span key={i} className={`h-2 w-2 ${blank(i) ? "bg-white ring-1 ring-slate-400" : "bg-slate-700"}`} />
      ))}
    </span>
  );
}

const BLANK_PREVIEW: Record<BlankPattern, (i: number) => boolean> = {
  NONE: () => false,
  ALTERNATE: (i) => Math.floor(i / 5) % 2 === 1,
  EVERY_THIRD: (i) => i % 3 === 2,
  ALL_BLANK: (i) => i % 5 !== 0,
};

/** Rows of a ten-box grid, one per ten numbers (a picture of how big the grid will be). */
function RangePreview({ count }: { count: number }) {
  const rows = Math.min(10, Math.max(1, Math.ceil(count / 10)));
  return (
    <span className="flex flex-col gap-px">
      {Array.from({ length: rows }).map((_, i) => (
        <span key={i} className="block h-0.5 w-8 bg-slate-700" style={{ height: rows > 5 ? 2 : 4 }} />
      ))}
    </span>
  );
}

const RANGES = [
  { value: "1-20", label: "1–20", start: 1, end: 20 },
  { value: "1-50", label: "1–50", start: 1, end: 50 },
  { value: "1-100", label: "1–100", start: 1, end: 100 },
];

/** Studio panel: which numbers and which are blank up front; boxes are tapped on the page itself. */
function NumberGridPanel({ config, onChange }: KindergartenEditorProps<NumberGridConfig>) {
  const pattern = blankPattern(config.cells);
  const direction = config.fillDirection ?? "ROW";
  const desc = !!config.descending;
  const range = `${config.startNumber}-${config.endNumber}`;
  const ranges = RANGES.some((r) => r.value === range)
    ? RANGES
    : [...RANGES, { value: range, label: `${config.startNumber}–${config.endNumber}`, start: config.startNumber, end: config.endNumber }];
  const columnOptions = [5, 10].includes(config.columns) ? [5, 10] : [config.columns, 5, 10].sort((a, b) => a - b);
  return (
    <div className="space-y-5">
      <PictureChoice
        label="Which numbers"
        value={range}
        options={ranges.map((r) => ({ value: r.value, label: r.label, preview: <RangePreview count={r.end - r.start + 1} /> }))}
        onChange={(v) => {
          const r = ranges.find((x) => x.value === v)!;
          onChange({ ...rebuildGrid(config, r.start, r.end, pattern, desc), columns: r.end - r.start >= 50 ? 10 : 5 });
        }}
      />
      <PictureChoice<BlankPattern | "CUSTOM">
        label="Which are blank"
        value={pattern}
        options={[
          ...BLANK_OPTIONS.map((o) => ({ value: o.value, label: o.label, preview: <MiniGrid blank={BLANK_PREVIEW[o.value]} /> })),
          ...(pattern === "CUSTOM" ? [{ value: "CUSTOM" as const, label: "Picked by hand", preview: <MiniGrid blank={(i) => i === 3 || i === 7 || i === 11} /> }] : []),
        ]}
        onChange={(p) => onChange(rebuildGrid(config, config.startNumber, config.endNumber, p, desc))}
      />
      <MoreChoices>
        <NumberStepper label="From" value={config.startNumber} min={0} max={100} onChange={(n) => onChange(rebuildGrid(config, n, config.endNumber, pattern, desc))} />
        <NumberStepper label="To" value={config.endNumber} min={1} max={100} onChange={(n) => onChange(rebuildGrid(config, config.startNumber, n, pattern, desc))} />
        <ChoiceChips<GridDirection>
          label="Count"
          value={direction}
          onChange={(fillDirection) => onChange({ ...config, fillDirection })}
          options={[
            { value: "COLUMN", label: "↓ Down each column" },
            { value: "ROW", label: "→ Across each row" },
          ]}
        />
        <ChoiceChips<"UP" | "DOWN">
          label="Order"
          value={desc ? "DOWN" : "UP"}
          onChange={(o) => onChange(rebuildGrid(config, config.startNumber, config.endNumber, pattern, o === "DOWN"))}
          options={[
            { value: "UP", label: "1 → 100" },
            { value: "DOWN", label: "100 → 1" },
          ]}
        />
        {direction === "ROW" && (
          <ChoiceChips<number>
            label="Columns"
            value={config.columns}
            onChange={(columns) => onChange({ ...config, columns })}
            options={columnOptions.map((n) => ({ value: n, label: String(n) }))}
          />
        )}
      </MoreChoices>
    </div>
  );
}

function NumberGridPrint({
  config,
  instructionText,
  numberLabel,
  marks,
}: KindergartenPrintProps<NumberGridConfig>) {
  const edit = useEditOnPage<NumberGridConfig>();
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

      <MathSquareGrid
        cells={config.cells}
        columns={config.columns}
        direction={config.fillDirection ?? "ROW"}
        wrapCell={
          edit
            ? (box, i) => (
                <TapToggle on={config.cells[i].isBlank} label={String(config.cells[i].value)} onToggle={() => edit.update(toggleGridCell(config, i))}>
                  {box}
                </TapToggle>
              )
            : undefined
        }
      />
    </div>
  );
}

export const numberGridPlugin: KindergartenActivityPlugin<NumberGridConfig> = {
  type: "KDG_NUMBER_GRID",
  label: "Number Writing Grid (1 to 50 / 1 to 100)",
  shortLabel: "Number Grid",
  category: "math",
  description: "Math square boxes for numbers 1 to 100 with blank cells for students to fill in.",
  iconName: "Grid",
  defaultConfig: numberGridDefaultConfig,
  legacyDefaults: { fillDirection: "ROW" },
  validateConfig: (cfg) => {
    if (!cfg || typeof cfg !== "object") return { valid: false, error: "Invalid config" };
    return { valid: true };
  },
  renderEditor: NumberGridEditor,
  renderPrint: NumberGridPrint,
  renderPanel: NumberGridPanel,
  // up to 5 columns (≤ 75 mm at 15 mm/cell) fit half of 182 mm without shrinking boxes
  halfWidth: (config) => {
    if (!Array.isArray(config.cells) || config.cells.length === 0) return false;
    const direction = config.fillDirection ?? "ROW";
    const lead = direction === "COLUMN" ? decadeLead(config.cells) : 0;
    const { columns } = gridShape(config.cells.length, config.columns, direction, lead);
    return columns >= 1 && columns <= 5;
  },
  minScale: () => 0.75,
  getSummary: (config) => {
    return `Numbers ${config.startNumber} to ${config.endNumber} (${config.columns} cols)`;
  },
};
