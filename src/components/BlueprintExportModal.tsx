"use client";

import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Download, FileDown, Printer } from "lucide-react";
import { Modal, useToast } from "@/components/ui";
import { BlueprintSheetStyles, Sheet } from "@/components/BlueprintSheetView";
import { EXAM_TYPES, EXAM_TYPE_LABEL, inferClassOrder, sortClassNames, type ExamType } from "@/lib/constants";
import { blueprintsForExport, buildBlueprintSheet } from "@/lib/blueprintSheet";
import { normalizeSession } from "@/lib/academicSessionUtils";
import type { Blueprint } from "@/lib/types";

const STAGES: Array<{ label: string; match: (order: number) => boolean }> = [
  { label: "Pre-primary", match: (o) => o <= 0 },
  { label: "Primary", match: (o) => o >= 1 && o <= 5 },
  { label: "Middle", match: (o) => o >= 6 && o <= 8 },
  { label: "Secondary", match: (o) => o === 9 || o === 10 },
  { label: "Senior secondary", match: (o) => o >= 11 },
];

/**
 * Pick an exam, the classes and each class's subjects; the blueprints open as one printable document (one page
 * per subject) or download as a PDF per class (a zip for several), to publish for students: the question
 * pattern and the chapters in the exam, no questions.
 */
