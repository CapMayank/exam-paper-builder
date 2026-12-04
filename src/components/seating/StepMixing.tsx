"use client";

import { useState } from "react";
import { CLASS_PALETTE } from "./classColors";
import { OptionsForm } from "./OptionsForm";
import type { SeatingPlan } from "./useSeatingPlan";
import { applyMixing, availablePresets, isSpread, PRESET_TITLES, recommendedPreset, type Lanes } from "./wizard";

/** A bench drawn with coloured seats: one colour per class taking part. */
function Bench({ lanes, colors }: { lanes: Lanes; colors: string[] }) {
  const seats = Array.from({ length: lanes * 2 }, (_, i) => colors[i % lanes] ?? CLASS_PALETTE[i % lanes]);
  return (
    <span className="flex gap-1" aria-hidden>
      {seats.map((c, i) => <span key={i} className="h-7 w-7 rounded-md border border-slate-400" style={{ background: c }} />)}
    </span>
  );
}

/** Step 3: how students are mixed. The simple controls write the same options as "More choices". */
export function StepMixing({ plan, colors }: { plan: SeatingPlan; colors: Record<string, string> }) {
  const { arr, options, setOptions, rooms, busy, onPatch, changePins } = plan;
  const [more, setMore] = useState(false);
  const n = arr.classes.length;
  const presets = availablePresets(n);
  const recommended = recommendedPreset(n);
  const swatches = arr.classes.map((c) => colors[c]);
  const spread = isSpread(options, arr.classes);
  return (
    <section className="space-y-4" aria-label="Mixing">
      <h2 className="font-display text-xl font-semibold text-slate-900">How should students be mixed?</h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {presets.map((l) => (
          <li key={l}>
            <button
              type="button"
              aria-pressed={options.lanes === l}
              onClick={() => setOptions(applyMixing(options, arr.classes, { lanes: l }))}
              className={`relative flex h-full w-full flex-col items-start gap-3 rounded-xl border-2 p-4 text-left transition ${options.lanes === l ? "border-indigo-600 bg-indigo-50" : "border-slate-200 bg-white hover:border-slate-300"}`}
            >
              <Bench lanes={l} colors={swatches} />
              <span className="font-semibold text-slate-900">{PRESET_TITLES[l]}</span>
              {l === recommended && <span className="badge badge-success">Recommended</span>}
            </button>
          </li>
        ))}
      </ul>

      <label className="inline-flex items-center gap-2 text-sm text-slate-800">
        <input type="checkbox" checked={spread} onChange={(e) => setOptions(applyMixing(options, arr.classes, { spread: e.target.checked }))} />
        Spread every class over all rooms
      </label>
      {spread && (
        <label className="-mt-2 ml-6 flex items-start gap-2 text-sm text-slate-800">
          <input type="checkbox" className="mt-0.5" checked={options.scatter === false} onChange={(e) => setOptions({ ...options, scatter: !e.target.checked })} />
          <span>
            Keep roll numbers together in each room
            <span className="block text-xs text-slate-500">
              {options.scatter === false ? "A room gets an unbroken run of each class, like 601 to 605. Tidier lists." : "Now roll numbers are mixed between rooms, like 603, 611 and 640 in one room. Tick for tidier lists."}
            </span>
          </span>
        </label>
      )}

      <div>
        <button type="button" className="btn btn-sm" aria-expanded={more} onClick={() => setMore((v) => !v)}>{more ? "Fewer choices" : "More choices"}</button>
      </div>
      {more && (
        <OptionsForm
          options={options}
          onChange={setOptions}
          classes={arr.classes}
          rooms={rooms}
          pinCount={arr.pins.length}
          keepApart={arr.keepApart}
          onKeepApart={(keepApart) => void onPatch(arr.id, { keepApart })}
          onClearPins={() => changePins([])}
          busy={busy}
        />
      )}
    </section>
  );
}
