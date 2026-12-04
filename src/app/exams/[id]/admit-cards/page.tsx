"use client";

import { ArrowLeft, FolderOpen, Lock, Printer, Upload } from "lucide-react";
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

  return (
    <div className="min-h-screen bg-slate-200 print:min-h-0 print:bg-white">
      <div className="no-print sticky top-0 z-50 border-b border-slate-300 bg-white/95 px-6 py-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link href={`/exams/${id}`} className="btn btn-ghost btn-sm text-slate-600 hover:text-slate-900">
              <ArrowLeft size={16} /> Back to exam
            </Link>
            <span className="font-display font-semibold text-slate-800">Admit cards</span>
            <label className={`btn btn-secondary btn-sm ${draft ? "pointer-events-none opacity-40" : "cursor-pointer"}`}>
              <Upload size={14} /> Upload class sheet
              <input type="file" accept=".xlsx" className="sr-only" disabled={draft} onChange={(e) => { void onSheet(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            <label className={`btn btn-secondary btn-sm ${draft ? "pointer-events-none opacity-40" : "cursor-pointer"}`}>
              <FolderOpen size={14} /> Choose Photos folder
              <input
                type="file"
                // @ts-expect-error webkitdirectory is not in React's input typings
                webkitdirectory=""
                multiple
                className="sr-only"
                disabled={draft}
                onChange={(e) => { onPhotos(e.target.files); e.target.value = ""; }}
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              Class
              <select className="input py-1 text-sm" value={className ?? ""} disabled={draft} onChange={(e) => setPicked(e.target.value)}>
                <option value="">Select class</option>
                {examClasses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <button type="button" className="btn btn-primary" disabled={!checks.canPrint || chosen.length === 0} onClick={print}>
            <Printer size={15} /> Print {chosen.length} {plural(chosen.length, "card", "cards")} ({printPages} {plural(printPages, "page", "pages")})
          </button>
        </div>

        {draft && (
          <p className="mt-2 rounded-md bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">
            Mark the date sheet circulated first.{" "}
            <Link href={`/exams/${id}`} className="underline">Open the exam</Link>
          </p>
        )}
        {parsed && (
          <div className="mt-2 text-sm">
            <p className="font-semibold text-slate-800">
              {students.length} students · {chosen.length} selected · {checks.matchedPhotos} of {students.length} photos matched
            </p>
            <ul className="mt-1 space-y-0.5">
              {checks.issues.map((i, k) => (
                <li key={k} className={i.level === "block" ? "text-rose-700" : "text-amber-700"}>
                  {i.message}
                  {detail(i.code, i.rows) && <span className="block pl-3 text-xs">{detail(i.code, i.rows)}</span>}
                </li>
              ))}
            </ul>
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
          </div>
        )}
      </div>

      {parsed && chosen.length > 0 && (
        <div className="screen-zoom py-6 print:p-0" style={{ zoom: 0.6 }}>
          <AdmitSheets pages={pages} />
        </div>
      )}
    </div>
  );
}
