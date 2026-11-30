"use client";

/** Count the pictures in each row and join them with the matching number (or its name). */
import { EditorShell, InstructionField, NumberStepper, PictureChip, RowList, ToggleRow } from "../editor-kit";
import { AddItemTile, EditablePicture, EditableText, itemKey, RemovableItem, useEditOnPage } from "../edit-on-page";
import { rightColumnOrder } from "../components/MatchingCanvas";
import { numberWord } from "../numberWords";
import type { KindergartenActivityPlugin, KindergartenEditorProps, KindergartenPrintProps, PictureMatchPair } from "../types";
import { ActivityFrame, Art, PreviewBox, RowNumber } from "./_shared";

export interface CountMatchRow {
  /** Clipart id or an uploaded picture's URL. */
  clipartId: string;
  count: number;
}

export interface CountMatchConfig {
  rows: CountMatchRow[]; // 3–6 rows, count 1–10
  useWords: boolean;
  instruction: string;
}

const MIN_ROWS = 3;
const MAX_ROWS = 6;

export const countMatchDefaultConfig = (): CountMatchConfig => ({
  rows: [
    { clipartId: "apple", count: 3 },
    { clipartId: "ball", count: 5 },
    { clipartId: "star", count: 2 },
    { clipartId: "fish", count: 4 },
  ],
  useWords: false,
  instruction: "Count and match with the correct number:",
});

/** Columns of pictures in a row's cluster, so the cluster stays compact. */
export function clusterColumns(n: number): number {
  if (n <= 2) return Math.max(1, n);
  if (n <= 4) return 2;
  if (n <= 6) return 3;
  return 4;
}

const answerText = (n: number, useWords: boolean) => (useWords ? numberWord(n) : String(n));

/** Which row's answer prints in each right-hand place; mixed, so none sits across from its own row. */
function answerOrder(config: CountMatchConfig): number[] {
  const pairs: PictureMatchPair[] = config.rows.map((r, i) => ({ id: String(i), clipartId: r.clipartId, label: "", matchLabel: String(r.count) }));
  const order = rightColumnOrder(pairs, true);
  // mixedOrder avoids fixed places, not equal values: swap away any answer equal to its own row's count
  const n = config.rows.length;
  for (let i = 0; i < n; i++) {
    if (config.rows[order[i]].count !== config.rows[i].count) continue;
    for (let j = 0; j < n; j++) {
      if (j !== i && config.rows[order[j]].count !== config.rows[i].count && config.rows[order[i]].count !== config.rows[j].count) {
        [order[i], order[j]] = [order[j], order[i]];
        break;
      }
    }
  }
  return order;
}

const clampCount = (n: number) => Math.min(10, Math.max(1, Math.round(Number(n)) || 1));

const Dot = () => (
  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-slate-900 bg-white">
    <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
  </span>
);

export function CountMatchBody({ config: given, showKey }: { config: CountMatchConfig; showKey?: boolean }) {
  // saved or external configs may carry counts outside 1-10
  const config: CountMatchConfig = { ...given, rows: given.rows.map((r) => ({ ...r, count: clampCount(r.count) })) };
  const edit = useEditOnPage<CountMatchConfig>();
  const order = answerOrder(config);
  // one picture box size for every row, wide enough for the biggest group, so the dots line up and nothing spills
  const pictureSize = config.rows.some((r) => r.count > 6) ? 22 : 28;
  const boxWidth = Math.max(...config.rows.map((r) => clusterColumns(r.count))) * (pictureSize + 4) + 12;
  const setRow = (i: number, next: CountMatchRow) => edit?.update({ ...config, rows: config.rows.map((r, k) => (k === i ? next : r)) });
  return (
    <div>
      <div className="space-y-2.5">
        {config.rows.map((r, i) => {
          const answerRow = config.rows[order[i]];
          return (
            <RemovableItem
              key={itemKey(i, r)}
              onRemove={config.rows.length > MIN_ROWS ? () => edit?.update({ ...config, rows: config.rows.filter((_, k) => k !== i) }) : undefined}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <RowNumber n={i + 1} />
                  <EditablePicture onPick={(p) => setRow(i, { ...r, clipartId: p.clipartId ?? p.customUrl ?? r.clipartId })}>
                    <div
                      data-count-box
                      className="grid shrink-0 content-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1.5"
                      style={{ width: `${boxWidth}px`, gridTemplateColumns: `repeat(${clusterColumns(r.count)}, max-content)` }}
                    >
                      {Array.from({ length: r.count }, (_, k) => (
                        <span key={k} data-count-picture className="inline-flex">
                          <Art id={r.clipartId} size={pictureSize} />
                        </span>
                      ))}
                    </div>
                  </EditablePicture>
                  <span className="ml-3"><Dot /></span>
                </div>
                <div className="w-10 shrink-0 sm:w-14" />
                <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                  <Dot />
                  <EditableText
                    value={String(answerRow.count)}
                    label="Number"
                    onCommit={(t) => {
                      const n = Math.round(Number(t));
                      if (Number.isFinite(n) && n >= 1 && n <= 10) edit?.update({ ...config, rows: config.rows.map((x, k) => (k === order[i] ? { ...x, count: n } : x)) });
                    }}
                  >
                    <span
                      data-count-answer
                      className={`flex h-11 items-center justify-center rounded-lg border-2 border-slate-900 bg-slate-50 font-black text-slate-950 ${
                        config.useWords ? "min-w-12 px-2 text-lg" : "w-12 text-2xl"
                      }`}
                    >
                      {answerText(answerRow.count, config.useWords)}
                    </span>
                  </EditableText>
                </div>
              </div>
            </RemovableItem>
          );
        })}
      </div>
      {showKey && (
        <p className="mt-2 text-sm font-bold text-emerald-700">
          {config.rows.map((r, i) => `(${i + 1}) → ${answerText(r.count, config.useWords)}`).join("   ")}
        </p>
      )}
      {edit && (
        <div className="mt-2">
          <AddItemTile
            onAdd={() => edit.update({ ...config, rows: [...config.rows, { clipartId: config.rows[config.rows.length - 1]?.clipartId ?? "apple", count: 3 }] })}
            full={config.rows.length >= MAX_ROWS}
          />
        </div>
      )}
    </div>
  );
}

