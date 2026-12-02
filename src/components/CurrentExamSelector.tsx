"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ClipboardList } from "lucide-react";
import { EXAM_TYPE_LABEL } from "@/lib/constants";
import { useCurrentExam } from "@/lib/currentExam";

/** The exam the screens open on, beside the year switcher. A pick here lasts for this tab only. */
export function CurrentExamSelector({ compact = false, tone = "light" }: { compact?: boolean; tone?: "light" | "dark" }) {
  const { exams, active, schoolCurrent, setActive } = useCurrentExam();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (exams.length === 0) return null;

  const sessions = Array.from(new Set(exams.map((e) => e.academicSession)));
  const light = tone === "light";
  const label = active ? EXAM_TYPE_LABEL[active.examType] : "All exams";

  return (
    <div className="relative inline-block text-left" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 rounded-lg border text-xs font-medium transition ${compact ? "px-2 py-1" : "px-3 py-1.5"} ${
          light
            ? "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50"
            : "border-indigo-700/60 bg-indigo-950/40 text-indigo-100 hover:bg-white/10"
        }`}
        title="The exam Blueprints and Papers open on"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <ClipboardList size={14} className={light ? "text-indigo-600" : "text-amber-300"} />
        {!compact && <span className={light ? "font-normal text-slate-500" : "font-normal text-indigo-300/80"}>Exam</span>}
        <strong className={`font-semibold ${light ? "text-slate-900" : "text-white"}`}>{label}</strong>
        <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""} ${light ? "text-slate-400" : "text-indigo-300"}`} />
      </button>

      {open && (
        <div className="anim-pop absolute right-0 z-50 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-black/5" role="menu">
          <div className="mb-1.5 border-b border-slate-100 px-2 py-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Exam</p>
            <p className="text-xs text-slate-600">Blueprints and Papers open on this exam. Your pick lasts until you close this tab.</p>
          </div>
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {sessions.map((session) => (
              <div key={session}>
                <p className="px-2.5 pt-1 text-[11px] font-semibold text-slate-400">{session}</p>
                {exams
                  .filter((e) => e.academicSession === session)
                  .map((e) => {
                    const on = active?.id === e.id;
                    return (
                      <button
                        key={e.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setActive(e.id);
                          setOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                          on ? "bg-indigo-50 font-semibold text-indigo-900" : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {EXAM_TYPE_LABEL[e.examType]}
                          {e.id === schoolCurrent?.id && <span className="badge text-[10px]">Current</span>}
                        </span>
                        {on && <Check size={14} className="text-indigo-600" />}
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
