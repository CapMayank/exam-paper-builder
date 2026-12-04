"use client";

import { AlertCircle, AlertTriangle, ArrowLeft, Check, FileSpreadsheet, FolderOpen, IdCard, Lock, Printer, ZoomIn, ZoomOut } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { AdmitCard } from "@/components/admitCards/AdmitCard";
import { AdmitSheets } from "@/components/admitCards/AdmitSheets";
import { StudentPicker, type PrintMode } from "@/components/admitCards/StudentPicker";
import { useExamsGate } from "@/components/exams/useExamsGate";
import { EmptyState, Spinner, useToast } from "@/components/ui";
import { checkAdmitCards, photoFor, photoIndex } from "@/lib/admitCards/checks";
import { cardDataKey, cutStackPages, matchClass, subjectRows, timingFor } from "@/lib/admitCards/layout";
import { rollsInRange, selectedStudents } from "@/lib/admitCards/selection";
import { parseStudents, type RowIssue, type Student } from "@/lib/admitCards/students";
import { readFirstSheet } from "@/lib/admitCards/xlsx";
import { api } from "@/lib/client";
import type { ExamView } from "@/lib/exams/types";

type Parsed = { students: Student[]; classValues: string[]; rowIssues: RowIssue[] };
const MAX_LISTED = 12;
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const ZOOMS = [0.4, 0.5, 0.6, 0.75, 0.9, 1];

/** One numbered step in the side panel; a done step shows a green tick instead of its number. */
function Step({ n, title, done, active, right, children }: { n: number; title: string; done: boolean; active?: boolean; right?: ReactNode; children?: ReactNode }) {
  return (
    <section className={`rounded-xl border bg-white p-3.5 ${active ? "border-indigo-300 ring-2 ring-indigo-100" : "border-slate-200"}`}>
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-6 w-6 flex-none items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-emerald-100 text-emerald-700" : active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}
          aria-hidden
        >
          {done ? <Check size={14} strokeWidth={3} /> : n}
        </span>
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        {right && <div className="ml-auto">{right}</div>}
      </div>
      {children && <div className="mt-2 pl-[34px]">{children}</div>}
    </section>
  );
}

