"use client";

import { ClipboardList, DoorOpen, FileText, Plus, Trash2, Users, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EmptyState, useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import { manualProblems } from "@/lib/seating/manual";
import type { ManualSheet } from "@/lib/seating/manualServer";
import type { SeatingView } from "@/lib/seating/server";
import { blankLine, blankRoom, flatten, lineCount, repeatedRooms, toRooms, type DraftLine, type DraftRoom } from "./manualDraft";

type Draft = { id: string; name: string; rooms: DraftRoom[] };
const toDraft = (s: ManualSheet): Draft => {
  const rooms = toRooms(s.rows);
  return { id: s.id, name: s.name, rooms: rooms.length ? rooms : [blankRoom()] };
};
/** Which input gets the cursor after a room or class line is added. */
type Focus = { room: number; line: number | null } | null;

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
  const [focus, setFocus] = useState<Focus>(null);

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
  // lines left completely empty are ignored, so a spare line never blocks saving
  const { rows, at } = useMemo(() => flatten(draft?.rooms ?? []), [draft]);
  const problems = useMemo(() => manualProblems(rows), [rows]);
  const repeated = useMemo(() => repeatedRooms(draft?.rooms ?? []), [draft]);
  const problemsOf = (room: number, line: number) => problems.filter((p) => p.row >= 0 && at[p.row]?.room === room && at[p.row]?.line === line);
  const sheetProblems = problems.filter((p) => p.row < 0);
  const blocked = problems.length > 0 || repeated.size > 0;
  const dirty = !!draft && !!saved && (draft.name.trim() !== saved.name || JSON.stringify(rows) !== JSON.stringify(saved.rows));

  const open = async (s: ManualSheet) => {
    if (dirty && !(await confirm({ title: "Leave without saving?", message: "Your changes to this sheet are not saved.", confirmLabel: "Leave", tone: "danger" }))) return;
    setFocus(null);
    setDraft(toDraft(s));
  };

  const create = async () => {
    if (dirty && !(await confirm({ title: "Leave without saving?", message: "Your changes to this sheet are not saved.", confirmLabel: "Leave", tone: "danger" }))) return;
    try {
      const s = await api<ManualSheet>(base, { method: "POST", json: { name: `Sheet ${(sheets?.length ?? 0) + 1}`, rows: [] } });
      setSheets((all) => [...(all ?? []), s]);
      setFocus({ room: 0, line: null });
      setDraft(toDraft(s));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add the sheet");
    }
  };

  const save = async () => {
    if (!draft || blocked || !draft.name.trim()) return;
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
    if (!draft || !(await confirm({ title: `Delete "${saved?.name ?? draft.name}"?`, message: "The sheet and all its rooms are deleted.", confirmLabel: "Delete", tone: "danger" }))) return;
    try {
      await api(`${base}/${draft.id}`, { method: "DELETE" });
      setSheets((all) => (all ?? []).filter((x) => x.id !== draft.id));
      setDraft(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete the sheet");
    }
  };

  const edit = (fn: (rooms: DraftRoom[]) => DraftRoom[]) => setDraft((d) => (d ? { ...d, rooms: fn(d.rooms) } : d));
  const setRoomName = (ri: number, name: string) => edit((rs) => rs.map((r, k) => (k === ri ? { ...r, name } : r)));
  const setLine = (ri: number, li: number, patch: Partial<DraftLine>) =>
    edit((rs) => rs.map((r, k) => (k === ri ? { ...r, lines: r.lines.map((l, j) => (j === li ? { ...l, ...patch } : l)) } : r)));
  const addLine = (ri: number, after?: number) => {
    const room = draft?.rooms[ri];
    if (!room) return;
    const at = after === undefined ? room.lines.length : after + 1;
    edit((rs) => rs.map((r, k) => (k === ri ? { ...r, lines: [...r.lines.slice(0, at), blankLine(), ...r.lines.slice(at)] } : r)));
    setFocus({ room: ri, line: at });
  };
  const deleteLine = (ri: number, li: number) =>
    edit((rs) => rs.map((r, k) => (k === ri ? { ...r, lines: r.lines.length > 1 ? r.lines.filter((_, j) => j !== li) : [blankLine()] } : r)));
  const addRoom = () => {
    edit((rs) => [...rs, blankRoom()]);
    setFocus({ room: draft?.rooms.length ?? 0, line: null });
  };
  const deleteRoom = async (ri: number) => {
    const room = draft?.rooms[ri];
    if (!room) return;
    const filled = room.lines.some((l) => l.className.trim() || l.from.trim() || l.to.trim());
    if (filled && !(await confirm({ title: `Remove ${room.name.trim() || "this room"}?`, message: "Its classes are removed from the sheet too.", confirmLabel: "Remove", tone: "danger" }))) return;
    edit((rs) => (rs.length > 1 ? rs.filter((_, k) => k !== ri) : [blankRoom()]));
  };
  // Enter on a class line starts the next class in the same room
  const onLineKey = (ri: number, li: number) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addLine(ri, li);
    }
  };

  if (!sheets) return <p className="text-sm text-slate-500">Loading…</p>;

  const canPrint = !!saved && saved.rows.length > 0 && !dirty;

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
          description={sheets.length ? "Pick a sheet above to change or print it." : "Add a sheet, type each room once, then the classes sitting in it."}
        />
      )}

      {draft && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Sheet name
              <input className="input h-9 w-64 text-sm" value={draft.name} maxLength={120} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </label>
            <button type="button" className="btn btn-sm btn-primary" disabled={saving || blocked || !draft.name.trim() || !dirty} onClick={() => void save()}>
              {saving ? "Saving…" : dirty ? "Save" : "Saved"}
            </button>
            <button type="button" className="btn btn-sm ml-auto text-rose-700" onClick={() => void remove()}>
              <Trash2 size={14} aria-hidden /> Delete sheet
            </button>
          </div>

          <datalist id="manual-rooms">{view.rooms.map((r) => <option key={r.id} value={r.name} />)}</datalist>
          <datalist id="manual-classes">{view.classes.map((c) => <option key={c.className} value={c.className} />)}</datalist>

          <div className="space-y-3">
            {draft.rooms.map((room, ri) => {
              const total = room.lines.reduce((n, l) => n + (lineCount(l) ?? 0), 0);
              return (
                <div key={ri} className="rounded-lg border border-slate-200 bg-slate-50/60">
                  <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-3 py-2">
                    <DoorOpen size={18} className="text-indigo-600" aria-hidden />
                    <input
                      className="input h-9 w-56 bg-white text-sm font-semibold"
                      aria-label={`Room ${ri + 1} name`}
                      placeholder="Room name, e.g. Room 5"
                      list="manual-rooms"
                      maxLength={80}
                      value={room.name}
                      autoFocus={focus?.room === ri && focus.line === null}
                      onChange={(e) => setRoomName(ri, e.target.value)}
                    />
                    <span className="text-sm text-slate-600">{total} {total === 1 ? "student" : "students"}</span>
                    <button type="button" className="btn btn-ghost btn-sm ml-auto text-slate-500 hover:text-rose-700" onClick={() => void deleteRoom(ri)}>
                      <Trash2 size={14} aria-hidden /> Remove room
                    </button>
                    {repeated.has(ri) && <p role="alert" className="w-full text-xs text-rose-700">This room is already on the sheet above. Add these classes to that room instead.</p>}
                  </div>

                  <div className="overflow-x-auto px-3 py-2">
                    <div className="grid min-w-[620px] grid-cols-[minmax(7rem,1fr)_7rem_7rem_minmax(8rem,1.4fr)_4.5rem_2.25rem] items-start gap-x-2 gap-y-1.5 text-sm">
                      <span className="text-xs font-medium text-slate-500">Class</span>
                      <span className="text-xs font-medium text-slate-500">Roll from</span>
                      <span className="text-xs font-medium text-slate-500">Roll to</span>
                      <span className="text-xs font-medium text-slate-500">Leave out <span className="font-normal text-slate-400">(optional)</span></span>
                      <span className="text-right text-xs font-medium text-slate-500">Students</span>
                      <span />
                      {room.lines.map((l, li) => {
                        const own = problemsOf(ri, li);
                        const n = lineCount(l);
                        const label = (what: string) => `${what}, ${room.name.trim() || `room ${ri + 1}`} line ${li + 1}`;
                        const box = "input h-9 w-full bg-white text-sm";
                        return (
                          <div key={li} className="contents">
                            <input className={box} aria-label={label("Class")} list="manual-classes" maxLength={80} value={l.className} autoFocus={focus?.room === ri && focus.line === li} onKeyDown={onLineKey(ri, li)} onChange={(e) => setLine(ri, li, { className: e.target.value })} />
                            <input className={`${box} font-mono`} aria-label={label("Roll from")} inputMode="numeric" maxLength={12} value={l.from} onKeyDown={onLineKey(ri, li)} onChange={(e) => setLine(ri, li, { from: e.target.value })} />
                            <input className={`${box} font-mono`} aria-label={label("Roll to")} inputMode="numeric" maxLength={12} value={l.to} onKeyDown={onLineKey(ri, li)} onChange={(e) => setLine(ri, li, { to: e.target.value })} />
                            <input className={`${box} font-mono`} aria-label={label("Leave out")} placeholder="e.g. 907, 912" value={l.leaveOut} onKeyDown={onLineKey(ri, li)} onChange={(e) => setLine(ri, li, { leaveOut: e.target.value })} />
                            <span className="self-center text-right tabular-nums text-slate-700">{n ?? "–"}</span>
                            <button type="button" className="btn btn-ghost btn-sm h-9 px-2 text-slate-400 hover:text-rose-700" title="Remove this class" aria-label={label("Remove")} onClick={() => deleteLine(ri, li)}><X size={15} /></button>
                            {own.length > 0 && (
                              <div className="col-span-6 -mt-0.5">
                                {own.map((p) => <p key={p.message} role="alert" className="text-xs text-rose-700">{p.message}</p>)}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm mt-1 text-indigo-700" onClick={() => addLine(ri)}>
                      <Plus size={14} aria-hidden /> Add a class to {room.name.trim() || "this room"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {sheetProblems.map((p) => <p key={p.message} role="alert" className="text-sm text-rose-700">{p.message}</p>)}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-sm" onClick={addRoom}><Plus size={14} aria-hidden /> Add room</button>
            <span className="text-xs text-slate-500">Tip: press Enter in a class line to start the next class in the same room.</span>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <h3 className="font-semibold text-slate-900">Print</h3>
            {!canPrint && <p className="text-sm text-slate-600">{!saved?.rows.length && !dirty ? "Add rooms and classes, then save the sheet to print it." : "Save the sheet first, so the printout matches what you typed."}</p>}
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
