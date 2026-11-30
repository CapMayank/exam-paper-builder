"use client";

/** Circle the smallest or the largest number in each row. */
import { ChoiceChips, EditorShell, InstructionField, RowList, TextListField, RowNumbersToggle } from "../editor-kit";
import { AddItemTile, EditableText, itemKey, RemovableItem, useEditOnPage } from "../edit-on-page";
import { followMode } from "../autoInstruction";
import type { KindergartenActivityPlugin, KindergartenEditorProps, KindergartenPrintProps } from "../types";
import { ActivityFrame, PreviewBox, RowNumber, showRowNumbers } from "./_shared";

export type CircleAsk = "SMALLEST" | "LARGEST";
export type CircleMode = CircleAsk | "MIXED";

export interface CircleNumberRow {
  numbers: number[]; // 3–6 numbers
  /** Used only in MIXED mode; absent means smallest. */
  ask?: CircleAsk;
}

export interface CircleNumberConfig {
  /** Print (1), (2)… before each row. Missing means on (saved worksheets get numbers too). */
  rowNumbers?: boolean;
  mode: CircleMode;
  rows: CircleNumberRow[];
  instruction: string;
}

export const INSTRUCTIONS: Record<CircleMode, string> = {
  SMALLEST: "Circle the smallest number:",
  LARGEST: "Circle the largest number:",
  MIXED: "Circle the smallest or the largest number as asked:",
};

const MIN_NUMBERS = 3;
const MAX_NUMBERS = 6;
const MAX_ROWS = 6;
const MAX_VALUE = 999;

export const circleNumberDefaultConfig = (): CircleNumberConfig => ({
  mode: "SMALLEST",
  rows: [{ numbers: [12, 5, 30] }, { numbers: [8, 21, 3] }, { numbers: [17, 9, 25] }, { numbers: [14, 40, 6] }],
  instruction: INSTRUCTIONS.SMALLEST,
});

/** The first index of the smallest or the largest number. */
export function targetIndex(numbers: number[], ask: CircleAsk): number {
  let best = 0;
  numbers.forEach((n, i) => {
    if (ask === "SMALLEST" ? n < numbers[best] : n > numbers[best]) best = i;
  });
  return best;
}

const askOf = (config: CircleNumberConfig, row: CircleNumberRow): CircleAsk => (config.mode === "MIXED" ? row.ask ?? "SMALLEST" : config.mode);

/** The config after switching mode: the instruction follows while still automatic, and MIXED rows get an `ask`. */
export function withMode(config: CircleNumberConfig, instructionText: string, mode: CircleMode): CircleNumberConfig {
  return {
    ...config,
    mode,
    instruction: followMode(instructionText || config.instruction, INSTRUCTIONS, mode),
    rows: config.rows.map((r) => ({ ...r, ask: mode === "MIXED" ? r.ask ?? "SMALLEST" : r.ask })),
  };
}

export function CircleNumberBody({ config, showKey }: { config: CircleNumberConfig; showKey?: boolean }) {
  const edit = useEditOnPage<CircleNumberConfig>();
  const setRow = (i: number, row: CircleNumberRow) => edit?.update({ ...config, rows: config.rows.map((r, k) => (k === i ? row : r)) });
  return (
    <div>
      <div className="space-y-3">
        {config.rows.map((r, i) => {
          const ask = askOf(config, r);
          const target = targetIndex(r.numbers, ask);
          return (
            <RemovableItem key={itemKey(i, r)} onRemove={config.rows.length > 1 ? () => edit?.update({ ...config, rows: config.rows.filter((_, k) => k !== i) }) : undefined}>
              <div className="flex items-center gap-3">
                {showRowNumbers(config) && <RowNumber n={i + 1} />}
                {config.mode === "MIXED" && <span className="w-20 shrink-0 text-sm font-bold text-slate-700">{ask === "SMALLEST" ? "Smallest:" : "Largest:"}</span>}
                {r.numbers.map((n, k) => (
                  <EditableText
                    key={k}
                    value={String(n)}
                    label="Number"
                    onCommit={(t) => {
                      const v = Math.round(Number(t));
                      if (Number.isFinite(v) && v >= 0 && v <= MAX_VALUE) setRow(i, { ...r, numbers: r.numbers.map((x, j) => (j === k ? v : x)) });
                    }}
                  >
                    <span
                      {...(showKey && k === target ? { "data-key-ring": "" } : {})}
                      className={`inline-flex h-10 min-w-12 items-center justify-center rounded-full px-2 text-xl font-bold text-slate-900 ${
                        showKey && k === target ? "ring-[3px] ring-emerald-600" : ""
                      }`}
                    >
                      {n}
                    </span>
                  </EditableText>
                ))}
              </div>
            </RemovableItem>
          );
        })}
      </div>
      {edit && (
        <div className="mt-2">
          <AddItemTile
            onAdd={() => edit.update({ ...config, rows: [...config.rows, { numbers: [10, 4, 22], ...(config.mode === "MIXED" ? { ask: "SMALLEST" as const } : {}) }] })}
            full={config.rows.length >= MAX_ROWS}
          />
        </div>
      )}
    </div>
  );
}

