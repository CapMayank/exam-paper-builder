"use client";

import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Copy,
  FileText,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Ruler,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { isMpbseTwoMarkOrRequiredClass } from "@/lib/internalChoiceRules";
import { AcademicRolloverModal } from "@/components/AcademicRolloverModal";
import { AIBlueprintModal } from "@/components/AIBlueprintModal";
import { BlueprintJsonModal } from "@/components/BlueprintJsonModal";
import { BlueprintExportModal } from "@/components/BlueprintExportModal";
import {
  EmptyState,
  ErrorBanner,
  Field,
  ListSkeleton,
  Modal,
  PageHeader,
  Spinner,
  useConfirm,
  useToast,
} from "@/components/ui";
import { normalizeSession, useAcademicSession } from "@/lib/academicSession";
import { useCurrentExam } from "@/lib/currentExam";
import { filterExamTypeOnArrival } from "@/lib/exams/currentExamRules";
import { blueprintTotalMarks } from "@/lib/blueprint";
import { canManageScope, hasAnyWriteScope, type Actor } from "@/lib/permissions";
import { api } from "@/lib/client";
import {
  ACADEMIC_SESSIONS,
  DEFAULT_SCHOOL_NAME,
  EXAM_TYPES,
  EXAM_TYPE_LABEL,
  LAYOUTS,
  LAYOUT_LABEL,
  defaultLayoutForClass,
  sortClassNames,
  type ExamType,
  type Layout,
} from "@/lib/constants";
import { plural } from "@/lib/format";
import type { AcademicClassDto, Blueprint, PaperData } from "@/lib/types";

function subjectMatches(bookSubject: string, filterSubject: string): boolean {
  if (!filterSubject || filterSubject === "ALL") return true;
  const a = bookSubject.trim().toLowerCase();
  const s = filterSubject.trim().toLowerCase();
  if (a === s) return true;
  const aParts = a.split("/").map((x) => x.trim());
  const sParts = s.split("/").map((x) => x.trim());
  return aParts.some((p) => sParts.includes(p));
}

const FILTER_KEY = "exam-builder:blueprint-filters";

