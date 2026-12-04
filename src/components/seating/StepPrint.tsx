"use client";

import { Check, ClipboardList, DoorOpen, LayoutGrid, Users, type LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { checkArrangement } from "@/lib/seating/checks";
import { parsePrintQuery, printUrl, type PrintKind } from "./printPage";
import type { SeatingPlan } from "./useSeatingPlan";
import { blocking } from "./wizard";

const CARDS: { kind: PrintKind; title: string; hint: string; icon: LucideIcon }[] = [
  { kind: "class", title: "Class list", hint: "For the notice board", icon: Users },
  { kind: "room", title: "Room list", hint: "For each room door", icon: DoorOpen },
  { kind: "layout", title: "Seating plan", hint: "A picture of each room", icon: LayoutGrid },
  { kind: "absentee", title: "Absentee sheet", hint: "For invigilators", icon: ClipboardList },
];

/** Step 5: the four printouts of the version being shown. */
export function StepPrint({ plan }: { plan: SeatingPlan }) {
  const { arr, examId, ranges, taken, draft, busy, stale } = plan;
  const rev = plan.shownRev ?? plan.current ?? arr.revisions[arr.revisions.length - 1] ?? null;
  const bad = useMemo(
    () => (rev ? blocking(checkArrangement({ classes: ranges, rooms: rev.rooms, seats: rev.seats, keepApart: arr.keepApart, pins: arr.pins, taken })).length > 0 : false),
    [rev, ranges, arr.keepApart, arr.pins, taken],
  );
  if (!rev) return <p className="text-sm text-slate-500">Save a version on step 4 first.</p>;
  return (
    <section className="space-y-4" aria-label="Print">
      <h2 className="font-display text-xl font-semibold text-slate-900">Save and print</h2>
      <p className="text-sm text-slate-600">Printing version {rev.number}{rev.id === arr.currentRevisionId ? ", the one in use" : ""}.</p>
      {draft && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
          You have a newer seating that is not saved yet.
          <button type="button" className="btn btn-sm" disabled={busy || stale} onClick={() => void plan.save()}><Check size={14} /> Save this version</button>
        </p>
      )}
      {bad && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="status">Fix the problems on step 4 first.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((c) => {
          const Icon = c.icon;
          const body = (
            <>
              <Icon size={28} className="text-indigo-600" aria-hidden />
              <span className="text-lg font-semibold text-slate-900">{c.title}</span>
              <span className="text-sm text-slate-600">{bad ? "Fix the problems on step 4 first" : c.hint}</span>
            </>
          );
          return (
            <li key={c.kind}>
              {bad ? (
                <span aria-disabled="true" className="flex h-full cursor-not-allowed flex-col items-start gap-1 rounded-xl border-2 border-slate-200 bg-white p-4 opacity-50">{body}</span>
              ) : (
                <a
                  href={printUrl(examId, arr.id, { ...parsePrintQuery(`kind=${c.kind}`), rev: rev.number })}
                  target="_blank"
                  rel="noopener"
                  className="flex h-full flex-col items-start gap-1 rounded-xl border-2 border-slate-200 bg-white p-4 transition hover:border-indigo-400"
                >
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
