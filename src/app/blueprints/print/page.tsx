"use client";

import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { EXAM_TYPE_LABEL, type ExamType } from "@/lib/constants";
import { blueprintsForExport, buildBlueprintSheet } from "@/lib/blueprintSheet";
import { BlueprintSheetStyles, Sheet } from "@/components/BlueprintSheetView";
import type { Blueprint } from "@/lib/types";

/**
 * Printable blueprints for students: one A4 page per subject, for the exam and classes chosen in
 * "Export blueprints" (?session=2026–27&exam=ANNUAL&classes=Class 9|Class 10&skip=<blueprint ids left out>).
 */
export default function BlueprintPrintPage({ searchParams }: PageProps<"/blueprints/print">) {
  const sp = use(searchParams);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const session = one(sp.session);
  const exam = one(sp.exam) || "ALL";
  const classesParam = one(sp.classes);
  // ?marks=hide prints the chapters in the exam without their share of the marks
  const showMarks = one(sp.marks) !== "hide";
  // subjects unticked in the export dialog, by blueprint id
  const skipParam = one(sp.skip);

  const [list, setList] = useState<Blueprint[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Blueprint[]>(`/api/blueprints?session=${encodeURIComponent(session)}`).then(setList, (e) => setError((e as Error).message));
  }, [session]);

  const sheets = useMemo(() => {
    const classes = classesParam.split("|").filter(Boolean);
    const skip = new Set(skipParam.split(",").filter(Boolean));
    return list ? blueprintsForExport(list, { session, examType: exam, classes }).filter((b) => !skip.has(b.id)).map(buildBlueprintSheet) : [];
  }, [list, session, exam, classesParam, skipParam]);
  const examLabel = EXAM_TYPE_LABEL[exam as ExamType] ?? "All exams";

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <BlueprintSheetStyles />
      <header className="no-print sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/blueprints" className="btn btn-ghost btn-sm border border-slate-200">
              <ArrowLeft size={15} /> Blueprints
            </Link>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {examLabel} blueprints · Session {session}
              </p>
              <p className="text-xs text-slate-500">
                {list ? `${sheets.length} page${sheets.length === 1 ? "" : "s"}, one per subject` : "Loading…"}
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={sheets.length === 0}>
            <Printer size={15} /> Print or save as PDF
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-[210mm] flex-col items-center gap-6 py-6 print:block print:max-w-none print:gap-0 print:py-0">
        {error && <p className="no-print rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {list && sheets.length === 0 && (
          <p className="no-print rounded-lg bg-white px-4 py-6 text-sm text-slate-600 shadow-xs">No blueprints match this exam and these classes.</p>
        )}
        {sheets.map((s) => (
          <Sheet key={s.id} sheet={s} showMarks={showMarks} />
        ))}
      </main>
    </div>
  );
}