export default function BlueprintsPage() {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { currentSession, setSession, availableSessions } = useAcademicSession();
  const { ready: examReady, active: activeExam } = useCurrentExam();

  const [items, setItems] = useState<Blueprint[]>([]);
  const [classes, setClasses] = useState<AcademicClassDto[]>([]);
  const [currentUser, setCurrentUser] = useState<Actor | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [examTypeFilter, setExamTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rolloverOpen, setRolloverOpen] = useState(false);
  const [aiBlueprintOpen, setAiBlueprintOpen] = useState(false);
  const filterKey = [classFilter, subjectFilter, examTypeFilter, searchQuery].join("0001");
  // blueprints ticked for a bulk change (exam, time allowed, delete)
  // the ticks belong to the filters they were made under: changing a filter starts the selection afresh
  const [ticks, setTicks] = useState<{ key: string; ids: Set<string> }>({ key: "", ids: new Set() });
  const [bulkExam, setBulkExam] = useState<string>("");
  const [bulkMinutes, setBulkMinutes] = useState<string>("");
  const [bulkBusy, setBulkBusy] = useState(false);
  // the blueprint just saved in the editor: selected, with the next step offered
  const [justSaved, setJustSaved] = useState<{ id: string; created: boolean } | null>(null);
  const [jsonModalBlueprint, setJsonModalBlueprint] = useState<Blueprint | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"directory" | "details">("directory");

  // Quick Paper Build Modal
  const [buildPaperBp, setBuildPaperBp] = useState<Blueprint | null>(null);
  const [autoGenerateWithAI, setAutoGenerateWithAI] = useState(false);
  const [paperForm, setPaperForm] = useState({
    title: "",
    examType: "ANNUAL" as ExamType,
    layout: "BOOKLET_A4" as Layout,
    paperSet: "SET A",
    examDate: "",
    schoolName: DEFAULT_SCHOOL_NAME,
    academicSession: "2025–26",
  });
  const [buildingPaper, setBuildingPaper] = useState(false);

  const activeSession = normalizeSession(currentSession);

  // The filters survive leaving the page (editing or creating a blueprint) and coming back.
  const [filtersReady, setFiltersReady] = useState(false);
  // the exam the filters were last set for: a different active exam resets the exam-type filter to it
  const filtersExamId = useRef<string | null>(null);
  useEffect(() => {
    if (!examReady || filtersReady) return;
    const sp = new URLSearchParams(window.location.search);
    let stored: Partial<Record<"cls" | "sub" | "exam" | "q" | "examId", string>> = {};
    try {
      stored = JSON.parse(sessionStorage.getItem(FILTER_KEY) || "{}");
    } catch {}
    // an explicit class / subject in the link wins over the remembered filters
    const cls = sp.get("className");
    const sub = sp.get("subject");
    setClassFilter(cls ?? stored.cls ?? "ALL");
    setSubjectFilter(sub ?? (cls ? "ALL" : stored.sub) ?? "ALL");
    setExamTypeFilter(filterExamTypeOnArrival(stored, activeExam));
    filtersExamId.current = activeExam?.id ?? null;
    setSearchQuery(stored.q ?? "");
    const saved = sp.get("saved");
    if (saved) {
      setSelectedId(saved);
      setMobileTab("details");
      setJustSaved({ id: saved, created: sp.get("created") === "1" });
      sp.delete("saved");
      sp.delete("created");
      const rest = sp.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
      window.scrollTo({ top: 0 });
    }
    setFiltersReady(true);
  }, [examReady, filtersReady, activeExam]);

  useEffect(() => {
    if (!filtersReady || filtersExamId.current === (activeExam?.id ?? null)) return;
    filtersExamId.current = activeExam?.id ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the exam switcher
    setExamTypeFilter(activeExam?.examType ?? "ALL");
  }, [filtersReady, activeExam]);

  useEffect(() => {
    if (!filtersReady) return;
    try {
      sessionStorage.setItem(FILTER_KEY, JSON.stringify({ cls: classFilter, sub: subjectFilter, exam: examTypeFilter, q: searchQuery, examId: filtersExamId.current ?? undefined }));
    } catch {}
  }, [filtersReady, classFilter, subjectFilter, examTypeFilter, searchQuery]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [bpData, clsData, me] = await Promise.all([
        api<Blueprint[]>("/api/blueprints"),
        api<AcademicClassDto[]>(`/api/classes?session=${encodeURIComponent(activeSession)}`),
        api<Actor>("/api/me").catch(() => null),
      ]);
      setItems(bpData);
      setClasses(clsData);
      setCurrentUser(me);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, [activeSession]);

  useEffect(() => {
    void load();
  }, [load]);

  // Scoped strictly to active academic session
  const sessionItems = useMemo(() => {
    return items.filter((b) => normalizeSession(b.academicSession) === activeSession);
  }, [items, activeSession]);

  // All available classes
  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    classes.forEach((c) => set.add(c.name));
    sessionItems.forEach((b) => set.add(b.book.className));
    return sortClassNames(Array.from(set));
  }, [classes, sessionItems]);

  // Available subjects for the currently selected class filter
  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    const matchedClass = classes.find(
      (c) => classFilter !== "ALL" && c.name.trim().toLowerCase() === classFilter.trim().toLowerCase()
    );
    if (matchedClass) {
      matchedClass.subjects.forEach((s) => set.add(s.name));
    }
    sessionItems.forEach((b) => {
      if (classFilter === "ALL" || b.book.className.trim().toLowerCase() === classFilter.trim().toLowerCase()) {
        set.add(b.book.subject);
      }
    });
    return Array.from(set).sort();
  }, [classes, sessionItems, classFilter]);

  // Filtered blueprints based on filters
  const displayedBlueprints = useMemo(() => {
    return sessionItems.filter((b) => {
      if (
        classFilter !== "ALL" &&
        b.book.className.trim().toLowerCase() !== classFilter.trim().toLowerCase()
      ) {
        return false;
      }
      if (subjectFilter !== "ALL" && !subjectMatches(b.book.subject, subjectFilter)) {
        return false;
      }
      if (examTypeFilter !== "ALL" && b.examType !== examTypeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = b.name.toLowerCase().includes(q);
        const matchSub = b.book.subject.toLowerCase().includes(q);
        const matchBook = b.book.title.toLowerCase().includes(q);
        const matchCls = b.book.className.toLowerCase().includes(q);
        if (!matchName && !matchSub && !matchBook && !matchCls) return false;
      }
      return true;
    });
  }, [sessionItems, classFilter, subjectFilter, examTypeFilter, searchQuery]);

  const selected = useMemo(() => {
    return displayedBlueprints.find((b) => b.id === selectedId) ?? displayedBlueprints[0] ?? null;
  }, [displayedBlueprints, selectedId]);

  const selectedTotalMarks = selected ? blueprintTotalMarks(selected.sections) : 0;
  const selectedTotalQuestions = selected ? selected.sections.reduce((sum, s) => sum + s.count, 0) : 0;

  const isAdmin = currentUser?.role === "ADMIN" || currentUser?.role === "SUPER_ADMIN";
  const canManageBlueprint = (bp: { book?: { className: string; subject: string } | null }) => canManageScope(currentUser, bp.book);
  const canCreate = hasAnyWriteScope(currentUser);

  async function remove(b: Blueprint) {
    const ok = await confirm({
      title: `Delete “${b.name}”?`,
      message:
        b._count.papers > 0
          ? `${plural(b._count.papers, "paper")} use this blueprint. Delete those papers first or archive them.`
          : "This blueprint and its mark quotas will be permanently removed.",
      confirmLabel: "Delete blueprint",
      tone: "danger",
    });
    if (!ok) return;

    try {
      await api(`/api/blueprints/${b.id}`, { method: "DELETE" });
      toast.success(`Deleted “${b.name}”`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function toggleChecked(id: string) {
    setTicks((prev) => {
      const next = new Set(prev.key === filterKey ? prev.ids : []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { key: filterKey, ids: next };
    });
  }

  function clearBulk() {
    setTicks({ key: filterKey, ids: new Set() });
    setBulkExam("");
    setBulkMinutes("");
  }

  async function runBulk(action: "update" | "delete") {
    const ids = checkedIds;
    if (ids.length === 0) return;
    const minutes = bulkMinutes.trim() === "" ? undefined : Math.round(Number(bulkMinutes));
    if (action === "update") {
      if (!bulkExam && minutes === undefined) return;
      if (minutes !== undefined && (!Number.isFinite(minutes) || minutes < 5 || minutes > 600)) {
        toast.error("Time allowed must be between 5 and 600 minutes");
        return;
      }
    } else {
      const ok = await confirm({
        title: `Delete ${plural(ids.length, "blueprint")}?`,
        message: "Blueprints that papers use are kept. This cannot be undone.",
        confirmLabel: `Delete ${plural(ids.length, "blueprint")}`,
        tone: "danger",
      });
      if (!ok) return;
    }
    setBulkBusy(true);
    try {
      const res = await api<{ changed: number; unchanged?: number; papersUpdated?: number; papersKept?: number; skipped: Array<{ name: string; reason: string }> }>("/api/blueprints/bulk", {
        method: "POST",
        json: action === "delete" ? { action, ids } : { action, ids, examType: bulkExam || undefined, durationMin: minutes },
      });
      let done = action === "delete" ? `Deleted ${plural(res.changed, "blueprint")}` : `Updated ${plural(res.changed, "blueprint")}`;
      if (res.papersUpdated) done += `, and the exam of ${plural(res.papersUpdated, "draft paper")}`;
      if (res.papersKept) done += `. ${plural(res.papersKept, "finalised paper")} keep${res.papersKept === 1 ? "s" : ""} the exam as printed`;
      if (res.skipped.length > 0) {
        const first = res.skipped[0];
        toast.info(`${done}. Skipped ${res.skipped.length}: “${first.name}” – ${first.reason}${res.skipped.length > 1 ? `, and ${res.skipped.length - 1} more` : ""}.`);
      } else {
        toast.success(res.changed === 0 && action === "update" ? "Nothing to change: they already match" : done);
      }
      clearBulk();
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBulkBusy(false);
    }
  }

  async function duplicate(b: Blueprint) {
    try {
      const copy = await api<Blueprint>("/api/blueprints", {
        method: "POST",
        json: {
          name: `${b.name} (Copy)`,
          bookId: b.bookId,
          examType: b.examType,
          durationMin: b.durationMin,
          academicSession: b.academicSession,
          subjectCode: b.subjectCode || "",
          sections: b.sections.map((s) => ({
            title: s.title,
            instructions: s.instructions,
            type: s.type,
            count: s.count,
            marksEach: s.marksEach,
            orChoiceMode: s.orChoiceMode || "BOARD_DEFAULT",
            orAlternativeCount: s.orAlternativeCount ?? 1,
            orSlotsJson: s.orSlotsJson || "[]",
            allowedTypesJson: (s as { allowedTypesJson?: string }).allowedTypesJson || "[]",
            slotPlanJson: s.slotPlanJson || "[]",
            role: s.role || "STANDARD",
            groupKey: s.groupKey || "",
            questionTitle: s.questionTitle || "",
          })),
          chapters: b.chapters.map((c) => ({
            chapterId: c.chapterId,
            marks: c.marks,
          })),
        },
      });
      toast.success(`Created “${copy.name}”`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function openBuildPaperModal(bp: Blueprint, autoAi = false) {
    setBuildPaperBp(bp);
    setAutoGenerateWithAI(autoAi);
    setPaperForm({
      title: `${bp.book.className} ${bp.book.subject} — ${EXAM_TYPE_LABEL[bp.examType as ExamType] || "Annual"} Exam`,
      examType: (bp.examType as ExamType) || "ANNUAL",
      layout: defaultLayoutForClass(bp.book.className),
      paperSet: "SET A",
      examDate: "",
      schoolName: DEFAULT_SCHOOL_NAME,
      academicSession: bp.academicSession || activeSession,
    });
  }

  async function handleBuildPaperSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!buildPaperBp || !paperForm.title.trim()) return;

    setBuildingPaper(true);
    setError(null);

    try {
      const created = await api<PaperData>("/api/papers", {
        method: "POST",
        json: {
          title: paperForm.title.trim(),
          blueprintId: buildPaperBp.id,
          examType: paperForm.examType,
          layout: paperForm.layout,
          schoolName: paperForm.schoolName.trim() || DEFAULT_SCHOOL_NAME,
          examDate: paperForm.examDate,
          paperSet: paperForm.paperSet,
          subjectCode: buildPaperBp.subjectCode || "",
          academicSession: paperForm.academicSession || activeSession,
        },
      });
      setBuildPaperBp(null);
      // this page stays alive behind the paper; a button left busy would still be greyed out when you come back
      setBuildingPaper(false);
      toast.success(`Created draft paper "${created.title}"`);
      router.push(autoGenerateWithAI ? `/papers/${created.id}?aiGenerate=true` : `/papers/${created.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBuildingPaper(false);
    }
  }

  const newBlueprintHref = (() => {
    const q = new URLSearchParams();
    if (classFilter !== "ALL") q.set("className", classFilter);
    if (subjectFilter !== "ALL") q.set("subject", subjectFilter);
    const qs = q.toString();
    return `/blueprints/new${qs ? `?${qs}` : ""}`;
  })();
  const savedBp = justSaved ? items.find((b) => b.id === justSaved.id) ?? null : null;
  // the filters may be on another class: the list shows only what they match, the banner says where the new one is
  const savedHidden = savedBp !== null && !displayedBlueprints.some((b) => b.id === savedBp.id);
  const manageableShown = displayedBlueprints.filter((b) => canManageBlueprint(b));
  const checked = ticks.key === filterKey ? ticks.ids : new Set<string>();
  const allShownChecked = manageableShown.length > 0 && manageableShown.every((b) => checked.has(b.id));
  // a ticked blueprint the filters now hide still counts, so the bar says so
  // only blueprints in view count: changing a filter drops the ones it hides from the selection
  const checkedIds = displayedBlueprints.filter((b) => checked.has(b.id) && canManageBlueprint(b)).map((b) => b.id);
  const checkedCount = checkedIds.length;


  return (
    <div className="space-y-6">
      <PageHeader
        title="Exam Blueprints & Quotas"
        description={`Exam blueprints define marks, section formats, and chapter allocations for each subject in Session ${activeSession}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="btn btn-ghost border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 text-xs py-1.5"
              title="Print or save the blueprints of an exam for students, class by class"
            >
              <Printer size={15} className="text-slate-600" /> Export blueprints
            </button>
            {canCreate && (
            <Link
              href="/blueprints/new?import=true&tab=ai"
              className="btn btn-ghost border border-indigo-200 bg-indigo-50/80 text-indigo-900 hover:bg-indigo-100 text-xs py-1.5 font-bold flex items-center gap-1.5"
              title="Parse MP Board circular, syllabus image, PDF, or text into a blueprint using Gemini AI"
            >
              <Sparkles size={15} className="text-indigo-600" /> AI Blueprint Creator
            </Link>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setRolloverOpen(true)}
                className="btn btn-ghost border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 text-xs py-1.5"
                title="Carry forward blueprints, classes & syllabus into a new session"
              >
                <RotateCcw size={15} className="text-slate-600" /> Rollover Session
              </button>
            )}
            {canCreate && (
              <Link
                href="/blueprints/setup"
                className="btn btn-ghost border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 text-xs py-1.5"
                title="Create or update the blueprints of one exam for many classes and subjects at once"
              >
                <Layers size={15} className="text-slate-600" /> Set up an exam
              </Link>
            )}
            {canCreate && (
              <Link href={newBlueprintHref} className="btn btn-primary text-xs py-1.5">
                <Plus size={15} /> New blueprint
              </Link>
            )}
          </div>
        }
      />

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {savedBp && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Check size={16} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-emerald-950">
                {justSaved?.created ? "Blueprint created" : "Blueprint saved"}: {savedBp.name}
              </p>
              <p className="text-sm text-emerald-900/80">
                {savedBp.book.className} · {savedBp.book.subject} · {blueprintTotalMarks(savedBp.sections)} marks.{" "}
                {savedHidden ? "It is not in the list below because of the filters." : "Next, build an exam paper from it."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {savedHidden && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setClassFilter(savedBp.book.className);
                  setSubjectFilter("ALL");
                  setExamTypeFilter("ALL");
                  setSearchQuery("");
                  setSelectedId(savedBp.id);
                }}
              >
                Show it
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={() => openBuildPaperModal(savedBp)}>
              <FileText size={15} /> Build exam paper
            </button>
            {canCreate && (
              <Link
                href={`/blueprints/new?className=${encodeURIComponent(savedBp.book.className)}`}
                className="btn"
                onClick={() => setJustSaved(null)}
              >
                <Plus size={15} /> Another for {savedBp.book.className}
              </Link>
            )}
            <button type="button" className="btn btn-ghost btn-icon" aria-label="Dismiss" onClick={() => setJustSaved(null)}>
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Top Filter Card (Matching Books & Syllabus) */}
      <div className="card p-4 space-y-3 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500">Class:</span>
              <select
                className="input py-1 px-2.5 text-xs w-40"
                value={classFilter}
                onChange={(e) => {
                  setClassFilter(e.target.value);
                  setSubjectFilter("ALL");
                }}
              >
                <option value="ALL">All Classes ({availableClasses.length})</option>
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500">Subject:</span>
              <select
                className="input py-1 px-2.5 text-xs w-48"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
              >
                <option value="ALL">All Subjects ({availableSubjects.length})</option>
                {availableSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500">Exam Term:</span>
              <select
                className="input py-1 px-2.5 text-xs w-36"
                value={examTypeFilter}
                onChange={(e) => setExamTypeFilter(e.target.value)}
              >
                <option value="ALL">All Terms</option>
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {EXAM_TYPE_LABEL[t] || t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500">Search:</span>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Find blueprint..."
                  className="input py-1 pl-7 pr-2.5 text-xs w-44"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Showing <strong>{displayedBlueprints.length}</strong> of {sessionItems.length} blueprints
          </div>
        </div>
      </div>

      {checkedCount > 0 && (
        <div
          role="region"
          aria-label="Change selected blueprints"
          className="sticky top-14 z-30 flex flex-wrap items-end gap-3 rounded-2xl border border-indigo-200 bg-white/95 px-4 py-3 backdrop-blur"
          style={{ boxShadow: "var(--shadow-lift)" }}
        >
          <div className="mr-auto min-w-0 self-center">
            <p className="text-sm font-semibold text-slate-900">{plural(checkedCount, "blueprint")} selected</p>
            <p className="text-xs text-slate-500">
              Leave a field as it is to keep each blueprint&apos;s own value.
            </p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Exam</span>
            <select className="input w-44 py-1.5 text-sm" value={bulkExam} onChange={(e) => setBulkExam(e.target.value)} disabled={bulkBusy}>
              <option value="">Keep as it is</option>
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EXAM_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-600">Time allowed (minutes)</span>
            <input
              className="input w-40 py-1.5 text-sm tabular-nums"
              type="number"
              inputMode="numeric"
              min={5}
              max={600}
              step={5}
              placeholder="Keep as it is"
              value={bulkMinutes}
              onChange={(e) => setBulkMinutes(e.target.value)}
              disabled={bulkBusy}
            />
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-primary"
              disabled={bulkBusy || (!bulkExam && bulkMinutes.trim() === "")}
              onClick={() => void runBulk("update")}
            >
              {bulkBusy ? "Applying…" : `Apply to ${plural(checkedCount, "blueprint")}`}
            </button>
            <button type="button" className="btn btn-danger" disabled={bulkBusy} onClick={() => void runBulk("delete")}>
              <Trash2 size={15} /> Delete
            </button>
            <button type="button" className="btn btn-ghost btn-icon" aria-label="Clear the selection" disabled={bulkBusy} onClick={clearBulk}>
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {!loaded ? (
        <ListSkeleton rows={4} />
      ) : sessionItems.length === 0 ? (
        <EmptyState
          icon={Ruler}
          title={`No blueprints configured for Session ${activeSession}`}
          description="Start by creating an exam blueprint or initializing standard classes in the Curriculum Hub."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/classes" className="btn btn-primary">
                <GraduationCap size={16} /> Open Classes &amp; Subjects Hub
              </Link>
              <Link href="/blueprints/setup" className="btn btn-ghost border border-slate-200">
                <Layers size={16} /> Set up an exam for many classes
              </Link>
              <Link href="/blueprints/new" className="btn btn-ghost border border-slate-200">
                <Plus size={16} /> New blueprint
              </Link>
            </div>
          }
        />
      ) : displayedBlueprints.length === 0 ? (
        <EmptyState
          icon={Ruler}
          title={
            classFilter !== "ALL" || subjectFilter !== "ALL"
              ? `No blueprints for ${classFilter !== "ALL" ? classFilter : ""} ${subjectFilter !== "ALL" ? `· ${subjectFilter}` : ""}`
              : activeExam && examTypeFilter === activeExam.examType
                ? `No ${EXAM_TYPE_LABEL[activeExam.examType]} blueprints yet`
                : "No matching blueprints"
          }
          description={
            classFilter !== "ALL" || subjectFilter !== "ALL"
              ? `Create an exam blueprint for ${subjectFilter !== "ALL" ? subjectFilter : classFilter} to define question formats, marks, and chapter quotas.`
              : "No blueprints match your current filter settings. Try clearing your filters."
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                href={newBlueprintHref}
                className="btn btn-primary"
              >
                <Plus size={16} /> Create Blueprint {subjectFilter !== "ALL" ? `for ${subjectFilter}` : ""}
              </Link>
              <button
                type="button"
                className="btn btn-ghost border border-slate-200"
                onClick={() => {
                  setClassFilter("ALL");
                  setSubjectFilter("ALL");
                  setExamTypeFilter("ALL");
                  setSearchQuery("");
                }}
              >
                Reset Filters
              </button>
            </div>
          }
        />
      ) : (
        <>
          {/* Mobile Tab Switcher (< lg screens) */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-xl xl:hidden">
            <button
              type="button"
              onClick={() => setMobileTab("directory")}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                mobileTab === "directory" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Ruler size={14} /> Blueprints ({displayedBlueprints.length})
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("details")}
              disabled={!selected}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                mobileTab === "details" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers size={14} /> {selected ? selected.name : "Blueprint Details"}
            </button>
          </div>

          <div className="grid items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
            {/* LEFT COLUMN: Blueprints List */}
            <div
              className={`xl:sticky xl:top-16 xl:max-h-[calc(100vh-5rem)] flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden ${
                mobileTab === "details" ? "hidden xl:flex" : "flex"
              }`}
            >
              <div className="p-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
                {manageableShown.length > 0 ? (
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider cursor-pointer">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                      checked={allShownChecked}
                      ref={(el) => {
                        if (el) el.indeterminate = !allShownChecked && checkedCount > 0;
                      }}
                      onChange={() =>
                        setTicks({ key: filterKey, ids: allShownChecked ? new Set() : new Set(manageableShown.map((b) => b.id)) })
                      }
                      aria-label={allShownChecked ? "Clear the selection" : "Select every blueprint shown"}
                    />
                    Blueprints ({displayedBlueprints.length})
                  </label>
                ) : (
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Ruler size={14} className="text-indigo-600" /> Blueprints ({displayedBlueprints.length})
                  </span>
                )}
                {canCreate && (
                <Link href={newBlueprintHref} className="btn btn-primary text-[11px] py-1 px-2.5 gap-1">
                  <Plus size={13} /> New
                </Link>
                )}
              </div>
              <ul className="overflow-y-auto overscroll-contain flex-1 p-2 space-y-1.5 focus:outline-none" aria-label="Blueprints">
                {displayedBlueprints.map((bp) => {
                  const active = selected?.id === bp.id;
                  const totalMarks = blueprintTotalMarks(bp.sections);

                  const manageable = canManageBlueprint(bp);
                  const isChecked = checked.has(bp.id);
                  const paperCount = bp._count?.papers ?? 0;
                  const finalCount = bp.papers?.filter((p) => p.status === "FINAL").length ?? 0;
                  return (
                    <li key={bp.id}>
                      <div
                        className={`group relative rounded-xl border p-3 transition ${manageable ? "pl-10" : ""} ${
                          active ? "border-indigo-500/80 ring-1 ring-indigo-500/20 bg-indigo-50/90 text-indigo-950 shadow-2xs" : isChecked ? "border-indigo-300 bg-indigo-50/40" : paperCount > 0 ? "border-emerald-200 bg-emerald-50/50 hover:border-emerald-300" : "border-slate-200 hover:border-slate-300 bg-white"
                        }`}
                      >
                        {paperCount > 0 && (
                          <span aria-hidden className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-emerald-500" />
                        )}
                        {manageable && (
                          <input
                            type="checkbox"
                            className="absolute left-3.5 top-3.5 z-10 h-4 w-4 cursor-pointer rounded border-slate-300 accent-indigo-600"
                            checked={isChecked}
                            onChange={() => toggleChecked(bp.id)}
                            aria-label={`Select ${bp.name}`}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(bp.id);
                            setMobileTab("details");
                            if (typeof window !== "undefined") {
                              const el = document.getElementById("blueprint-detail-workspace");
                              if (el && (el.getBoundingClientRect().top < 20 || window.innerWidth < 1024)) {
                                el.scrollIntoView({ behavior: "smooth", block: "start" });
                              }
                            }
                          }}
                          aria-pressed={active}
                          className="block w-full rounded-lg text-left after:absolute after:inset-0 after:rounded-xl"
                        >
                        <div className="flex items-center justify-between gap-2">
                          <span className="block font-semibold text-sm text-slate-900 truncate">{bp.name}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {(bp as any).curriculumMode === "STANDARD_MPBSE" && (
                              <span className="inline-flex items-center rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 ring-1 ring-inset ring-emerald-600/20 whitespace-nowrap">
                                MPBSE Official
                              </span>
                            )}
                            {(bp as any).curriculumMode === "CUSTOM_SCHOOL" && (
                              <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 ring-1 ring-inset ring-indigo-600/20 whitespace-nowrap">
                                School Exam
                              </span>
                            )}
                            <span className="inline-flex shrink-0 items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 ring-1 ring-inset ring-slate-600/10 whitespace-nowrap">
                              {EXAM_TYPE_LABEL[bp.examType as ExamType] || bp.examType}
                            </span>
                          </div>
                        </div>
                        <span className="mt-0.5 block text-xs text-slate-600 truncate">
                          {bp.book.className} · {bp.book.subject}
                        </span>
                        <span className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="truncate">
                            {totalMarks} marks · {bp.durationMin} mins · {plural(bp.sections.length, "section")}
                          </span>
                          {paperCount > 0 && (
                            <span
                              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20"
                              title={`${plural(paperCount, "paper")} built from this blueprint${finalCount ? ` (${finalCount} final)` : ""}`}
                            >
                              <FileText size={10} /> {plural(paperCount, "paper")}
                            </span>
                          )}
                        </span>
                      </button>
                      <div className="absolute right-2 top-2 z-10 flex gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity bg-white/95 rounded-lg p-0.5 shadow-2xs border border-slate-200/60">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-xs p-1"
                          title="View and download blueprint specification in JSON format"
                          aria-label={`View JSON for ${bp.name}`}
                          onClick={() => setJsonModalBlueprint(bp)}
                        >
                          <Code2 size={12} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-xs p-1"
                          title="Duplicate blueprint"
                          aria-label={`Duplicate ${bp.name}`}
                          onClick={() => duplicate(bp)}
                        >
                          <Copy size={12} />
                        </button>
                        <Link
                          href={`/blueprints/${bp.id}`}
                          className="btn btn-ghost btn-icon btn-xs p-1"
                          title="Edit blueprint"
                          aria-label={`Edit ${bp.name}`}
                        >
                          <Pencil size={12} />
                        </Link>
                        {canManageBlueprint(bp) && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-xs p-1 hover:bg-red-50 hover:text-red-700"
                            title="Delete blueprint"
                            aria-label={`Delete ${bp.name}`}
                            onClick={() => remove(bp)}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* RIGHT COLUMN: Focused Blueprint Studio & Launcher Workspace */}
          {selected && (
            <div
              id="blueprint-detail-workspace"
              className={`space-y-6 ${mobileTab === "directory" ? "hidden xl:block" : "block"}`}
            >
              {/* Mobile Back to Blueprints Button */}
              <div className="xl:hidden flex items-center justify-between gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => setMobileTab("directory")}
                  className="btn btn-ghost border border-slate-200 text-xs py-1.5 px-3 inline-flex items-center gap-1.5 font-semibold text-slate-800"
                >
                  ← Back to Blueprints
                </button>
                <span className="text-xs text-slate-500 font-medium truncate">
                  {selected.name}
                </span>
              </div>

              {/* Card 1: Blueprint Header & Quick Actions */}
              <div className="card p-6 space-y-6 bg-white" style={{ boxShadow: "var(--shadow-card)" }}>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-bold text-slate-900">{selected.name}</h2>
                      <span className="badge !bg-indigo-50 !text-indigo-700 border border-indigo-200/50">
                        {EXAM_TYPE_LABEL[selected.examType as ExamType] || selected.examType} Exam
                      </span>
                      {(selected as any).curriculumMode === "STANDARD_MPBSE" && (
                        <span className="badge !bg-emerald-50 !text-emerald-800 border border-emerald-300 font-bold">
                          🏛️ MPBSE Official Pattern
                        </span>
                      )}
                      {(selected as any).curriculumMode === "CUSTOM_SCHOOL" && (
                        <span className="badge !bg-indigo-50 !text-indigo-800 border border-indigo-300 font-bold">
                          🏫 School Term Pattern
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {selected.book.className} · {selected.book.subject} · {selected.book.title}
                    </p>
                    {(selected as any).curriculumMode === "STANDARD_MPBSE" && (
                      <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">📜 Statutory Compliance:</span>
                          <span>
                            {isMpbseTwoMarkOrRequiredClass(selected.book.className)
                              ? "MPBSE Board Pattern Aligned • 100% Alternative OR Choice Enforced for 2m/3m/4m"
                              : "MPBSE Circular 465/2026 Aligned • 100% Alternative OR Choice Enforced for 3m/4m"}
                          </span>
                        </div>
                        <span className="text-[10px] bg-emerald-200/80 text-emerald-900 font-bold px-2 py-0.5 rounded shrink-0">
                          Board Certified
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openBuildPaperModal(selected)}
                      className="btn btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                      title="Build a question paper using this blueprint"
                    >
                      <FileText size={14} /> Build Paper
                    </button>
                    <Link
                      href={`/blueprints/${selected.id}`}
                      className="btn btn-ghost border border-slate-200 text-xs py-1.5 px-2.5 inline-flex items-center gap-1"
                      title={canManageBlueprint(selected) ? "Edit blueprint configuration" : "View blueprint specification"}
                    >
                      <Pencil size={13} /> {canManageBlueprint(selected) ? "Edit" : "View"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setJsonModalBlueprint(selected)}
                      className="btn btn-ghost border border-slate-200 text-xs py-1.5 px-2.5 inline-flex items-center gap-1"
                      title="View and download blueprint specification in JSON format"
                    >
                      <Code2 size={13} /> JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicate(selected)}
                      className="btn btn-ghost border border-slate-200 text-xs py-1.5 px-2.5 inline-flex items-center gap-1"
                      title="Duplicate blueprint"
                    >
                      <Copy size={13} /> Duplicate
                    </button>
                    {canManageBlueprint(selected) && (
                      <button
                        type="button"
                        onClick={() => remove(selected)}
                        className="btn btn-ghost border border-slate-200 text-red-600 hover:bg-red-50 text-xs py-1.5 px-2.5 inline-flex items-center gap-1"
                        title="Delete blueprint"
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </div>
                </div>

                {/* Papers built from this blueprint */}
                {(() => {
                  const papers = selected.papers ?? [];
                  const count = selected._count?.papers ?? papers.length;
                  if (count === 0) {
                    return (
                      <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-500">
                        <FileText size={14} className="text-slate-400" />
                        No papers have been built from this blueprint yet.
                      </div>
                    );
                  }
                  const finals = papers.filter((p) => p.status === "FINAL").length;
                  const drafts = papers.length - finals;
                  const shown = papers.slice(0, 5);
                  return (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                            <FileText size={14} />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-emerald-950">
                              {plural(count, "paper")} built from this blueprint
                            </p>
                            {papers.length > 0 && (
                              <p className="text-[11px] text-emerald-800/80">
                                {finals} final · {drafts} draft
                              </p>
                            )}
                          </div>
                        </div>
                        <Link href="/papers" className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-800 hover:underline">
                          All papers <ChevronRight size={13} />
                        </Link>
                      </div>
                      {shown.length > 0 && (
                        <ul className="mt-2.5 divide-y divide-emerald-100 overflow-hidden rounded-lg border border-emerald-100 bg-white">
                          {shown.map((p) => (
                            <li key={p.id}>
                              <Link
                                href={`/papers/${p.id}`}
                                className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-emerald-50/60"
                              >
                                <span className="truncate font-medium text-slate-800">{p.title}</span>
                                <span className="flex shrink-0 items-center gap-2">
                                  <span className="text-[10px] text-slate-500">
                                    {new Date(p.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                                  </span>
                                  <span
                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-inset ${
                                      p.status === "FINAL"
                                        ? "bg-emerald-50 text-emerald-800 ring-emerald-600/20"
                                        : "bg-amber-50 text-amber-800 ring-amber-600/20"
                                    }`}
                                  >
                                    {p.status === "FINAL" ? "Final" : "Draft"}
                                  </span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                      {papers.length > shown.length && (
                        <p className="mt-1.5 text-[11px] text-emerald-800/80">+{papers.length - shown.length} more</p>
                      )}
                    </div>
                  );
                })()}

                {/* Summary Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Total Marks</span>
                    <span className="text-xl font-bold text-slate-900 mt-0.5 block">{selectedTotalMarks}</span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Duration</span>
                    <span className="text-xl font-bold text-slate-900 mt-0.5 block">{selected.durationMin} mins</span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Sections</span>
                    <span className="text-xl font-bold text-slate-900 mt-0.5 block">{selected.sections.length}</span>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Question Slots</span>
                    <span className="text-xl font-bold text-slate-900 mt-0.5 block">{selectedTotalQuestions}</span>
                  </div>
                </div>

                {/* Sections Breakdown */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Exam Sections ({selected.sections.length})
                    </h3>
                    <span className="text-xs text-slate-500">
                      Total: {selectedTotalQuestions} questions · {selectedTotalMarks} marks
                    </span>
                  </div>

                  <div className="space-y-2">
                    {selected.sections.map((sec, idx) => (
                      <div
                        key={sec.id || idx}
                        className="rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 flex flex-wrap items-center justify-between gap-3 hover:border-slate-300 transition"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{sec.title}</span>
                            <span className="badge !bg-indigo-50 !text-indigo-700 border border-indigo-200/50 text-[10px] uppercase font-semibold">
                              {sec.type}
                            </span>
                            {sec.orChoiceMode === "REQUIRED" ? (
                              <span className="badge bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold">
                                OR Required
                              </span>
                            ) : sec.orChoiceMode === "NOT_REQUIRED" ? (
                              <span className="badge bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-medium">
                                No OR
                              </span>
                            ) : (
                              <span className="badge bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-medium">
                                Board Default
                              </span>
                            )}
                          </div>
                          {sec.instructions && (
                            <p className="text-xs text-slate-500 italic">{sec.instructions}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs font-medium text-slate-700">
                          <span className="text-slate-500">{sec.count} questions × {sec.marksEach}m</span>
                          <span className="font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-md">
                            {sec.count * sec.marksEach} marks
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chapter Mark Allocations */}
                {selected.chapters.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Chapter Marks Allocation ({selected.chapters.length})
                      </h3>
                      <span className="text-xs text-slate-500">
                        Total: {selected.chapters.reduce((sum, c) => sum + c.marks, 0)} marks allocated
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {selected.chapters.map((ch, idx) => (
                        <div
                          key={ch.chapterId || idx}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 px-3 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold text-slate-500 shrink-0">Ch. {ch.chapter.number}</span>
                            <span className="text-slate-800 font-medium truncate">{ch.chapter.title}</span>
                          </div>
                          <span className="font-bold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded text-[11px] shrink-0">
                            {ch.marks}m
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Callout Card: Build Exam Paper */}
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-indigo-950">Ready to assemble an examination paper?</h4>
                    <p className="text-xs text-indigo-700 mt-0.5">
                      Generate customized question paper sets (Set A, B, C) matching this blueprint structure.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openBuildPaperModal(selected, true)}
                      className="btn bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs py-2 px-3 inline-flex items-center gap-1.5 font-bold shadow-xs"
                      title="Create paper and auto-generate questions with AI"
                    >
                      <Sparkles size={14} /> Generate with AI
                    </button>
                    <button
                      type="button"
                      onClick={() => openBuildPaperModal(selected, false)}
                      className="btn btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5"
                    >
                      <FileText size={14} /> Build Paper
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        </>
      )}

      {/* Unified Academic Rollover Modal */}
      {exportOpen && <BlueprintExportModal blueprints={sessionItems} session={activeSession} onClose={() => setExportOpen(false)} />}

      {rolloverOpen && (
        <AcademicRolloverModal
          currentSession={currentSession}
          availableSessions={availableSessions}
          onClose={() => setRolloverOpen(false)}
          onSuccess={(targetSession) => {
            setRolloverOpen(false);
            setSession(targetSession);
            void load();
          }}
        />
      )}

      {/* AI Blueprint Creator Modal */}
      {aiBlueprintOpen && (
        <AIBlueprintModal
          open={aiBlueprintOpen}
          initialAcademicSession={activeSession}
          onClose={() => setAiBlueprintOpen(false)}
          onCreated={(created) => {
            setAiBlueprintOpen(false);
            setSelectedId(created.id);
            void load();
          }}
        />
      )}

      {/* Build Exam Paper Modal */}
      {buildPaperBp !== null && (
        <Modal
          onClose={() => setBuildPaperBp(null)}
          title={`Build Exam Paper — ${buildPaperBp.book.className} ${buildPaperBp.book.subject}`}
          subtitle={`Based on blueprint "${buildPaperBp.name}" (${blueprintTotalMarks(buildPaperBp.sections)} Marks · ${buildPaperBp.durationMin} mins)`}
        >
          <form onSubmit={handleBuildPaperSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {error}
              </div>
            )}

            <Field label="Exam Paper Title">
              <input
                className="input text-xs"
                required
                value={paperForm.title}
                onChange={(e) => setPaperForm({ ...paperForm, title: e.target.value })}
                placeholder="e.g. Class 10 Science — Annual Examination 2025–26"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Exam Term">
                <div className="input text-xs bg-slate-50 flex items-center justify-between font-semibold text-slate-800">
                  <span>{EXAM_TYPE_LABEL[paperForm.examType as ExamType] || paperForm.examType}</span>
                  <span className="text-[10px] text-slate-500 font-normal">Blueprint Locked</span>
                </div>
              </Field>

              <Field label="Print Layout">
                <select
                  className="input text-xs"
                  value={paperForm.layout}
                  onChange={(e) =>
                    setPaperForm({ ...paperForm, layout: e.target.value as Layout })
                  }
                >
                  {LAYOUTS.map((l) => (
                    <option key={l} value={l}>
                      {LAYOUT_LABEL[l]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Initial Set Identifier">
                <input
                  className="input text-xs"
                  value={paperForm.paperSet}
                  onChange={(e) => setPaperForm({ ...paperForm, paperSet: e.target.value })}
                  placeholder="SET A"
                />
              </Field>

              <Field label="Exam Date (Optional)">
                <input
                  type="date"
                  className="input text-xs"
                  value={paperForm.examDate}
                  onChange={(e) => setPaperForm({ ...paperForm, examDate: e.target.value })}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="School Name">
                <input
                  className="input text-xs"
                  required
                  value={paperForm.schoolName}
                  onChange={(e) => setPaperForm({ ...paperForm, schoolName: e.target.value })}
                  placeholder={DEFAULT_SCHOOL_NAME}
                />
              </Field>

              <Field label="Academic Session">
                <select
                  className="input text-xs"
                  value={paperForm.academicSession}
                  onChange={(e) => setPaperForm({ ...paperForm, academicSession: e.target.value })}
                >
                  {ACADEMIC_SESSIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded text-indigo-600 focus:ring-indigo-500 mt-0.5"
                  checked={autoGenerateWithAI}
                  onChange={(e) => setAutoGenerateWithAI(e.target.checked)}
                />
                <div className="text-xs">
                  <span className="font-bold text-indigo-950 flex items-center gap-1.5">
                    <Sparkles size={13} className="text-indigo-600" />
                    Auto-generate all questions with AI after creating
                  </span>
                  <p className="text-[11px] text-indigo-700 mt-0.5">
                    Synthesizes board-standard questions and Figure Studio diagrams strictly balanced to blueprint chapter marks.
                  </p>
                </div>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setBuildPaperBp(null)}
                className="btn btn-ghost text-xs"
                disabled={buildingPaper}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary text-xs"
                disabled={buildingPaper || !paperForm.title.trim()}
              >
                {buildingPaper && <Spinner />}
                {buildingPaper ? "Creating Paper…" : "Create & Open Paper Studio"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <BlueprintJsonModal
        isOpen={Boolean(jsonModalBlueprint)}
        onClose={() => setJsonModalBlueprint(null)}
        blueprint={jsonModalBlueprint}
      />

    </div>
  );
}
