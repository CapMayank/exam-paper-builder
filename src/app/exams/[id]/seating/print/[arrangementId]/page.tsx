"use client";

import { AlertTriangle, ArrowLeft, Lock, Printer } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { useExamsGate } from "@/components/exams/useExamsGate";
import { classRanges, takenRooms } from "@/components/seating/arrangements";
import { assignClassColors } from "@/components/seating/classColors";
import { headerText, parsePrintQuery, PRINT_KINDS, printQueryString, type PrintQuery } from "@/components/seating/printPage";
import { AbsenteeSheets, ClassListSheet, LayoutSheets, PRINT_CSS, RoomListSheet } from "@/components/seating/PrintSheets";
import { EmptyState, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { todayIST } from "@/lib/exams/dates";
import type { ExamView } from "@/lib/exams/types";
import { checkArrangement } from "@/lib/seating/checks";
import type { SeatingView } from "@/lib/seating/server";

/** Four printouts of one arrangement revision: class list, room list, seating layout, absentee sheet. */
export default function SeatingPrintPage({ params }: { params: Promise<{ id: string; arrangementId: string }> }) {
  const { id, arrangementId } = use(params);
  const gate = useExamsGate();
  const [exam, setExam] = useState<ExamView | null>(null);
  const [view, setView] = useState<SeatingView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [q, setQState] = useState<PrintQuery | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    setQState(parsePrintQuery(window.location.search));
  }, []);
  const setQ = (next: PrintQuery) => {
    setQState(next);
    window.history.replaceState(null, "", `${window.location.pathname}?${printQueryString(next)}`);
  };

  useEffect(() => {
    if (gate.state !== "allowed") return;
    const fail = (e: unknown) => setLoadError(e instanceof Error ? e.message : "Could not load the seating plan");
    api<ExamView>(`/api/exams/${id}`).then(setExam, fail);
    api<SeatingView>(`/api/exams/${id}/seating`).then(setView, fail);
  }, [gate.state, id]);

  const arr = view?.arrangements.find((a) => a.id === arrangementId) ?? null;
  const wanted = q?.rev ?? null;
  const rev = useMemo(() => {
    if (!arr) return null;
    if (wanted !== null) return arr.revisions.find((r) => r.number === wanted) ?? null;
    return arr.revisions.find((r) => r.id === arr.currentRevisionId) ?? arr.revisions[arr.revisions.length - 1] ?? null;
  }, [arr, wanted]);
  const ranges = useMemo(() => (arr && view ? classRanges(arr, view.classes) : []), [arr, view]);
  const colors = useMemo(() => assignClassColors(view?.classes.map((c) => c.className) ?? [], ranges.map((c) => c.className)), [view, ranges]);
  const problems = useMemo(
    () => (arr && rev && view ? checkArrangement({ classes: ranges, rooms: rev.rooms, seats: rev.seats, keepApart: arr.keepApart, pins: arr.pins, taken: takenRooms(arr, view) }) : []),
    [arr, rev, ranges, view],
  );

  if (gate.state === "forbidden") {
    return (
      <main className="mx-auto max-w-lg p-10">
        <EmptyState icon={Lock} title="You don't have access" description="Seating lists are printed by Admins and Exam Cell." />
      </main>
    );
  }
  if (loadError) {
    return (
      <main className="mx-auto max-w-lg p-10">
        <EmptyState icon={Lock} title="This seating plan could not be opened" description={loadError} action={<Link href={`/exams/${id}/seating?tab=arrangements`} className="btn btn-secondary">Back to seating</Link>} />
      </main>
    );
  }
  if (gate.state === "loading" || !exam || !view || !q) {
    return (
      <main className="flex min-h-screen items-center justify-center text-slate-500">
        <Spinner size="lg" />
      </main>
    );
  }
  const back = `/exams/${id}/seating?tab=arrangements`;
  if (!arr || !rev) {
    return (
      <main className="mx-auto max-w-lg p-10">
        <EmptyState
          icon={Lock}
          title={!arr ? "Seating plan not found" : "Version not found"}
          description={!arr ? "It may have been deleted." : "Save the draft first, or pick a revision that exists."}
          action={<Link href={back} className="btn btn-secondary">Back to seating</Link>}
        />
      </main>
    );
  }

  const errors = problems.filter((p) => p.level === "error");
  const warnings = problems.filter((p) => p.level === "warning");
  const header = headerText({ examName: exam.name, arrangementName: arr.name, revision: rev.number, title: q.title, today: todayIST() });
  const common = { header, classes: ranges, rooms: rev.rooms, seats: rev.seats };
  const set = (patch: Partial<PrintQuery>) => setQ({ ...q, ...patch, rev: rev.number });
  const check = (label: string, key: "colour" | "doorBoard" | "invigilator") => (
    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
      <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={q[key]} onChange={(e) => set({ [key]: e.target.checked })} />
      {label}
    </label>
  );

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <style>{PRINT_CSS}</style>

      <div className="no-print sticky top-0 z-50 border-b border-slate-300 bg-white/95 px-6 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link href={back} className="btn btn-ghost btn-sm text-slate-600 hover:text-slate-900">
              <ArrowLeft size={16} /> Back to seating
            </Link>
            <span className="font-display font-semibold text-slate-800">{arr.name}</span>
            <select className="input h-8 py-0 text-sm" aria-label="Version" value={rev.number} onChange={(e) => set({ rev: Number(e.target.value) })}>
              {arr.revisions.map((r) => (
                <option key={r.id} value={r.number}>Version {r.number}{r.id === arr.currentRevisionId ? " (in use)" : ""}</option>
              ))}
            </select>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Printout">
              {PRINT_KINDS.map((k) => (
                <button
                  key={k.kind}
                  type="button"
                  aria-pressed={q.kind === k.kind}
                  onClick={() => set({ kind: k.kind })}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${q.kind === k.kind ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
                >
                  {k.label}
                </button>
              ))}
            </div>
            {q.kind === "layout" && check("Colour", "colour")}
            {q.kind === "layout" && check("Door", "doorBoard")}
            {q.kind === "absentee" && check("Invigilator lines", "invigilator")}
            <input className="input h-8 w-48 py-0 text-sm" aria-label="Custom title" placeholder="Title (optional)" maxLength={80} value={q.title} onChange={(e) => set({ title: e.target.value })} />
          </div>
          {errors.length === 0 && (
            <button type="button" className="btn btn-primary" onClick={() => window.print()} autoFocus>
              <Printer size={15} /> Print / Save as PDF
            </button>
          )}
        </div>
        {warnings.length > 0 && (
          <details className="mt-2 text-xs text-amber-800">
            <summary className="cursor-pointer font-semibold">{warnings.length} {warnings.length === 1 ? "warning" : "warnings"} (not printed)</summary>
            <ul className="mt-1 list-disc pl-5">
              {warnings.map((w, i) => <li key={i}>{w.message}</li>)}
            </ul>
          </details>
        )}
      </div>

      {errors.length > 0 ? (
        <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-red-200 bg-red-50 p-5 text-red-900" role="alert">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} /> Version {rev.number} has problems, so it cannot be printed.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {errors.map((p, i) => <li key={i}>{p.message}</li>)}
          </ul>
          <Link href={back} className="btn btn-secondary mt-4">Fix it in seating</Link>
        </div>
      ) : (
        <div className="py-8 print:p-0">
          {q.kind === "class" && <ClassListSheet {...common} />}
          {q.kind === "room" && <RoomListSheet {...common} />}
          {q.kind === "layout" && <LayoutSheets {...common} colors={colors} colour={q.colour} doorBoard={q.doorBoard} />}
          {q.kind === "absentee" && <AbsenteeSheets {...common} invigilator={q.invigilator} />}
        </div>
      )}
    </div>
  );
}
