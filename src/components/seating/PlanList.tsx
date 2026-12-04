"use client";

import { Trash2 } from "lucide-react";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import { planStatus } from "./wizard";

/** One card per seating plan: name, class chips, room count and a plain status line. */
export function PlanList({ view, colors, busy, onOpen, onDelete }: {
  view: SeatingView;
  colors: Record<string, string>;
  busy: boolean;
  onOpen: (a: ArrangementView) => void;
  onDelete: (a: ArrangementView) => void;
}) {
  return (
    <ul className="space-y-3" aria-label="Seating plans">
      {view.arrangements.map((a) => {
        const status = planStatus(a, view);
        return (
          <li key={a.id} className="card flex flex-wrap items-center gap-4" aria-label={`Seating plan ${a.name}`}>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="font-semibold text-slate-900">{a.name}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {a.classes.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-sm border border-slate-400" style={{ background: colors[c] }} aria-hidden />
                    Class {c}
                  </span>
                ))}
                {a.classes.length === 0 && <span className="text-xs text-slate-500">No classes picked yet</span>}
                <span className="text-xs text-slate-500">· {a.roomIds.length} {a.roomIds.length === 1 ? "room" : "rooms"}</span>
              </div>
              <p className={`text-sm ${status.tone === "bad" ? "font-medium text-red-700" : status.tone === "ok" ? "text-emerald-700" : "text-slate-500"}`}>{status.text}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpen(a)}>Open</button>
              <button type="button" className="btn btn-sm btn-danger" aria-label={`Delete ${a.name}`} disabled={busy} onClick={() => onDelete(a)}><Trash2 size={14} /></button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