export function BlueprintExportModal({
  blueprints,
  session,
  onClose,
}: {
  /** Blueprints of the session. */
  blueprints: Blueprint[];
  session: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const examCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const b of blueprints) m.set(b.examType, (m.get(b.examType) ?? 0) + 1);
    return m;
  }, [blueprints]);
  const exams = EXAM_TYPES.filter((e) => examCounts.has(e));
  const [examType, setExamType] = useState<string>(
    () => [...exams].sort((a, b) => (examCounts.get(b) ?? 0) - (examCounts.get(a) ?? 0))[0] ?? "ANNUAL",
  );

  const forExam = useMemo(() => blueprints.filter((b) => b.examType === examType), [blueprints, examType]);
  const classNames = useMemo(() => sortClassNames(Array.from(new Set(forExam.map((b) => b.book.className)))), [forExam]);
  const [picked, setPicked] = useState<Set<string> | null>(null); // null = every class
  // subjects unticked, by blueprint id: every subject of a chosen class is in unless unticked
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  // many books have too many chapters to give each a share of the marks: the sheet can list them without marks
  const [showChapterMarks, setShowChapterMarks] = useState(true);
  const chosen = picked ? classNames.filter((c) => picked.has(c)) : classNames;

  // every blueprint of the chosen classes, ticked or not, grouped by class in school order
  const inClasses = useMemo(
    () => blueprintsForExport(blueprints, { session, examType, classes: chosen }),
    [blueprints, session, examType, chosen],
  );
  const groups = useMemo(() => {
    const m = new Map<string, Blueprint[]>();
    for (const b of inClasses) m.set(b.book.className, [...(m.get(b.book.className) ?? []), b]);
    return [...m].map(([className, list]) => ({ className, list }));
  }, [inClasses]);
  const selected = inClasses.filter((b) => !skipped.has(b.id));
  const classCount = groups.filter((g) => g.list.some((b) => !skipped.has(b.id))).length;

  // PDFs: the chosen sheets are drawn off screen while they are made
  const [making, setMaking] = useState<{ classes: string[]; note: string } | null>(null);
  const sheetsRef = useRef<HTMLDivElement>(null);
  const examLabel = EXAM_TYPE_LABEL[examType as ExamType] ?? examType;

  function toggleClass(c: string) {
    setPicked((prev) => {
      const next = new Set(prev ?? classNames);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });
  }

  function toggleSubjects(ids: string[], on: boolean) {
    setSkipped((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  }

  function open() {
    const q = new URLSearchParams({ session, exam: examType, classes: chosen.join("|") });
    if (!showChapterMarks) q.set("marks", "hide");
    const skip = inClasses.filter((b) => skipped.has(b.id)).map((b) => b.id);
    if (skip.length > 0) q.set("skip", skip.join(","));
    window.open(`/blueprints/print?${q.toString()}`, "_blank", "noopener");
  }

  async function downloadPdfs(classes: string[]) {
    if (making) return;
    setMaking({ classes, note: "Preparing…" });
    try {
      // let the off-screen sheets render and their pictures load before drawing them
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const root = sheetsRef.current;
      if (!root) throw new Error("The blueprint pages did not render.");
      await Promise.all(
        Array.from(root.querySelectorAll("img")).map((img) =>
          img.complete
            ? null
            : new Promise((r) => {
                img.addEventListener("load", r, { once: true });
                img.addEventListener("error", r, { once: true });
              }),
        ),
      );
      await document.fonts.ready;
      const { downloadClassPdfs } = await import("@/lib/blueprintPdfExport");
      const sessionLabel = normalizeSession(session);
      await downloadClassPdfs(
        classes.map((className) => ({
          className,
          sheets: Array.from(root.querySelectorAll<HTMLElement>(`[data-class="${CSS.escape(className)}"] .bp-sheet`)),
        })),
        {
          fileName: (className) => `${className} - ${examLabel} Blueprints ${sessionLabel}`,
          zipName: `${examLabel} Blueprints ${sessionLabel}`,
        },
        (done, total, className) =>
          setMaking({ classes, note: done < total ? `Making ${className} (${done + 1} of ${total})…` : "Saving…" }),
      );
    } catch (e) {
      toast.error(`Could not make the PDFs: ${(e as Error).message}`);
    } finally {
      setMaking(null);
    }
  }

  const busy = making !== null;

  return (
    <Modal
      size="xl"
      title="Export blueprints"
      subtitle={`One page per subject with the question pattern and the chapters in the exam, for students. Print them, or download a PDF for each class. Session ${session}.`}
      onClose={onClose}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600" aria-live="polite">
            {making
              ? making.note
              : selected.length === 0
                ? "Choose at least one class and subject."
                : `${selected.length} blueprint${selected.length === 1 ? "" : "s"} from ${classCount} class${classCount === 1 ? "" : "es"}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn" disabled={selected.length === 0 || busy} onClick={open}>
              <Printer size={15} /> Open for printing
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={selected.length === 0 || busy}
              onClick={() => downloadPdfs(groups.filter((g) => g.list.some((b) => !skipped.has(b.id))).map((g) => g.className))}
              title={classCount > 1 ? "One PDF per class, together in a zip" : "The class's blueprints as one PDF"}
            >
              <Download size={15} /> {classCount > 1 ? `Download ${classCount} class PDFs (.zip)` : "Download PDF"}
            </button>
          </div>
        </div>
      }
    >
      {exams.length === 0 ? (
        <p className="text-sm text-slate-600">There are no blueprints in Session {session} yet.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="space-y-5">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-900">Exam</legend>
              <div role="radiogroup" aria-label="Exam" className="flex flex-wrap gap-2">
                {exams.map((e) => (
                  <button
                    key={e}
                    type="button"
                    role="radio"
                    aria-checked={examType === e}
                    onClick={() => {
                      setExamType(e);
                      setPicked(null);
                      setSkipped(new Set());
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                      examType === e
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                    }`}
                  >
                    {EXAM_TYPE_LABEL[e as ExamType]}
                    <span className={`ml-1.5 text-xs ${examType === e ? "text-indigo-100" : "text-slate-400"}`}>{examCounts.get(e)}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <legend className="text-sm font-semibold text-slate-900">Classes</legend>
                <button
                  type="button"
                  className="text-xs font-medium text-indigo-700 hover:underline"
                  onClick={() => setPicked(chosen.length === classNames.length ? new Set() : null)}
                >
                  {chosen.length === classNames.length ? "Clear all" : "Select all"}
                </button>
              </div>
              <div className="space-y-2">
                {STAGES.map((stage) => {
                  const names = classNames.filter((c) => stage.match(inferClassOrder(c)));
                  if (names.length === 0) return null;
                  return (
                    <div key={stage.label} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span className="w-28 shrink-0 text-xs text-slate-500">{stage.label}</span>
                      <div className="flex flex-wrap gap-2">
                        {names.map((c) => (
                          <Chip key={c} on={chosen.includes(c)} onClick={() => toggleClass(c)}>
                            {c}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-900">Chapters</legend>
              <div role="radiogroup" aria-label="Chapters" className="flex flex-wrap gap-2">
                {[
                  { on: true, label: "With marks per chapter" },
                  { on: false, label: "Chapter list only" },
                ].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    role="radio"
                    aria-checked={showChapterMarks === o.on}
                    onClick={() => setShowChapterMarks(o.on)}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                      showChapterMarks === o.on
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500">
                {showChapterMarks
                  ? "Each chapter shows its share of the marks; a chapter with no fixed share shows a dash."
                  : "Lists the chapters in each exam without marks, for books with too many chapters to give each a share."}
              </p>
            </fieldset>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Subjects in each class</h3>
              <span className="text-xs text-slate-500">Untick a subject to leave it out</span>
            </div>
            <div className="max-h-[26rem] overflow-y-auto overscroll-contain rounded-xl border border-slate-200">
              {groups.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">No class chosen.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {groups.map(({ className, list }) => {
                    const ids = list.map((b) => b.id);
                    const on = list.filter((b) => !skipped.has(b.id)).length;
                    // the same subject twice in a class is told apart by its blueprint's name
                    const repeated = new Set(list.map((b) => b.book.subject).filter((s, i, all) => all.indexOf(s) !== i));
                    return (
                      <li key={className} className="space-y-2 px-3 py-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-slate-900">
                            {className}
                            <span className="ml-2 text-xs font-normal text-slate-500">
                              {on} of {list.length} subject{list.length === 1 ? "" : "s"}
                            </span>
                          </p>
                          <div className="flex items-center gap-3 text-xs">
                            <button
                              type="button"
                              className="font-medium text-indigo-700 hover:underline"
                              onClick={() => toggleSubjects(ids, on < list.length)}
                            >
                              {on < list.length ? "All" : "None"}
                            </button>
                            <button
                              type="button"
                              className="flex items-center gap-1 font-medium text-indigo-700 hover:underline disabled:text-slate-400 disabled:no-underline"
                              disabled={on === 0 || busy}
                              onClick={() => downloadPdfs([className])}
                              title={`Download ${className}'s blueprints as one PDF`}
                            >
                              <FileDown size={13} /> PDF
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {list.map((b) => (
                            <Chip key={b.id} small on={!skipped.has(b.id)} onClick={() => toggleSubjects([b.id], skipped.has(b.id))} title={b.name}>
                              {b.book.subject}
                              {repeated.has(b.book.subject) && <span className="text-slate-400"> · {b.name}</span>}
                            </Chip>
                          ))}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {making &&
        createPortal(
          <div ref={sheetsRef} aria-hidden className="pointer-events-none fixed top-0 left-[-10000px] bg-white">
            <BlueprintSheetStyles />
            {groups
              .filter((g) => making.classes.includes(g.className))
              .map((g) => (
                <div key={g.className} data-class={g.className}>
                  {g.list
                    .filter((b) => !skipped.has(b.id))
                    .map((b) => (
                      <Sheet key={b.id} sheet={buildBlueprintSheet(b)} showMarks={showChapterMarks} />
                    ))}
                </div>
              ))}
          </div>,
          document.body,
        )}
    </Modal>
  );
}

function Chip({
  on,
  onClick,
  small,
  title,
  children,
}: {
  on: boolean;
  onClick: () => void;
  small?: boolean;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={onClick}
      title={title}
      className={`flex items-center gap-1.5 rounded-lg border font-medium transition ${small ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"} ${
        on ? "border-indigo-500 bg-indigo-50 text-indigo-900" : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
      }`}
    >
      <span
        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
          on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300"
        }`}
      >
        {on && <Check size={10} strokeWidth={3} />}
      </span>
      {children}
    </button>
  );
}
