"use client";

import { CameraOff } from "lucide-react";
import { useState } from "react";
import { matchesSearch } from "@/lib/admitCards/selection";
import type { Student } from "@/lib/admitCards/students";

export type PrintMode = "all" | "range" | "pick";
const MODES: [PrintMode, string][] = [
  ["all", "All"],
  ["range", "Roll range"],
  ["pick", "Pick"],
];

/** Chooses which students get a card: a mode switch, optional roll range, and a searchable tick list. */
export function StudentPicker({
  students,
  ticked,
  mode,
  from,
  to,
  missingPhoto,
  onMode,
  onRange,
  onToggle,
  onSetMany,
  onClear,
}: {
  students: Student[];
  ticked: Set<number>;
  mode: PrintMode;
  from: string;
  to: string;
  missingPhoto: (s: Student) => boolean;
  onMode: (m: PrintMode) => void;
  onRange: (from: string, to: string) => void;
  onToggle: (roll: number) => void;
  onSetMany: (rolls: number[]) => void;
  onClear: () => void;
}) {
  const [query, setQuery] = useState("");
  const shown = students.filter((s) => matchesSearch(s, query));
  return (
    <div className="space-y-2.5 text-sm">
      <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-slate-300" role="group" aria-label="Print which cards">
        {MODES.map(([m, label]) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            className={`py-1.5 text-xs font-semibold transition ${mode === m ? "bg-slate-800 text-white" : "bg-white text-slate-700 hover:bg-slate-100"}`}
            onClick={() => onMode(m)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "range" && (
        <div className="flex items-center gap-2">
          <input className="input py-1.5 text-sm" inputMode="numeric" placeholder="From roll" aria-label="From roll number" value={from} onChange={(e) => onRange(e.target.value, to)} />
          <span className="text-xs text-slate-500">to</span>
          <input className="input py-1.5 text-sm" inputMode="numeric" placeholder="To roll" aria-label="To roll number" value={to} onChange={(e) => onRange(from, e.target.value)} />
        </div>
      )}
      {mode === "all" && <p className="text-xs text-slate-500">Every student in the file gets a card. Untick anyone to leave them out.</p>}
      {mode === "pick" && <p className="text-xs text-slate-500">Tick the students who need a card.</p>}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center gap-1 border-b border-slate-200 p-1.5">
          <input className="input min-w-0 flex-1 py-1 text-sm" placeholder="Search name or roll" aria-label="Search students" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" className="btn btn-ghost btn-sm whitespace-nowrap px-2 text-xs" onClick={() => onSetMany(shown.map((s) => s.roll))}>Tick all</button>
          <button type="button" className="btn btn-ghost btn-sm px-2 text-xs" onClick={onClear}>Clear</button>
        </div>
        <ul className="max-h-72 overflow-y-auto">
          {shown.map((s) => (
            <li key={s.row}>
              <label className="flex cursor-pointer items-center gap-2 px-2.5 py-1 hover:bg-slate-50">
                <input type="checkbox" checked={ticked.has(s.roll)} onChange={() => onToggle(s.roll)} />
                <span className="w-[4.75rem] shrink-0 tabular-nums text-xs text-slate-500">{s.roll}</span>
                <span className="min-w-0 flex-1 truncate" title={s.name}>{s.name}</span>
                {missingPhoto(s) && <CameraOff size={14} className="flex-none text-rose-600" aria-label="No photo" />}
              </label>
            </li>
          ))}
          {shown.length === 0 && <li className="px-2.5 py-2 text-slate-500">No students match.</li>}
        </ul>
      </div>
    </div>
  );
}