/** Admit cards for one class: the class workbook and photo folder are read in the browser and never uploaded. */
export default function AdmitCardsPage({ params }: PageProps<"/exams/[id]/admit-cards">) {
  const { id } = use(params);
  const gate = useExamsGate();
  const toast = useToast();
  const [exam, setExam] = useState<ExamView | null>(null);
  const [signature, setSignature] = useState<string | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[] | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Map<string, string>>(new Map());
  // undefined = follow the workbook's class; "" = the admin cleared it
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const [mode, setMode] = useState<PrintMode>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const [sheetName, setSheetName] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.6);
  const [dragging, setDragging] = useState(false);
  const urls = useRef<string[]>([]);
  // latest picks, read after awaits so a slow parse never builds URLs from stale files
  const filesRef = useRef<File[] | null>(null);
  const parseSeq = useRef(0);
  const parsedRef = useRef<Parsed | null>(null);

  useEffect(() => {
    if (gate.state !== "allowed" || !gate.isSuperAdmin) return;
    api<ExamView>(`/api/exams/${id}`).then(setExam, (e) => setLoadError(e instanceof Error ? e.message : "Could not load the exam"));
    api<{ fileName: string | null }>("/api/settings/signature").then(
      (r) => setSignature(r.fileName),
      () => setSignature(null),
    );
  }, [gate.state, gate.isSuperAdmin, id]);

  useEffect(
    () => () => {
      for (const u of urls.current) URL.revokeObjectURL(u);
    },
    [],
  );

  /** Object URLs only for the photos the students use; the previous ones are revoked first. */
  const makeUrls = (files: File[] | null, students: Student[]) => {
    for (const u of urls.current) URL.revokeObjectURL(u);
    urls.current = [];
    const next = new Map<string, string>();
    if (files) {
      const byName = new Map(files.map((f) => [f.name, f]));
      const index = photoIndex(files.map((f) => f.name));
      for (const s of students) {
        const name = photoFor(s, index);
        const file = name ? byName.get(name) : undefined;
        if (name && file && !next.has(name)) {
          const u = URL.createObjectURL(file);
          urls.current.push(u);
          next.set(name, u);
        }
      }
    }
    setPhotoUrls(next);
  };

  const onSheet = async (file: File | undefined) => {
    if (!file) return;
    const seq = ++parseSeq.current;
    try {
      const next = parseStudents(readFirstSheet(new Uint8Array(await file.arrayBuffer())));
      if (seq !== parseSeq.current) return;
      setParsed(next);
      setSheetName(file.name);
      parsedRef.current = next;
      setPicked(undefined);
      setMode("all");
      setFrom("");
      setTo("");
      setTicked(new Set(next.students.map((s) => s.roll)));
      makeUrls(filesRef.current, next.students);
    } catch (e) {
      if (seq === parseSeq.current) toast.error(e instanceof Error ? e.message : "Could not read the file");
    }
  };

  const onPhotos = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    setPhotoFiles(files);
    filesRef.current = files;
    makeUrls(files, parsedRef.current?.students ?? []);
  };

  const parseRoll = (v: string) => (/^\s*\d+\s*$/.test(v) ? Number(v) : null);
  const allRolls = () => new Set((parsed?.students ?? []).map((s) => s.roll));
  const changeMode = (m: PrintMode) => {
    setMode(m);
    if (m === "all") setTicked(allRolls());
    else if (m === "pick") setTicked(new Set());
    else setTicked(rollsInRange(parsed?.students ?? [], parseRoll(from), parseRoll(to)));
  };
  const changeRange = (f: string, t: string) => {
    setFrom(f);
    setTo(t);
    setTicked(rollsInRange(parsed?.students ?? [], parseRoll(f), parseRoll(t)));
  };
  const toggle = (roll: number) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(roll)) next.add(roll);
      return next;
    });

  if (gate.state === "forbidden" || (gate.state === "allowed" && !gate.isSuperAdmin)) {
    return (
      <main className="mx-auto max-w-lg p-10">
        <EmptyState icon={Lock} title="You don't have access" description="Admit cards are printed by Super Admins." />
      </main>
    );
  }
  if (loadError) {
    return (
      <main className="mx-auto max-w-lg p-10">
        <EmptyState icon={Lock} title="This exam could not be opened" description={loadError} action={<Link href="/exams" className="btn btn-secondary">Back to Exams</Link>} />
      </main>
    );
  }
  if (gate.state === "loading" || !exam || signature === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center text-slate-500">
        <Spinner size="lg" />
      </main>
    );
  }

  const signed = exam.signatureMode === "SIGNED" && !!signature;
  const draft = exam.status === "DRAFT";
  const examClasses = [...new Set(exam.blocks.flatMap((b) => b.classes))];
  const matched = parsed?.classValues.length ? matchClass(parsed.classValues[0], examClasses) : null;
  const className = (picked === undefined ? matched : picked) || null;
  const students = parsed?.students ?? [];
  const index = photoFiles ? photoIndex(photoFiles.map((f) => f.name)) : null;
  const checks = checkAdmitCards({
    exam,
    className,
    students,
    classValues: parsed?.classValues ?? [],
    rowIssues: parsed?.rowIssues ?? [],
    photos: index,
    signatureMissing: exam.signatureMode === "SIGNED" && !signature,
  });
  const chosen = selectedStudents(students, ticked);
  const printPages = Math.ceil(chosen.length / 4);
  const byRow = new Map(students.map((s) => [s.row, s]));

  const print = async () => {
    try {
      const fresh = await api<ExamView>(`/api/exams/${id}`);
      if (fresh.status === "DRAFT") {
        setExam(fresh);
        toast.error("Mark the date sheet circulated first");
        return;
      }
      if (cardDataKey(fresh, className) !== cardDataKey(exam, className)) {
        setExam(fresh);
        toast.info("The date sheet changed. Check the preview and print again.");
        return;
      }
      window.print();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not check the date sheet");
    }
  };

  const rows = className ? subjectRows(exam, className) : [];
  const timing = className ? timingFor(exam, className) : null;
  const pages = cutStackPages(chosen).map((page) =>
    page.map((s) => {
      if (!s) return null;
      const name = index ? photoFor(s, index) : null;
      return (
        <AdmitCard
          key={s.row}
          student={s}
          rows={rows}
          timing={timing}
          examName={exam.name.toUpperCase()}
          classLabel={className ?? s.classValue}
          photoUrl={name ? (photoUrls.get(name) ?? null) : null}
          signatureUrl={signed ? `/api/uploads/${signature}` : null}
        />
      );
    }),
  );

  const detail = (code: string, nums: number[] | undefined): string | null => {
    if (!nums) return null;
    if (code === "DUPLICATE_ROLL") return nums.map((r) => { const s = byRow.get(r); return s ? `row ${r} · roll ${s.roll} · ${s.name}` : `row ${r}`; }).join("; ");
    if (code === "NO_PHOTO") {
      const rolls = nums.map((r) => byRow.get(r)?.roll).filter((x) => x !== undefined);
      if (!rolls.length) return null;
      const listed = `${plural(rolls.length, "Roll", "Rolls")} ${rolls.slice(0, MAX_LISTED).join(", ")}`;
      return rolls.length > MAX_LISTED ? `${listed} +${rolls.length - MAX_LISTED} more` : listed;
    }
    return null;
  };

  const blocks = checks.issues.filter((i) => i.level === "block");
  const warns = checks.issues.filter((i) => i.level !== "block");
  const printReason = draft
    ? "Mark the date sheet circulated first"
    : !parsed
      ? "Upload the class sheet first"
      : blocks.length
        ? "Fix the problems in red first"
        : chosen.length === 0
          ? "Choose at least one card"
          : null;
  const zoomAt = ZOOMS.indexOf(zoom);
  const sheetInput = (
    <input type="file" accept=".xlsx" className="sr-only" disabled={draft} onChange={(e) => { void onSheet(e.target.files?.[0]); e.target.value = ""; }} />
  );
  const photoInput = (
    <input
      type="file"
      // @ts-expect-error webkitdirectory is not in React's input typings
      webkitdirectory=""
      multiple
      className="sr-only"
      disabled={draft}
      onChange={(e) => { onPhotos(e.target.files); e.target.value = ""; }}
    />
  );
  const photoPct = students.length ? Math.round((checks.matchedPhotos / students.length) * 100) : 0;

  const alert = (i: (typeof checks.issues)[number], k: number) => {
    const block = i.level === "block";
    const more = detail(i.code, i.rows);
    return (
      <div key={`${i.code}-${k}`} role={block ? "alert" : undefined} className={`flex gap-2 rounded-lg border p-3 text-sm ${block ? "border-rose-200 bg-rose-50 text-rose-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
        {block ? <AlertCircle size={16} className="mt-0.5 flex-none" /> : <AlertTriangle size={16} className="mt-0.5 flex-none" />}
        <div className="min-w-0">
          <p className="font-medium">{i.message}</p>
          {more && <p className="mt-0.5 break-words text-xs opacity-90">{more}</p>}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 print:min-h-0 print:bg-white">
      <header className="no-print sticky top-0 z-50 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link href={`/exams/${id}`} className="btn btn-ghost btn-sm text-slate-600 hover:text-slate-900" aria-label="Back to exam">
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0 leading-tight">
            <h1 className="font-display text-base font-semibold text-slate-900">Admit cards</h1>
            <p className="truncate text-xs text-slate-500">{exam.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {printReason && <span className="hidden text-xs text-slate-500 sm:inline">{printReason}</span>}
          <button type="button" className="btn btn-primary" disabled={!!printReason || !checks.canPrint} onClick={print}>
            <Printer size={15} /> Print {chosen.length} {plural(chosen.length, "card", "cards")} · {printPages} {plural(printPages, "page", "pages")}
          </button>
        </div>
      </header>

      <div className="flex print:block">
        <aside className="no-print sticky top-14 h-[calc(100vh-3.5rem)] w-95 flex-none space-y-3 overflow-y-auto border-r border-slate-200 bg-slate-50 p-4">
          {draft && (
            <div className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              <Lock size={16} className="mt-0.5 flex-none" />
              <p>
                Admit cards need a circulated date sheet.{" "}
                <Link href={`/exams/${id}`} className="font-semibold underline">Open the exam</Link> and mark it circulated.
              </p>
            </div>
          )}

          {parsed && blocks.map(alert)}

          <Step
            n={1}
            title="Class sheet"
            done={!!parsed}
            active={!parsed && !draft}
            right={parsed && <label className="cursor-pointer text-xs font-semibold text-indigo-700 hover:underline">Change{sheetInput}</label>}
          >
            {parsed ? (
              <p className="text-sm text-slate-600">
                <span className="font-medium text-slate-800">{sheetName}</span> · {students.length} {plural(students.length, "student", "students")}
              </p>
            ) : (
              <label
                className={`flex flex-col items-center gap-1.5 rounded-lg border-2 border-dashed px-3 py-5 text-center text-sm transition ${draft ? "pointer-events-none opacity-50" : "cursor-pointer"} ${dragging ? "border-indigo-400 bg-indigo-50" : "border-slate-300 hover:border-indigo-300 hover:bg-indigo-50/40"}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); void onSheet(e.dataTransfer.files[0]); }}
              >
                <FileSpreadsheet size={26} className="text-slate-400" />
                <span className="font-semibold text-slate-700">Drop the class sheet here</span>
                <span className="text-xs text-slate-500">or click to browse for the .xlsx file</span>
                {sheetInput}
              </label>
            )}
          </Step>

          <Step
            n={2}
            title="Photos"
            done={!!photoFiles}
            active={!!parsed && !photoFiles}
            right={photoFiles && <label className="cursor-pointer text-xs font-semibold text-indigo-700 hover:underline">Change{photoInput}</label>}
          >
            {photoFiles ? (
              parsed ? (
                <>
                  <p className="text-sm text-slate-600">
                    <span className="font-medium text-slate-800">{checks.matchedPhotos} of {students.length}</span> matched
                  </p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div className={`h-full rounded-full ${photoPct === 100 ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${photoPct}%` }} />
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-600">{photoFiles.length} files chosen</p>
              )
            ) : (
              <label className={`btn btn-secondary btn-sm ${draft ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
                <FolderOpen size={14} /> Choose Photos folder
                {photoInput}
              </label>
            )}
          </Step>

          <Step n={3} title="Class" done={!!className} active={!!parsed && !className}>
            <select className="input py-1.5 text-sm" value={className ?? ""} disabled={draft} onChange={(e) => setPicked(e.target.value)} aria-label="Class">
              <option value="">Select class</option>
              {examClasses.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {className && <p className="mt-1.5 text-xs text-slate-500">{rows.length} {plural(rows.length, "subject row", "subject rows")} from the date sheet</p>}
          </Step>

          {parsed && (
            <Step n={4} title="Choose cards" done={chosen.length > 0} right={<span className="text-xs text-slate-500">{chosen.length} of {students.length}</span>}>
              <StudentPicker
                students={students}
                ticked={ticked}
                mode={mode}
                from={from}
                to={to}
                missingPhoto={(s) => !!index && !photoFor(s, index)}
                onMode={changeMode}
                onRange={changeRange}
                onToggle={toggle}
                onSetMany={(rolls) => setTicked((prev) => new Set([...prev, ...rolls]))}
                onClear={() => setTicked(new Set())}
              />
            </Step>
          )}

          {parsed && warns.map(alert)}
        </aside>

        <main className="min-w-0 flex-1 print:block">
          {parsed && chosen.length > 0 ? (
            <>
              <div className="no-print flex items-center justify-between px-6 pt-4 text-sm text-slate-600">
                <span>
                  {printPages} {plural(printPages, "page", "pages")} · cut each stack and the cards come out in roll order
                </span>
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                  <button type="button" className="btn btn-ghost btn-sm px-2" aria-label="Zoom out" disabled={zoomAt <= 0} onClick={() => setZoom((z) => ZOOMS[Math.max(0, ZOOMS.indexOf(z) - 1)])}>
                    <ZoomOut size={15} />
                  </button>
                  <span className="w-11 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
                  <button type="button" className="btn btn-ghost btn-sm px-2" aria-label="Zoom in" disabled={zoomAt >= ZOOMS.length - 1} onClick={() => setZoom((z) => ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + 1)])}>
                    <ZoomIn size={15} />
                  </button>
                </div>
              </div>
              <div className="screen-zoom overflow-x-auto px-6 py-4 print:overflow-visible print:p-0" style={{ zoom }}>
                <AdmitSheets pages={pages} />
              </div>
            </>
          ) : (
            <div className="no-print flex h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                <IdCard size={28} />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-slate-800">
                {parsed ? "No cards chosen" : "Upload the class sheet to see the cards"}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {parsed
                  ? "Tick students in step 4, or switch to All."
                  : "Cards print four to a page. Cut the pile into four stacks and each stack comes out in roll-number order."}
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
