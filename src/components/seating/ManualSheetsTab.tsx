"use client";

import { ClipboardList, Copy, DoorOpen, FileText, Plus, Trash2, Users, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EmptyState, useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import { manualProblems, parseRolls, type ManualRow } from "@/lib/seating/manual";
import type { ManualSheet } from "@/lib/seating/manualServer";
import type { SeatingView } from "@/lib/seating/server";

/** A row as typed: left-out rolls stay one text box until saved. */
type DraftRow = { room: string; className: string; from: string; to: string; leaveOut: string };
type Draft = { id: string; name: string; rows: DraftRow[] };

const blank = (room = "", className = ""): DraftRow => ({ room, className, from: "", to: "", leaveOut: "" });
const toDraft = (s: ManualSheet): Draft => ({ id: s.id, name: s.name, rows: s.rows.map((r) => ({ ...r, leaveOut: r.leaveOut.join(", ") })) });
const toRows = (rows: DraftRow[]): ManualRow[] =>
  rows.map((r) => ({ room: r.room.trim(), className: r.className.trim(), from: r.from.trim(), to: r.to.trim(), leaveOut: parseRolls(r.leaveOut) }));
const isEmpty = (r: DraftRow) => !r.room.trim() && !r.className.trim() && !r.from.trim() && !r.to.trim() && !r.leaveOut.trim();

const PRINTS: { kind: "class" | "room" | "absentee"; title: string; hint: string; icon: LucideIcon }[] = [
  { kind: "class", title: "Class list", hint: "For the notice board", icon: Users },
  { kind: "room", title: "Room list", hint: "For each room door", icon: DoorOpen },
  { kind: "absentee", title: "Absentee sheet", hint: "For invigilators", icon: ClipboardList },
];

/** Seating typed in by hand (room, class, roll range), only to print the class list, room list and absentee sheet. */
export function ManualSheetsTab({ examId, view }: { examId: string; view: SeatingView }) {
  const toast = useToast();
  const confirm = useConfirm();
  const base = `/api/exams/${examId}/seating/manual`;
  const [sheets, setSheets] = useState<ManualSheet[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api<ManualSheet[]>(base).then(
      (s) => !cancelled && setSheets(s),
      (e) => !cancelled && toast.error(e instanceof Error ? e.message : "Could not load the manual sheets"),
    );
    return () => {
      cancelled = true;
    };
  }, [base, toast]);

  const saved = sheets?.find((s) => s.id === draft?.id) ?? null;
  // rows left completely empty are ignored, so a spare row at the end never blocks saving
  const rows = useMemo(() => (draft ? toRows(draft.rows.filter((r) => !isEmpty(r))) : []), [draft]);
  const keptIndex = useMemo(() => (draft ? draft.rows.map((r, i) => (isEmpty(r) ? -1 : i)).filter((i) => i >= 0) : []), [draft]);
  const problems = useMemo(() => manualProblems(rows), [rows]);
  const problemsOf = (i: number) => problems.filter((p) => p.row >= 0 && keptIndex[p.row] === i);
  const sheetProblems = problems.filter((p) => p.row < 0);
  const dirty = !!draft && !!saved && (draft.name.trim() !== saved.name || JSON.stringify(rows) !== JSON.stringify(saved.rows));

  const open = async (s: ManualSheet) => {
    if (dirty && !(await confirm({ title: "Leave without saving?", message: "Your changes to this sheet are not saved.", confirmLabel: "Leave", tone: "danger" }))) return;
    const d = toDraft(s);
    setDraft(d.rows.length ? d : { ...d, rows: [blank()] });
  };

  const create = async () => {
    if (dirty && !(await confirm({ title: "Leave without saving?", message: "Your changes to this sheet are not saved.", confirmLabel: "Leave", tone: "danger" }))) return;
    try {
      const s = await api<ManualSheet>(base, { method: "POST", json: { name: `Sheet ${(sheets?.length ?? 0) + 1}`, rows: [] } });
      setSheets((all) => [...(all ?? []), s]);
      setDraft({ id: s.id, name: s.name, rows: [blank()] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add the sheet");
    }
  };

  const save = async () => {
    if (!draft || problems.length || !draft.name.trim()) return;
    setSaving(true);
    try {
      const s = await api<ManualSheet>(`${base}/${draft.id}`, { method: "PUT", json: { name: draft.name.trim(), rows } });
      setSheets((all) => (all ?? []).map((x) => (x.id === s.id ? s : x)));
      setDraft((d) => (d ? { ...d, name: s.name } : d));
      toast.success("Sheet saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the sheet");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!draft || !(await confirm({ title: `Delete "${saved?.name ?? draft.name}"?`, message: "The sheet and all its rows are deleted.", confirmLabel: "Delete", tone: "danger" }))) return;
    try {
      await api(`${base}/${draft.id}`, { method: "DELETE" });
      setSheets((all) => (all ?? []).filter((x) => x.id !== draft.id));
      setDraft(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete the sheet");
    }
  };

  const setRow = (i: number, patch: Partial<DraftRow>) => setDraft((d) => (d ? { ...d, rows: d.rows.map((r, k) => (k === i ? { ...r, ...patch } : r)) } : d));
  const copyRow = (i: number) => setDraft((d) => (d ? { ...d, rows: [...d.rows.slice(0, i + 1), blank(d.rows[i].room, d.rows[i].className), ...d.rows.slice(i + 1)] } : d));
  const deleteRow = (i: number) => setDraft((d) => (d ? { ...d, rows: d.rows.length > 1 ? d.rows.filter((_, k) => k !== i) : [blank()] } : d));
  const addRow = () => setDraft((d) => (d ? { ...d, rows: [...d.rows, blank(d.rows[d.rows.length - 1]?.room ?? "")] } : d));

  if (!sheets) return <p className="text-sm text-slate-500">Loading…</p>;

  const canPrint = !!saved && saved.rows.length > 0 && !dirty;
  const input = "input h-9 w-full text-sm";

  return (
    <section className="space-y-5" aria-label="Manual sheets">
      <p className="max-w-2xl text-sm text-slate-600">
        Already have a seating plan on paper or in Excel? Type in which roll numbers sit in which room, and print the class list, room list and absentee sheet.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {sheets.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={draft?.id === s.id}
            onClick={() => void open(s)}
            className={`btn btn-sm ${draft?.id === s.id ? "border-indigo-600 bg-indigo-50 text-indigo-700" : ""}`}
          >
            <FileText size={14} aria-hidden /> {s.name}
          </button>
        ))}
        <button type="button" className="btn btn-sm btn-primary" onClick={() => void create()}>
          <Plus size={14} aria-hidden /> New sheet
        </button>
      </div>

      {!draft && (
        <EmptyState
          icon={FileText}
          title={sheets.length ? "Open a sheet" : "No manual sheets yet"}
          description={sheets.length ? "Pick a sheet above to change or print it." : "Add a sheet, then type one row for each class in each room."}
        />
      )}

      {draft && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Sheet name
              <input className="input h-9 w-64 text-sm" value={draft.name} maxLength={120} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <button type="button" className="btn btn-sm btn-primary" disabled={saving || !!problems.length || !draft.name.trim() || !dirty} onClick={() => void save()}>
              {saving ? "Saving…" : dirty ? "Save" : "Saved"}
            </button>
            <button type="button" className="btn btn-sm ml-auto text-rose-700" onClick={() => void remove()}>
              <Trash2 size={14} aria-hidden /> Delete sheet
            </button>
          </div>

          <datalist id="manual-rooms">{view.rooms.map((r) => <option key={r.id} value={r.name} />)}</datalist>
          <datalist id="manual-classes">{view.classes.map((c) => <option key={c.className} value={c.className} />)}</datalist>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-slate-600">
                  <th className="w-8 py-1 font-medium">#</th>
                  <th className="py-1 font-medium">Room</th>
                  <th className="py-1 font-medium">Class</th>
                  <th className="w-28 py-1 font-medium">Roll from</th>
                  <th className="w-28 py-1 font-medium">Roll to</th>
                  <th className="py-1 font-medium">Leave out <span className="font-normal text-slate-400">(optional)</span></th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody>
                {draft.rows.map((r, i) => {
                  const own = problemsOf(i);
                  return (
                    <tr key={i} className="align-top">
                      <td className="py-1.5 pr-2 text-slate-400">{i + 1}</td>
                      <td className="py-1 pr-2"><input className={input} aria-label={`Room, row ${i + 1}`} list="manual-rooms" value={r.room} maxLength={80} onChange={(e) => setRow(i, { room: e.target.value })} /></td>
                      <td className="py-1 pr-2"><input className={input} aria-label={`Class, row ${i + 1}`} list="manual-classes" value={r.className} maxLength={80} onChange={(e) => setRow(i, { className: e.target.value })} /></td>
                      <td className="py-1 pr-2"><input className={`${input} font-mono`} aria-label={`Roll from, row ${i + 1}`} inputMode="numeric" value={r.from} maxLength={12} onChange={(e) => setRow(i, { from: e.target.value })} /></td>
                      <td className="py-1 pr-2"><input className={`${input} font-mono`} aria-label={`Roll to, row ${i + 1}`} inputMode="numeric" value={r.to} maxLength={12} onChange={(e) => setRow(i, { to: e.target.value })} /></td>
                      <td className="py-1 pr-2">
                        <input className={`${input} font-mono`} aria-label={`Leave out, row ${i + 1}`} placeholder="e.g. 907, 912" value={r.leaveOut} onChange={(e) => setRow(i, { leaveOut: e.target.value })} />
                        {own.map((p) => <p key={p.message} role="alert" className="mt-1 text-xs text-rose-700">{p.message}</p>)}
                      </td>
                      <td className="whitespace-nowrap py-1">
                        <button type="button" className="btn btn-sm px-2" title="Add a row below for the same room and class" aria-label={`Copy row ${i + 1}`} onClick={() => copyRow(i)}><Copy size={14} /></button>
                        <button type="button" className="btn btn-sm px-2" title="Delete this row" aria-label={`Delete row ${i + 1}`} onClick={() => deleteRow(i)}><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {sheetProblems.map((p) => <p key={p.message} role="alert" className="text-sm text-rose-700">{p.message}</p>)}
          <button type="button" className="btn btn-sm" onClick={addRow}><Plus size={14} aria-hidden /> Add row</button>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <h3 className="font-semibold text-slate-900">Print</h3>
            {!canPrint && <p className="text-sm text-slate-600">{!saved?.rows.length && !dirty ? "Add rows and save the sheet to print it." : "Save the sheet first, so the printout matches what you typed."}</p>}
            <ul className="grid gap-3 sm:grid-cols-3">
              {PRINTS.map((c) => {
                const Icon = c.icon;
                const body = (
                  <>
                    <Icon size={24} className="text-indigo-600" aria-hidden />
                    <span className="font-semibold text-slate-900">{c.title}</span>
                    <span className="text-sm text-slate-600">{c.hint}</span>
                  </>
                );
                return (
                  <li key={c.kind}>
                    {canPrint ? (
                      <a href={`/exams/${examId}/seating/print/manual/${draft.id}?kind=${c.kind}`} target="_blank" rel="noopener" className="flex h-full flex-col items-start gap-1 rounded-xl border-2 border-slate-200 bg-white p-4 transition hover:border-indigo-400">{body}</a>
                    ) : (
                      <span aria-disabled="true" className="flex h-full cursor-not-allowed flex-col items-start gap-1 rounded-xl border-2 border-slate-200 bg-white p-4 opacity-50">{body}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
