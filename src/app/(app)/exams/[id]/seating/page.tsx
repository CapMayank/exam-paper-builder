"use client";

import { ArrowLeft, Armchair, Lock } from "lucide-react";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useExamsGate } from "@/components/exams/useExamsGate";
import { ArrangementsTab } from "@/components/seating/ArrangementsTab";
import type { Work } from "@/components/seating/arrangements";
import { EnrolmentTable, type ExamChoice } from "@/components/seating/EnrolmentTable";
import { ManualSheetsTab } from "@/components/seating/ManualSheetsTab";
import { RoomsTab } from "@/components/seating/RoomsTab";
import { EmptyState, ErrorBanner, ListSkeleton } from "@/components/ui";
import { api } from "@/lib/client";
import type { ExamView } from "@/lib/exams/types";
import type { SeatingView } from "@/lib/seating/server";

type Tab = "enrolment" | "rooms" | "arrangements" | "manual";
const TABS: { id: Tab; label: string }[] = [
  { id: "enrolment", label: "Enrolment" },
  { id: "rooms", label: "Rooms" },
  { id: "arrangements", label: "Seating plans" },
  { id: "manual", label: "Manual sheets" },
];

/** Exam seating: who sits the exam (enrolment), where (rooms) and the arrangements. */
export default function SeatingPage({ params }: PageProps<"/exams/[id]/seating">) {
  const { id } = use(params);
  const gate = useExamsGate();
  const [view, setView] = useState<SeatingView | null>(null);
  const [examName, setExamName] = useState<string>("");
  const [others, setOthers] = useState<ExamChoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [work, setWork] = useState<Record<string, Work>>({});
  const [tab, setTabState] = useState<Tab>("enrolment");

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on mount
    if (t === "enrolment" || t === "rooms" || t === "arrangements" || t === "manual") setTabState(t);
  }, []);
  const setTab = (t: Tab) => {
    setTabState(t);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", t);
    window.history.replaceState(null, "", url);
  };

  useEffect(() => {
    if (gate.state !== "allowed") return;
    let cancelled = false;
    api<SeatingView>(`/api/exams/${id}/seating`).then(
      (v) => !cancelled && setView(v),
      (e) => !cancelled && setError(e instanceof Error ? e.message : "Could not load seating"),
    );
    api<ExamView>(`/api/exams/${id}`).then((e) => !cancelled && setExamName(e.name), () => undefined);
    api<ExamChoice[]>("/api/exams").then((all) => !cancelled && setOthers(all.filter((x) => x.id !== id).map((x) => ({ id: x.id, name: x.name }))), () => undefined);
    return () => {
      cancelled = true;
    };
  }, [gate.state, id]);

  if (gate.state === "loading") return <ListSkeleton />;
  if (gate.state === "forbidden") return <EmptyState icon={Lock} title="You don't have access" description="Exams are managed by Admins and Exam Cell." />;
  if (error) return <ErrorBanner message={error} />;
  if (!view) return <ListSkeleton />;

  const dateSheetClasses = [...new Set(view.blocks.flatMap((b) => b.classes))];

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <Link href={`/exams/${id}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
          <ArrowLeft size={14} /> {examName || "Exam"}
        </Link>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold text-slate-900">
          <Armchair size={22} className="text-indigo-600" /> Seating
        </h1>
        <div className="flex gap-1 border-b border-slate-200" role="tablist" aria-label="Seating sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === t.id ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {tab === "enrolment" && (
        <EnrolmentTable examId={id} initial={view.classes} dateSheetClasses={dateSheetClasses} otherExams={others} onSaved={setView} />
      )}
      {tab === "rooms" && (
        <RoomsTab examId={id} view={view} otherExams={others} onRoomsChange={(fn) => setView((v) => (v ? { ...v, rooms: fn(v.rooms) } : v))} />
      )}
      {tab === "arrangements" && (
        <ArrangementsTab examId={id} view={view} onView={setView} work={work} onWork={(arrId, w) => setWork((m) => ({ ...m, [arrId]: w }))} />
      )}
      {tab === "manual" && <ManualSheetsTab examId={id} view={view} />}
    </div>
  );
}
