"use client";

import { AlertTriangle, ArrowLeft, Lock, Printer } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { useExamsGate } from "@/components/exams/useExamsGate";
import { headerText, parsePrintQuery, PRINT_KINDS, printQueryString, type PrintQuery } from "@/components/seating/printPage";
import { AbsenteeSheets, ClassListSheet, PRINT_CSS, RoomListSheet } from "@/components/seating/PrintSheets";
import { EmptyState, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import { todayIST } from "@/lib/exams/dates";
import type { ExamView } from "@/lib/exams/types";
import { manualProblems, manualToSeating } from "@/lib/seating/manual";
import type { ManualSheet } from "@/lib/seating/manualServer";

// a manual sheet has no room drawings, so there is no seating-layout printout
const KINDS = PRINT_KINDS.filter((k) => k.kind !== "layout");

/** The class list, room list and absentee sheet of a seating plan typed in by hand. */
export default function ManualSheetPrintPage({ params }: { params: Promise<{ id: string; sheetId: string }> }) {
  const { id, sheetId } = use(params);
  const gate = useExamsGate();
  const [exam, setExam] = useState<ExamView | null>(null);
  const [sheet, setSheet] = useState<ManualSheet | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [q, setQState] = useState<PrintQuery | null>(null);

  useEffect(() => {
    const parsed = parsePrintQuery(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    setQState(parsed.kind === "layout" ? { ...parsed, kind: "class" } : parsed);
  }, []);
  const set = (patch: Partial<PrintQuery>) => {
    if (!q) return;
    const next = { ...q, ...patch, rev: null };
    setQState(next);
    window.history.replaceState(null, "", `${window.location.pathname}?${printQueryString(next)}`);
  };

  useEffect(() => {
    if (gate.state !== "allowed") return;
    const fail = (e: unknown) => setLoadError(e instanceof Error ? e.message : "Could not load the sheet");
    api<ExamView>(`/api/exams/${id}`).then(setExam, fail);
    api<ManualSheet>(`/api/exams/${id}/seating/manual/${sheetId}`).then(setSheet, fail);
  }, [gate.state, id, sheetId]);

  const problems = useMemo(() => (sheet ? manualProblems(sheet.rows) : []), [sheet]);
  const data = useMemo(() => (sheet && !problems.length ? manualToSeating(sheet.rows) : null), [sheet, problems]);
  const back = `/exams/${id}/seating?tab=manual`;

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
        <EmptyState icon={Lock} title="This sheet could not be opened" description={loadError} action={<Link href={back} className="btn btn-secondary">Back to manual sheets</Link>} />
      </main>
    );
  }
  if (gate.state === "loading" || !exam || !sheet || !q) {
    return (
      <main className="flex min-h-screen items-center justify-center text-slate-500">
        <Spinner size="lg" />
      </main>
    );
  }

  const header = { ...headerText({ examName: exam.name, arrangementName: sheet.name, revision: 0, title: q.title, today: todayIST() }), arrangement: sheet.name };
  const empty = !sheet.rows.length;

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <style>{PRINT_CSS}</style>

      <div className="no-print sticky top-0 z-50 border-b border-slate-300 bg-white/95 px-6 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link href={back} className="btn btn-ghost btn-sm text-slate-600 hover:text-slate-900">
              <ArrowLeft size={16} /> Back to manual sheets
            </Link>
            <span className="font-display font-semibold text-slate-800">{sheet.name}</span>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Printout">
              {KINDS.map((k) => (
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
            {q.kind === "absentee" && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700">
                <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={q.invigilator} onChange={(e) => set({ invigilator: e.target.checked })} />
                Invigilator lines
              </label>
            )}
            <input className="input h-8 w-48 py-0 text-sm" aria-label="Custom title" placeholder="Title (optional)" maxLength={80} value={q.title} onChange={(e) => set({ title: e.target.value })} />
          </div>
          {data && !empty && (
            <button type="button" className="btn btn-primary" onClick={() => window.print()} autoFocus>
              <Printer size={15} /> Print / Save as PDF
            </button>
          )}
        </div>
      </div>

      {problems.length > 0 ? (
        <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-red-200 bg-red-50 p-5 text-red-900" role="alert">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} /> This sheet has problems, so it cannot be printed.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {problems.map((p, i) => <li key={i}>{p.row >= 0 ? `Row ${p.row + 1}: ` : ""}{p.message}</li>)}
          </ul>
          <Link href={back} className="btn btn-secondary mt-4">Fix the sheet</Link>
        </div>
      ) : empty || !data ? (
        <div className="mx-auto mt-8 max-w-lg">
          <EmptyState icon={Lock} title="This sheet has no rows yet" description="Add rows and save the sheet, then print it." action={<Link href={back} className="btn btn-secondary">Back to manual sheets</Link>} />
        </div>
      ) : (
        <div className="py-8 print:p-0">
          {q.kind === "class" && <ClassListSheet header={header} {...data} />}
          {q.kind === "room" && <RoomListSheet header={header} {...data} />}
          {q.kind === "absentee" && <AbsenteeSheets header={header} {...data} invigilator={q.invigilator} />}
        </div>
      )}
    </div>
  );
}