const toNumbers = (values: string[]) => values.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= MAX_VALUE).slice(0, MAX_NUMBERS);

function CircleNumberEditor({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<CircleNumberConfig>) {
  const setMode = (mode: CircleMode) => {
    const next = withMode(config, instructionText, mode);
    onChange(next);
    onInstructionChange(next.instruction);
  };
  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_CIRCLE_NUMBER"
        basic={
          <>
            <ChoiceChips<CircleMode>
              label="Circle the"
              value={config.mode}
              options={[
                { value: "SMALLEST", label: "Smallest" },
                { value: "LARGEST", label: "Largest" },
                { value: "MIXED", label: "Mixed" },
              ]}
              onChange={setMode}
            />
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={config.instruction} />
            <RowList<CircleNumberRow>
              label="Rows of numbers"
              rows={config.rows}
              onChange={(rows) => onChange({ ...config, rows })}
              makeRow={() => ({ numbers: [10, 4, 22], ...(config.mode === "MIXED" ? { ask: "SMALLEST" as const } : {}) })}
              max={MAX_ROWS}
              addLabel="Add row"
              renderRow={(row, update) => (
                <div className="space-y-1.5">
                  <TextListField
                    label={`Numbers (${MIN_NUMBERS} to ${MAX_NUMBERS})`}
                    values={row.numbers.map(String)}
                    onChange={(v) => update({ ...row, numbers: toNumbers(v) })}
                    placeholder="e.g. 12"
                    hint=""
                  />
                  {config.mode === "MIXED" && (
                    <ChoiceChips<CircleAsk>
                      label="Circle the"
                      value={row.ask ?? "SMALLEST"}
                      options={[
                        { value: "SMALLEST", label: "Smallest" },
                        { value: "LARGEST", label: "Largest" },
                      ]}
                      onChange={(ask) => update({ ...row, ask })}
                    />
                  )}
                </div>
              )}
            />
            <RowNumbersToggle config={config} onChange={onChange} />
          </>
        }
      />
      <PreviewBox>
        <CircleNumberBody config={config} showKey />
      </PreviewBox>
    </div>
  );
}

/** Studio panel: which to circle, and for mixed worksheets which each row asks; numbers are typed on the page. */
function CircleNumberPanel({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<CircleNumberConfig>) {
  const setMode = (mode: CircleMode) => {
    const next = withMode(config, instructionText, mode);
    onChange(next);
    onInstructionChange(next.instruction);
  };
  return (
    <div className="space-y-5">
      <ChoiceChips<CircleMode>
        label="Circle the"
        value={config.mode}
        options={[
          { value: "SMALLEST", label: "Smallest" },
          { value: "LARGEST", label: "Largest" },
          { value: "MIXED", label: "Mixed" },
        ]}
        onChange={setMode}
      />
      {config.mode === "MIXED" &&
        config.rows.map((r, i) => (
          <ChoiceChips<CircleAsk>
            key={i}
            label={`Row ${i + 1}`}
            value={r.ask ?? "SMALLEST"}
            options={[
              { value: "SMALLEST", label: "Smallest" },
              { value: "LARGEST", label: "Largest" },
            ]}
            onChange={(ask) => onChange({ ...config, rows: config.rows.map((x, k) => (k === i ? { ...x, ask } : x)) })}
          />
        ))}
      <RowNumbersToggle config={config} onChange={onChange} />
    </div>
  );
}

function CircleNumberPrint({ config, instructionText, numberLabel, marks }: KindergartenPrintProps<CircleNumberConfig>) {
  return (
    <ActivityFrame numberLabel={numberLabel} instruction={instructionText || config.instruction} marks={marks}>
      <CircleNumberBody config={config} />
    </ActivityFrame>
  );
}

export const circleNumberPlugin: KindergartenActivityPlugin<CircleNumberConfig> = {
  type: "KDG_CIRCLE_NUMBER",
  label: "Circle the smallest / largest number",
  shortLabel: "Circle Smallest / Largest",
  category: "math",
  description: "Rows of numbers; the child circles the smallest or the largest in each row.",
  iconName: "Hash",
  defaultConfig: circleNumberDefaultConfig,
  validateConfig: (cfg) => {
    const c = cfg as CircleNumberConfig;
    if (!c || !Array.isArray(c.rows) || c.rows.length === 0) return { valid: false, error: "Add at least one row" };
    if (c.rows.some((r) => !Array.isArray(r.numbers) || r.numbers.length < MIN_NUMBERS || r.numbers.length > MAX_NUMBERS || r.numbers.some((n) => !Number.isInteger(n) || n < 0))) {
      return { valid: false, error: `Each row needs ${MIN_NUMBERS} to ${MAX_NUMBERS} whole numbers` };
    }
    return { valid: true };
  },
  renderEditor: CircleNumberEditor,
  renderPrint: CircleNumberPrint,
  renderPanel: CircleNumberPanel,
  halfWidth: (config) => config.rows.every((r) => r.numbers.length <= 4),
  getSummary: (config) => `${config.mode.toLowerCase()}: ${config.rows.map((r) => r.numbers.join(" ")).join(" | ")}`,
};
