"use client";

import { GripVertical, Minus, Plus, RotateCw, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import type { Room, RoomLayout, RowSpec, Table } from "@/lib/seating/types";
import { RoomCanvas } from "./RoomCanvas";
import {
  addFreeTable, addRow, addSmallTable, applyRows, changeTableCount, fillRows, isCustomLayout, MAX_SEATS, moveRow, patchTable, removeFreeTable, removeRow,
  removeRowTable, roomSeatCount, rotateTable, rowPosition, toggleBlocked,
} from "./roomEdit";

type Mode = "rows" | "free" | "seats";
type SaveState = "idle" | "saving" | "saved" | "error";
type Saved = Pick<Room, "boardSide" | "doorSide" | "layout">;

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "rows", label: "Rows", hint: "Build the room as rows of tables." },
  { id: "free", label: "Free placement", hint: "Drag tables anywhere. They snap to a 10 px grid." },
  { id: "seats", label: "Seats", hint: "Click a seat to block it or bring it back." },
];
const SIDES = ["top", "bottom", "left", "right"] as const;
const AUTOSAVE_MS = 600;

const numberInput = "input h-8 w-16 px-2 py-1 text-sm";

function TableControls({ seats, examSeats, onSeats, onExam, onDelete, onRotate, onClose }: {
  seats: number;
  examSeats: number;
  onSeats: (n: number) => void;
  onExam: (n: number) => void;
  onDelete: () => void;
  onRotate?: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="block">
        <span className="label !mb-1">Seats</span>
        <select className="input h-8 w-20 py-1" value={seats} onChange={(e) => onSeats(Number(e.target.value))}>
          {Array.from({ length: MAX_SEATS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="label !mb-1">Exam seats</span>
        <select className="input h-8 w-20 py-1" value={examSeats} onChange={(e) => onExam(Number(e.target.value))}>
          {Array.from({ length: seats + 1 }, (_, i) => i).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      {onRotate && (
        <button type="button" className="btn btn-sm" onClick={onRotate}><RotateCw size={14} /> Rotate</button>
      )}
      <button type="button" className="btn btn-sm btn-danger" onClick={onDelete}><Trash2 size={14} /> Delete table</button>
      {onClose && (
        <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={onClose}><X size={14} /></button>
      )}
    </div>
  );
}

/** Visual editor for one room: rows, free placement and seat blocking, autosaved (600 ms debounce). */
export function RoomEditor({ examId, room, onChange }: { examId: string; room: Room; onChange: (room: Room) => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [mode, setMode] = useState<Mode>(room.layout.mode);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [popover, setPopover] = useState<{ x: number; y: number } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [save, setSave] = useState<SaveState>("idle");
  const [fill, setFill] = useState({ rows: 4, tables: 3, seats: 3, exam: 3 });
  const [dragRow, setDragRow] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // latest room for async callbacks (confirm dialogs, debounced save)
  const roomRef = useRef(room);
  const toastRef = useRef(toast);
  useEffect(() => {
    roomRef.current = room;
    toastRef.current = toast;
  });
  const pending = useRef<Saved | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const roomId = room.id;

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const body = pending.current;
    if (!body) return;
    pending.current = null;
    chain.current = chain.current.then(async () => {
      try {
        await api(`/api/exams/${examId}/seating/rooms/${roomId}`, { method: "PATCH", json: body });
        if (!pending.current) setSave("saved");
      } catch (e) {
        // the room was deleted while an edit was pending: nothing left to save, nothing to report
        if ((e as { status?: number }).status === 404) return;
        setSave("error");
        toastRef.current.error(e instanceof Error ? e.message : "Could not save the room");
      }
    });
  }, [examId, roomId]);

  // leaving the room (or the tab) saves what is pending
  useEffect(() => flush, [flush]);

  const edit = (patch: Partial<Saved>) => {
    const next = { ...roomRef.current, ...patch };
    roomRef.current = next;
    onChange(next);
    pending.current = { boardSide: next.boardSide, doorSide: next.doorSide, layout: next.layout };
    setSave("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, AUTOSAVE_MS);
  };
  const editLayout = (patch: Partial<RoomLayout>) => edit({ layout: { ...roomRef.current.layout, ...patch } });
  const editTables = (tables: Table[]) => editLayout({ tables });

  const layout = room.layout;
  const seatCount = roomSeatCount(layout.tables);

  const changeMode = (m: Mode) => {
    setMode(m);
    setSelectedId(null);
    setPopover(null);
    setPlacing(false);
    if ((m === "rows" || m === "free") && roomRef.current.layout.mode !== m) editLayout({ mode: m });
  };

  /** Rows edits rebuild the layout; hand-moved tables would be lost, so ask first. */
  const editRows = async (rows: RowSpec[], opts: { replace?: boolean; keep?: boolean } = {}) => {
    const cur = roomRef.current.layout;
    const custom = isCustomLayout(cur);
    if (custom || (opts.replace && cur.tables.length > 0)) {
      const ok = await confirm({
        title: custom ? "Rebuild the rows?" : "Replace the current tables?",
        message: custom
          ? "Some tables were moved or changed in free placement. Rebuilding puts every table back into its row and drops those positions."
          : "The tables in this room are replaced by the new rows. Blocked seats are kept by position.",
        confirmLabel: "Rebuild",
        tone: "danger",
      });
      if (!ok) return;
    }
    const base = roomRef.current.layout;
    if (!opts.keep) {
      setSelectedId(null);
      setPopover(null);
    }
    edit({ layout: { ...base, mode: "rows", rows, tables: applyRows(rows, base.tables) } });
  };

  const selected = layout.tables.find((t) => t.id === selectedId) ?? null;
  const pos = selected && mode === "rows" ? rowPosition(layout, selected.id) : null;

  const setSeats = (t: Table, seats: number, examSeats: number) => {
    if (mode === "rows" && pos) {
      void editRows(patchTable(layout.rows, pos[0], pos[1], { seats, examSeats }), { keep: true });
    } else {
      const s = Math.min(MAX_SEATS, Math.max(1, seats));
      editTables(layout.tables.map((x) => (x.id === t.id ? { ...x, seats: s, examSeats: Math.min(examSeats, s), blocked: x.blocked.filter((b) => b < s) } : x)));
    }
  };
  const deleteTable = (t: Table) => {
    setSelectedId(null);
    setPopover(null);
    if (mode === "rows" && pos) void editRows(removeRowTable(layout.rows, pos[0], pos[1]));
    else editTables(removeFreeTable(layout.tables, t.id));
  };

  const onTableClick = (id: string, e: ReactPointerEvent) => {
    setSelectedId(id);
    if (mode === "rows") {
      const r = wrapRef.current?.getBoundingClientRect();
      if (r) setPopover({ x: Math.min(Math.max(8, e.clientX - r.left + 8), Math.max(8, r.width - 340)), y: Math.max(8, e.clientY - r.top + 8) });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5" role="tablist" aria-label="Editing mode">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              className={`rounded-md px-3 py-1 text-sm font-medium ${mode === m.id ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
              onClick={() => changeMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-sm text-slate-600">
          Board
          <select className="input h-8 w-24 py-1" value={room.boardSide} onChange={(e) => edit({ boardSide: e.target.value as Room["boardSide"] })}>
            {SIDES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-sm text-slate-600">
          Door
          <select className="input h-8 w-24 py-1" value={room.doorSide ?? ""} onChange={(e) => edit({ doorSide: e.target.value || null })}>
            <option value="">none</option>
            {SIDES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <span className="ml-auto text-sm font-medium text-slate-700" aria-live="polite">
          {seatCount} exam seats
          <span className={`ml-3 text-xs font-normal ${save === "error" ? "text-red-600" : "text-slate-500"}`}>
            {save === "saving" ? "Saving…" : save === "saved" ? "Saved" : save === "error" ? "Not saved" : ""}
          </span>
        </span>
      </div>
      <p className="text-xs text-slate-500">{MODES.find((m) => m.id === mode)?.hint}</p>

      {mode === "rows" && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void editRows(fillRows(fill.rows, fill.tables, fill.seats, fill.exam), { replace: true });
            }}
          >
            {([["rows", "Rows"], ["tables", "Tables per row"], ["seats", "Seats per table"], ["exam", "Exam seats"]] as const).map(([k, label]) => (
              <label key={k} className="block">
                <span className="label !mb-1">{label}</span>
                <input
                  type="number"
                  className={numberInput}
                  min={k === "rows" || k === "tables" || k === "seats" ? 1 : 0}
                  max={k === "rows" ? 40 : k === "tables" ? 30 : MAX_SEATS}
                  value={fill[k]}
                  onChange={(e) => setFill({ ...fill, [k]: Number(e.target.value) })}
                />
              </label>
            ))}
            <button type="submit" className="btn btn-primary btn-sm">Fill room</button>
            <button type="button" className="btn btn-sm" onClick={() => void editRows(addSmallTable(layout.rows))}><Plus size={14} /> Small table</button>
            <button type="button" className="btn btn-sm" onClick={() => void editRows(addRow(layout.rows))}><Plus size={14} /> Row</button>
          </form>
          {layout.rows.length > 0 && (
            <ol className="space-y-1.5" aria-label="Rows, front of the room first">
              {layout.rows.map((r, ri) => (
                <li
                  key={ri}
                  draggable
                  onDragStart={() => setDragRow(ri)}
                  onDragEnd={() => setDragRow(null)}
                  onDragOver={(e) => dragRow !== null && e.preventDefault()}
                  onDrop={() => {
                    if (dragRow !== null) void editRows(moveRow(layout.rows, dragRow, ri));
                    setDragRow(null);
                  }}
                  className={`flex items-center gap-2 rounded-lg border bg-slate-50 px-2 py-1.5 ${dragRow === ri ? "border-indigo-400" : "border-slate-200"}`}
                >
                  <button
                    type="button"
                    className="cursor-grab text-slate-400 hover:text-slate-700"
                    aria-label={`Move row ${ri + 1} (drag, or use the up and down arrow keys)`}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                        e.preventDefault();
                        void editRows(moveRow(layout.rows, ri, ri + (e.key === "ArrowUp" ? -1 : 1)));
                      }
                    }}
                  >
                    <GripVertical size={16} />
                  </button>
                  <span className="w-12 text-xs font-medium text-slate-600">Row {ri + 1}</span>
                  <div className="flex flex-1 flex-wrap gap-1">
                    {r.tables.map((t, ti) => (
                      <span key={ti} className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs text-slate-700" title="Seats / exam seats">
                        {t.seats}{(t.examSeats ?? t.seats) !== t.seats ? `/${t.examSeats}` : ""}
                      </span>
                    ))}
                    {!r.tables.length && <span className="text-xs text-slate-400">No tables</span>}
                  </div>
                  <button type="button" className="btn btn-sm btn-icon" aria-label={`Fewer tables in row ${ri + 1}`} disabled={!r.tables.length} onClick={() => void editRows(changeTableCount(layout.rows, ri, -1))}><Minus size={14} /></button>
                  <span className="w-5 text-center text-sm tabular-nums">{r.tables.length}</span>
                  <button type="button" className="btn btn-sm btn-icon" aria-label={`More tables in row ${ri + 1}`} onClick={() => void editRows(changeTableCount(layout.rows, ri, 1))}><Plus size={14} /></button>
                  <button type="button" className="btn btn-sm btn-ghost btn-icon text-slate-400 hover:text-red-600" aria-label={`Delete row ${ri + 1}`} onClick={() => void editRows(removeRow(layout.rows, ri))}><Trash2 size={14} /></button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {mode === "free" && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-end gap-3">
            <button
              type="button"
              className={`btn btn-sm ${placing ? "btn-primary" : ""}`}
              aria-pressed={placing}
              onClick={() => setPlacing((p) => !p)}
            >
              <Plus size={14} /> {placing ? "Click the floor to place" : "Add table"}
            </button>
            {selected ? (
              <TableControls
                seats={selected.seats}
                examSeats={selected.examSeats}
                onSeats={(n) => setSeats(selected, n, selected.examSeats)}
                onExam={(n) => setSeats(selected, selected.seats, n)}
                onRotate={() => editTables(rotateTable(layout.tables, selected.id))}
                onDelete={() => deleteTable(selected)}
              />
            ) : (
              <span className="text-xs text-slate-500">Select a table to rotate it or change its seats.</span>
            )}
          </div>
        </div>
      )}

      <div ref={wrapRef} className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {layout.tables.length === 0 && mode !== "free" && (
          <p className="absolute inset-x-0 top-4 z-10 text-center text-sm text-slate-500">
            {mode === "rows" ? "Fill the room above to add rows of tables." : "No tables yet. Add some in Rows or Free placement."}
          </p>
        )}
        <RoomCanvas
          tables={layout.tables}
          boardSide={room.boardSide}
          doorSide={room.doorSide}
          mode={mode}
          selectedId={selectedId}
          onChange={mode === "free" ? editTables : undefined}
          onTableClick={mode === "rows" || mode === "free" ? onTableClick : undefined}
          onSeatPointer={mode === "seats" ? (ref) => editTables(toggleBlocked(layout.tables, ref)) : undefined}
          onCanvasPoint={
            mode === "free"
              ? (pt) => {
                  if (placing) {
                    const tables = addFreeTable(layout.tables, pt);
                    editTables(tables);
                    setSelectedId(tables[tables.length - 1].id);
                    setPlacing(false);
                  } else setSelectedId(null);
                }
              : undefined
          }
        />
        {mode === "rows" && selected && popover && pos && (
          <div className="absolute z-20 w-80 max-w-[calc(100%-16px)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg" style={{ left: popover.x, top: popover.y }}>
            <TableControls
              seats={selected.seats}
              examSeats={selected.examSeats}
              onSeats={(n) => setSeats(selected, n, selected.examSeats)}
              onExam={(n) => setSeats(selected, selected.seats, n)}
              onDelete={() => deleteTable(selected)}
              onClose={() => { setPopover(null); setSelectedId(null); }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
