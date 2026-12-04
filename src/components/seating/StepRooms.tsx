"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { roomSeatCount } from "./roomEdit";
import type { SeatingPlan } from "./useSeatingPlan";
import { seatCount, shift, studentCount } from "./arrangements";
import { capacityText } from "./wizard";

/** Step 2: which rooms, in the order they fill. */
export function StepRooms({ plan }: { plan: SeatingPlan }) {
  const { arr, view, busy, pickedRooms, pickedClasses, taken, patch } = plan;
  // from the optimistic picks, so the total follows the ticks at once
  const seats = seatCount(view.rooms.filter((r) => pickedRooms.includes(r.id)));
  const students = studentCount(view.classes.filter((c) => pickedClasses.includes(c.className)));
  const cap = capacityText(seats, students, pickedRooms.length);
  return (
    <section className="space-y-4" aria-label="Rooms">
      <h2 className="font-display text-xl font-semibold text-slate-900">Which rooms will you use?</h2>
      {view.rooms.length === 0 ? (
        <p className="text-sm text-slate-500">Build rooms on the Rooms tab first.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {view.rooms.map((r) => {
            const i = pickedRooms.indexOf(r.id);
            const on = i >= 0;
            const by = taken.get(r.id);
            return (
              <li key={r.id}>
                <div className={`relative flex h-full flex-col gap-1 rounded-xl border-2 p-4 ${on ? "border-indigo-600 bg-indigo-50" : "border-slate-200 bg-white"} ${by && !on ? "opacity-50" : ""}`}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={busy || (!!by && !on)}
                    title={by && !on ? `Used by "${by}" at the same time` : undefined}
                    onClick={() => void patch({ roomIds: on ? pickedRooms.filter((x) => x !== r.id) : [...pickedRooms, r.id] })}
                    className="flex flex-1 flex-col items-start gap-1 text-left disabled:cursor-not-allowed"
                  >
                    <span className="text-lg font-semibold text-slate-900">{r.name}</span>
                    <span className="text-sm text-slate-600">{roomSeatCount(r.layout.tables)} seats</span>
                    {by && <span className="text-xs text-red-700">{on ? `Also used by "${by}" at the same time` : `In ${by}, at the same time`}</span>}
                  </button>
                  {on && (
                    <>
                      <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white" title="Fill number" aria-label={`Fills number ${i + 1}`}>{i + 1}</span>
                      <span className="flex items-center gap-1 pt-1">
                        <button type="button" className="btn btn-sm btn-ghost" aria-label={`Fill ${r.name} earlier`} disabled={i === 0 || busy} onClick={() => void patch({ roomIds: shift(pickedRooms, i, -1) })}><ArrowLeft size={14} /> Fill earlier</button>
                        <button type="button" className="btn btn-sm btn-ghost" aria-label={`Fill ${r.name} later`} disabled={i === pickedRooms.length - 1 || busy} onClick={() => void patch({ roomIds: shift(pickedRooms, i, 1) })}>Fill later <ArrowRight size={14} /></button>
                      </span>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className={`rounded-lg border px-3 py-2 text-sm font-medium ${cap.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`} role="status">
        {cap.text}
      </p>

      {!arr.blockId && (
        <details className="rounded-xl border border-slate-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-medium text-slate-800">Is another seating plan running at the same time?</summary>
          <div className="mt-2 space-y-1">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {view.arrangements.filter((o) => o.id !== arr.id).map((o) => (
                <label key={o.id} className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={arr.sameTimeAs.includes(o.id)}
                    onChange={(e) => void patch({ sameTimeAs: e.target.checked ? [...arr.sameTimeAs, o.id] : arr.sameTimeAs.filter((x) => x !== o.id) })}
                  />
                  {o.name}
                </label>
              ))}
              {view.arrangements.length < 2 && <p className="text-sm text-slate-500">There are no other seating plans.</p>}
            </div>
            <p className="text-xs text-slate-500">Plans at the same time cannot share a room.</p>
          </div>
        </details>
      )}
    </section>
  );
}
