"use client";

import { AlertTriangle, Check } from "lucide-react";
import { useState } from "react";
import { expandClass } from "@/lib/seating/rolls";
import { studentCount } from "./arrangements";
import type { SeatingPlan } from "./useSeatingPlan";

const count = (r: Parameters<typeof expandClass>[0]) => {
  try {
    return expandClass(r).length;
  } catch {
    return 0;
  }
};

/** Step 1: which classes sit this exam together. */
export function StepClasses({ plan, colors }: { plan: SeatingPlan; colors: Record<string, string> }) {
  const { arr, view, busy, pickedClasses, classOwner, allClasses, diff, missingEnrolment, patch, onPatch } = plan;
  // from the optimistic picks, so the total follows the ticks at once
  const students = studentCount(view.classes.filter((c) => pickedClasses.includes(c.className)));
  const [name, setName] = useState(arr.name);
  const [nameFor, setNameFor] = useState(arr.name);
  if (nameFor !== arr.name) {
    setNameFor(arr.name);
    setName(arr.name);
  }
  return (
    <section className="space-y-4" aria-label="Classes">
      <h2 className="font-display text-xl font-semibold text-slate-900">Which classes sit this exam together?</h2>

      {diff && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>
            The date sheet now lists different classes for this exam.
            {diff.missing.length > 0 && <> Not picked here: {diff.missing.join(", ")}.</>}
            {diff.extra.length > 0 && <> Not in the date sheet: {diff.extra.join(", ")}.</>}
          </span>
        </p>
      )}
      {missingEnrolment.length > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
          No roll numbers yet for {missingEnrolment.join(", ")}. Add them on the Enrolment tab.
        </p>
      )}

      {allClasses.length === 0 ? (
        <p className="text-sm text-slate-500">Add classes on the Enrolment tab first.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {allClasses.map((c) => {
            const owner = classOwner(c);
            const on = pickedClasses.includes(c);
            const range = view.classes.find((r) => r.className === c);
            return (
              <li key={c}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={!!owner || busy}
                  title={owner ? `Already in "${owner}"` : undefined}
                  onClick={() => void patch({ classes: on ? pickedClasses.filter((x) => x !== c) : [...pickedClasses, c] })}
                  className={`relative flex h-full w-full flex-col items-start gap-1 rounded-xl border-2 p-4 text-left transition ${on ? "border-indigo-600 bg-indigo-50" : "border-slate-200 bg-white hover:border-slate-300"} ${owner ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <span className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                    <span className="h-3.5 w-3.5 rounded-sm border border-slate-400" style={{ background: colors[c] }} aria-hidden />
                    {c}
                  </span>
                  <span className="text-sm text-slate-600">{range ? `${count(range)} students` : "No roll numbers yet"}</span>
                  {owner && <span className="text-xs text-slate-500">In {owner}</span>}
                  {on && <Check size={18} className="absolute right-3 top-3 text-indigo-600" aria-label="Picked" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-sm font-medium text-slate-800" role="status">
        {pickedClasses.length === 0 ? "Pick at least one class." : `${students} ${students === 1 ? "student needs" : "students need"} a seat.`}
      </p>

      <label className="block max-w-sm">
        <span className="label">Name of this seating plan</span>
        <input
          className="input h-9 px-2 py-1"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            const n = name.trim();
            if (!n) setName(arr.name);
            else if (n !== arr.name) void onPatch(arr.id, { name: n });
          }}
        />
      </label>
    </section>
  );
}
