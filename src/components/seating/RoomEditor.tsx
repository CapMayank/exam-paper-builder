"use client";

import { Copy, LayoutGrid, Minus, Plus, RotateCw, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui";
import { api } from "@/lib/client";
import type { Room, RoomLayout, Table } from "@/lib/seating/types";
import { RoomCanvas } from "./RoomCanvas";
import {
  addFrontTable, addRowOfTables, duplicateTable, GRID, MAX_SEATS, removeFreeTable, roomSeatCount, rotateTable, setTableSeats, tidyUp, toggleBlocked,
} from "./roomEdit";

type SaveState = "idle" | "saving" | "saved" | "error";
type Saved = Pick<Room, "boardSide" | "doorSide" | "layout">;

const SIDES = ["top", "bottom", "left", "right"] as const;
const AUTOSAVE_MS = 600;

const clampInt = (v: string, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(v)) || lo));

const numberInput = "input h-8 w-16 px-2 py-1 text-sm";

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-slate-700">{label}</span>
      <span className="inline-flex items-center gap-1">
        <button type="button" className="btn btn-sm btn-icon" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={14} /></button>
        <span className="w-6 text-center text-sm font-medium tabular-nums">{value}</span>
        <button type="button" className="btn btn-sm btn-icon" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={14} /></button>
      </span>
    </div>
  );
}

