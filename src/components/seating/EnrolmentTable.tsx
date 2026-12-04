"use client";

import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import type { SeatingView } from "@/lib/seating/server";
import type { ClassRange } from "@/lib/seating/types";
import { checkEnrolment, rangeToRow, rowToRange, type EnrolRow } from "./enrolment";

export type ExamChoice = { id: string; name: string };

const OTHER = "__other__";
let keyN = 0;
const nextKey = () => `r${++keyN}`;
const cell = "input h-9 px-2 py-1 text-sm tabular-nums";

/** Roll ranges per class: one row each, with live counts. Rolls only; no student names are stored. */
export function EnrolmentTable({ examId, initial, dateSheetClasses, otherExams, onSaved }: {
  examId: string;
  initial: ClassRange[];
  dateSheetClasses: string[];
  otherExams: ExamChoice[];
  onSaved: (view: SeatingView) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const toRows = (cs: ClassRange[]) => cs.map((c) => rangeToRow(c, nextKey()));
  const [rows, setRows] = useState<EnrolRow[]>(() => toRows(initial));
  const [saved, setSaved] = useState(() => JSON.stringify(initial.map((c) => rowToRange(rangeToRow(c, "")))));
  const [busy, setBusy] = useState(false);

  const check = useMemo(() => checkEnrolment(rows), [rows]);
  const dirty = JSON.stringify(rows.map(rowToRange)) !== saved;
  const used = new Set(rows.map((r) => r.className.trim()));
  const addable = dateSheetClasses.filter((c) => !used.has(c));

  const patch = (key: string, p: Partial<EnrolRow>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const add = (className: string) => setRows((rs) => [...rs, { key: nextKey(), className, from: "", to: "", excluded: "", extra: "" }]);
  const adopt = (view: SeatingView) => {
    setRows(toRows(view.classes));
    setSaved(JSON.stringify(view.classes.map((c) => rowToRange(rangeToRow(c, "")))));
    onSaved(view);
  };

  const save = async () => {
    setBusy(true);
    try {
      adopt(await api<SeatingView>(`/api/exams/${examId}/seating/enrolment`, { method: "PUT", json: { classes: rows.map(rowToRange) } }));
      toast.success("Enrolment saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the enrolment");
    } finally {
      setBusy(false);
    }
  };

  const copyFrom = async (fromExamId: string) => {
    const name = otherExams.find((x) => x.id === fromExamId)?.name ?? "that exam";
    if (rows.length > 0 && !(await confirm({ title: "Replace the roll list?", message: `The classes below are replaced by the roll list of ${name}. Unsaved edits are lost.`, confirmLabel: "Copy", tone: "danger" }))) return;
    setBusy(true);
    try {
      adopt(await api<SeatingView>(`/api/exams/${examId}/seating/enrolment`, { method: "POST", json: { fromExamId } }));
      toast.success(`Copied the roll list of ${name}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not copy the roll list");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="input h-9 w-56 py-1 text-sm"
          aria-label="Add class"
          value=""
          onChange={(e) => e.target.value && add(e.target.value === OTHER ? "" : e.target.value)}
        >
          <option value="">Add class…</option>
          {addable.length > 0 && (
            <optgroup label="From the date sheet">
              {addable.map((c) => <option key={c} value={c}>{c}</option>)}
            </optgroup>
          )}
          <option value={OTHER}>Another class…</option>
        </select>
        <select
          className="input h-9 w-56 py-1 text-sm"
          aria-label="Copy from exam"
          value=""
          disabled={busy || otherExams.length === 0}
          onChange={(e) => e.target.value && void copyFrom(e.target.value)}
        >
          <option value="">Copy from exam…</option>
          {otherExams.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <div className="ml-auto flex items-center gap-3">
          {dirty && <span className="text-xs text-slate-500">Unsaved changes</span>}
          <button type="button" className="btn btn-primary" disabled={busy || !check.ok || !dirty} onClick={() => void save()}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No classes yet. Add the classes taking this exam with their roll number ranges, or copy the list from another exam.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full table-fixed text-sm">
            <colgroup>
              <col className="w-[12%]" /><col className="w-[19%]" /><col className="w-[19%]" /><col className="w-[20%]" /><col className="w-[14%]" /><col className="w-[8%]" /><col className="w-10" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <th className="px-3 py-2">Class</th>
                <th className="px-2 py-2">Roll from</th>
                <th className="px-2 py-2">Roll to</th>
                <th className="px-2 py-2">Excluded</th>
                <th className="px-2 py-2">Extra</th>
                <th className="px-2 py-2 text-right">Count</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const msg = check.messages[i];
                const bad = msg ? "border-red-400 ring-1 ring-red-200" : "";
                return (
                  <tr key={r.key} className="border-b border-slate-100 align-top last:border-0">
                    <td className="px-3 py-2">
                      <input className={`${cell} w-full ${bad}`} aria-label="Class" aria-invalid={!!msg} value={r.className} onChange={(e) => patch(r.key, { className: e.target.value })} />
                    </td>
                    <td className="px-2 py-2"><input className={`${cell} w-full ${bad}`} inputMode="numeric" aria-label={`Roll from, ${r.className}`} aria-invalid={!!msg} value={r.from} onChange={(e) => patch(r.key, { from: e.target.value })} /></td>
                    <td className="px-2 py-2"><input className={`${cell} w-full ${bad}`} inputMode="numeric" aria-label={`Roll to, ${r.className}`} aria-invalid={!!msg} value={r.to} onChange={(e) => patch(r.key, { to: e.target.value })} /></td>
                    <td className="px-2 py-2"><input className={`${cell} w-full ${bad}`} aria-label={`Excluded rolls, ${r.className}`} placeholder="1005, 1017" value={r.excluded} onChange={(e) => patch(r.key, { excluded: e.target.value })} /></td>
                    <td className="px-2 py-2"><input className={`${cell} w-full ${bad}`} aria-label={`Extra rolls, ${r.className}`} placeholder="2001" value={r.extra} onChange={(e) => patch(r.key, { extra: e.target.value })} /></td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      <span className="inline-block pt-2 font-medium text-slate-800">{check.counts[i] ?? "—"}</span>
                    </td>
                    <td className="px-2 py-2">
                      <button type="button" className="btn btn-ghost btn-icon text-slate-400 hover:text-red-600" aria-label={`Remove ${r.className || "row"}`} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {rows.some((_, i) => check.messages[i]) && (
                <tr className="bg-red-50">
                  <td colSpan={7} className="px-3 py-2">
                    <ul className="space-y-0.5 text-xs font-medium text-red-700" role="alert">
                      {[...new Set(rows.flatMap((r, i) => {
                        const m = check.messages[i];
                        if (!m) return [];
                        const name = r.className.trim() || `Row ${i + 1}`;
                        return [m.includes(name) ? m : `${name}: ${m}`];
                      }))].map((m) => <li key={m}>{m}</li>)}
                    </ul>
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-800">
                <td className="px-3 py-2" colSpan={5}>Total students</td>
                <td className="px-2 py-2 text-right tabular-nums">{check.total}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