function CountMatchEditor({ config, onChange, instructionText, onInstructionChange }: KindergartenEditorProps<CountMatchConfig>) {
  return (
    <div className="space-y-4">
      <EditorShell
        memoryKey="KDG_COUNT_MATCH"
        basic={
          <>
            <InstructionField value={instructionText} onChange={onInstructionChange} defaultValue={config.instruction} />
            <RowList<CountMatchRow>
              label="Rows"
              rows={config.rows}
              onChange={(rows) => onChange({ ...config, rows })}
              makeRow={() => ({ clipartId: "apple", count: 3 })}
              min={MIN_ROWS}
              max={MAX_ROWS}
              addLabel="Add row"
              renderRow={(row, update) => (
                <div className="flex items-center gap-2">
                  <PictureChip clipartId={row.clipartId} onPick={(id) => update({ ...row, clipartId: id })} />
                  <div className="flex-1">
                    <NumberStepper label="How many" value={row.count} min={1} max={10} onChange={(count) => update({ ...row, count })} />
                  </div>
                </div>
              )}
            />
            <ToggleRow label="Show number names" hint="three instead of 3" checked={config.useWords} onChange={(useWords) => onChange({ ...config, useWords })} />
          </>
        }
      />
      <PreviewBox>
        <CountMatchBody config={config} showKey />
      </PreviewBox>
    </div>
  );
}

/** Studio panel: how many in each row and number names; pictures and numbers are changed on the page. */
function CountMatchPanel({ config, onChange }: KindergartenEditorProps<CountMatchConfig>) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <span className="block text-sm font-bold text-slate-800">How many</span>
        {config.rows.map((r, i) => (
          <NumberStepper
            key={i}
            label={`Row ${i + 1}`}
            value={r.count}
            min={1}
            max={10}
            onChange={(count) => onChange({ ...config, rows: config.rows.map((x, k) => (k === i ? { ...x, count } : x)) })}
          />
        ))}
      </div>
      <ToggleRow label="Show number names" hint="three instead of 3" checked={config.useWords} onChange={(useWords) => onChange({ ...config, useWords })} />
    </div>
  );
}

function CountMatchPrint({ config, instructionText, numberLabel, marks }: KindergartenPrintProps<CountMatchConfig>) {
  return (
    <ActivityFrame numberLabel={numberLabel} instruction={instructionText || config.instruction} marks={marks}>
      <CountMatchBody config={config} />
    </ActivityFrame>
  );
}

export const countMatchPlugin: KindergartenActivityPlugin<CountMatchConfig> = {
  type: "KDG_COUNT_MATCH",
  label: "Match pictures with their count",
  shortLabel: "Count & Match",
  category: "math",
  description: "Count the pictures in each row and join them with the matching number or number name.",
  iconName: "Hash",
  defaultConfig: countMatchDefaultConfig,
  validateConfig: (cfg) => {
    const c = cfg as CountMatchConfig;
    if (!c || !Array.isArray(c.rows) || c.rows.length < MIN_ROWS || c.rows.length > MAX_ROWS) return { valid: false, error: `Use ${MIN_ROWS} to ${MAX_ROWS} rows` };
    if (c.rows.some((r) => !Number.isInteger(r.count) || r.count < 1 || r.count > 10)) return { valid: false, error: "Each count must be from 1 to 10" };
    return { valid: true };
  },
  renderEditor: CountMatchEditor,
  renderPrint: CountMatchPrint,
  renderPanel: CountMatchPanel,
  // picture boxes are a fixed width, so only digit answers leave room for the drawing gap in half the page
  halfWidth: (config) => !config.useWords && config.rows.every((r) => r.count <= 6),
  getSummary: (config) => `Match counts: ${config.rows.map((r) => r.count).join(", ")}`,
};