/** One canvas for a room: drag tables anywhere, add rows or a front table, click a table for its controls. Autosaved (600 ms debounce). */
export function RoomEditor({ examId, room, allSeats, enrolled, onChange }: {
  examId: string;
  room: Room;
  /** Exam seats in all rooms, for the summary line. */
  allSeats: number;
  /** Students enrolled; 0 when not entered yet. */
  enrolled: number;
  onChange: (room: Room) => void;
}) {
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [fill, setFill] = useState({ tables: "3", seats: "3" });
  const [front, setFront] = useState<1 | 2>(2);
  const wrapRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // latest room for async callbacks (debounced save)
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
  // always saved as explicit tables ("free"); the old rows are kept untouched and ignored
  const editTables = (tables: Table[]) => edit({ layout: { ...roomRef.current.layout, mode: "free", tables } });

  const layout: RoomLayout = room.layout;
  const seatCount = roomSeatCount(layout.tables);
  const selected = layout.tables.find((t) => t.id === selectedId) ?? null;

  // keep the popover just under the selected table, also while it is dragged
  useLayoutEffect(() => {
    const pop = popRef.current;
    const wrap = wrapRef.current;
    if (!pop || !wrap || !selectedId) return;
    const el = wrap.querySelector(`[data-table="${selectedId}"]`);
    if (!el) return;
    const w = wrap.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.left - w.left + r.width / 2 - pop.offsetWidth / 2), Math.max(8, w.width - pop.offsetWidth - 8));
    const below = r.bottom - w.top + 8;
    const top = below + pop.offsetHeight > w.height ? Math.max(8, r.top - w.top - pop.offsetHeight - 8) : below;
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  });

  const add = (tables: Table[]) => {
    editTables(tables);
    setSelectedId(null);
  };
  const closePopover = () => {
    const id = selectedId;
    setSelectedId(null);
    if (id) requestAnimationFrame(() => wrapRef.current?.querySelector<SVGGElement>(`[data-table="${id}"]`)?.focus());
  };
  const deleteTable = (t: Table) => {
    setSelectedId(null);
    editTables(removeFreeTable(layout.tables, t.id));
  };
  const duplicate = (t: Table) => {
    const tables = duplicateTable(layout.tables, t.id);
    editTables(tables);
    setSelectedId(tables[tables.length - 1].id);
  };

  const gap = allSeats - enrolled;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm" role="status" aria-live="polite">
        <span><strong className="tabular-nums">{seatCount}</strong> exam seats in this room</span>
        <span className="text-slate-300" aria-hidden>·</span>
        <span className="text-slate-600">
          all rooms: <strong className="tabular-nums">{allSeats}</strong> seats{enrolled > 0 && <> for <strong className="tabular-nums">{enrolled}</strong> students</>}
          {enrolled > 0 && (gap < 0 ? <span className="ml-2 font-semibold text-red-700">{-gap} short</span> : <span className="ml-2 font-semibold text-emerald-700">enough room</span>)}
        </span>
        <span className={`ml-auto text-xs ${save === "error" ? "text-red-600" : "text-slate-500"}`}>
          {save === "saving" ? "Saving…" : save === "saved" ? "Saved" : save === "error" ? "Not saved" : ""}
        </span>
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const n = clampInt(fill.tables, 1, 8);
            const k = clampInt(fill.seats, 1, MAX_SEATS);
            setFill({ tables: String(n), seats: String(k) });
            add(addRowOfTables(layout.tables, n, k));
          }}
        >
          <label className="block">
            <span className="label !mb-1">Tables in the row</span>
            <input type="number" className={numberInput} min={1} max={8} value={fill.tables} onChange={(e) => setFill({ ...fill, tables: e.target.value })} onBlur={() => setFill((f) => ({ ...f, tables: String(clampInt(f.tables, 1, 8)) }))} />
          </label>
          <label className="block">
            <span className="label !mb-1">Seats per table</span>
            <input type="number" className={numberInput} min={1} max={MAX_SEATS} value={fill.seats} onChange={(e) => setFill({ ...fill, seats: e.target.value })} onBlur={() => setFill((f) => ({ ...f, seats: String(clampInt(f.seats, 1, MAX_SEATS)) }))} />
          </label>
          <button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Add a row of tables</button>
          <span className="inline-flex items-center gap-1.5">
            <button type="button" className="btn btn-sm" onClick={() => add(addFrontTable(layout.tables, front))}><Plus size={14} /> Add a small table at the front</button>
            <select className="input h-8 w-24 py-1" aria-label="Seats at the small table" value={front} onChange={(e) => setFront(Number(e.target.value) === 1 ? 1 : 2)}>
              <option value={1}>1 seat</option>
              <option value={2}>2 seats</option>
            </select>
          </span>
          <button type="button" className="btn btn-sm" disabled={!layout.tables.length} onClick={() => editTables(tidyUp(layout.tables))} title="Line the tables up in neat rows">
            <LayoutGrid size={14} /> Tidy up
          </button>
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
        </form>
        <p className="text-xs text-slate-500">Drag a table to move it. Click a table to change its seats, then click a seat to block it or bring it back.</p>
      </div>

      <div ref={wrapRef} onKeyDown={(e) => { if (e.key === "Escape" && selected) { e.stopPropagation(); closePopover(); } }} className="relative min-h-[22rem] rounded-xl border border-slate-200 bg-slate-50">
        {layout.tables.length === 0 && (
          <p className="absolute inset-x-0 top-4 z-10 text-center text-sm text-slate-500">No tables yet. Add a row of tables above to start.</p>
        )}
        <RoomCanvas
          onTableKey={(id, key) => {
            const t = layout.tables.find((x) => x.id === id);
            if (!t) return;
            if (key === "select") setSelectedId(id);
            else if (key === "delete") deleteTable(t);
            else {
              const dx = key === "left" ? -GRID : key === "right" ? GRID : 0;
              const dy = key === "up" ? -GRID : key === "down" ? GRID : 0;
              editTables(layout.tables.map((x) => (x.id === id ? { ...x, x: Math.max(0, x.x + dx), y: Math.max(0, x.y + dy) } : x)));
            }
          }}
          tables={layout.tables}
          boardSide={room.boardSide}
          doorSide={room.doorSide}
          mode="free"
          selectedId={selectedId}
          onChange={editTables}
          onTableClick={(id) => setSelectedId(id)}
          onSeatPointer={(ref) => editTables(toggleBlocked(layout.tables, ref))}
          onCanvasPoint={() => setSelectedId(null)}
        />
        {selected && (
          <div ref={popRef} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); closePopover(); } }} className="absolute z-20 w-72 max-w-[calc(100%-16px)] space-y-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg" role="dialog" aria-label="Table">
            <div className="flex items-start justify-between gap-2">
              <Stepper label="Seats" value={selected.seats} min={1} max={MAX_SEATS} onChange={(n) => editTables(setTableSeats(layout.tables, selected.id, n, Math.min(selected.examSeats, n)))} />
              <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={closePopover}><X size={14} /></button>
            </div>
            <Stepper label="Students per table" value={selected.examSeats} min={0} max={selected.seats} onChange={(n) => editTables(setTableSeats(layout.tables, selected.id, selected.seats, n))} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-sm" onClick={() => editTables(rotateTable(layout.tables, selected.id))}><RotateCw size={14} /> Rotate</button>
              <button type="button" className="btn btn-sm" onClick={() => duplicate(selected)}><Copy size={14} /> Duplicate</button>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteTable(selected)}><Trash2 size={14} /> Delete</button>
            </div>
            <p className="text-xs text-slate-500">Click a seat to block it. Click again to bring it back.</p>
          </div>
        )}
      </div>
    </div>
  );
}
