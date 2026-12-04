"use client";

import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Problem } from "@/lib/seating/types";

/** The checks of an arrangement. Clicking one asks the editor to show and highlight its seats. */
export function ChecksPanel({ problems, active, onSelect, hideWhenClear = false }: {
  problems: Problem[];
  active: Problem | null;
  onSelect: (p: Problem | null) => void;
  hideWhenClear?: boolean;
}) {
  if (problems.length === 0) {
    if (hideWhenClear) return null;
    return (
      <p className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
        <CheckCircle2 size={16} className="shrink-0" /> All checks pass.
      </p>
    );
  }
  return (
    <ul className="space-y-1" aria-label="Checks">
      {problems.map((p, i) => {
        const error = p.level === "error";
        const on = active === p;
        return (
          <li key={`${p.code}-${i}`}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(on ? null : p)}
              className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"} ${on ? "ring-2 ring-amber-400" : ""}`}
            >
              {error ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
              <span>{p.message}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
