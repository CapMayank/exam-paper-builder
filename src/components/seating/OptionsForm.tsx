"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { ClassPlacement, Corner, GenOptions, KeepApart, Room, RollOrder, RoomRule, Walk } from "@/lib/seating/types";
import { dealQueues, manualQueues, moveToLane, resizeQueues, shift } from "./arrangements";

const WALKS: { id: Walk; label: string }[] = [
  { id: "row", label: "Row-wise" },
  { id: "rowSnake", label: "Row snake" },
  { id: "col", label: "Column-wise" },
  { id: "colSnake", label: "Column snake" },
  { id: "table", label: "Table by table" },
];
const MODES: { id: ClassPlacement["mode"]; label: string }[] = [
  { id: "inOrder", label: "Fill rooms in order" },
  { id: "spread", label: "Spread evenly across all rooms" },
  { id: "onlyRooms", label: "Only these rooms" },
];
const CORNERS: { id: Corner; label: string; pos: string }[] = [
  { id: "frontLeft", label: "Front left", pos: "left-0 top-0" },
  { id: "frontRight", label: "Front right", pos: "right-0 top-0" },
  { id: "backLeft", label: "Back left", pos: "bottom-0 left-0" },
  { id: "backRight", label: "Back right", pos: "bottom-0 right-0" },
];
const NO_RULE: RoomRule = { allowedClasses: null, maxSeats: null, skip: false };
const sel = "input h-9 px-2 py-1 text-sm";

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <legend className="px-1 text-sm font-semibold text-slate-800">{title}</legend>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      {children}
    </fieldset>
  );
}

/** Walk select, corner picker (four buttons on a room thumbnail) and the up/down toggle. */
function RollOrderFields({ value, onChange, label }: { value: RollOrder; onChange: (v: RollOrder) => void; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <select className={sel} aria-label={`${label}: walk`} value={value.walk} onChange={(e) => onChange({ ...value, walk: e.target.value as Walk })}>
        {WALKS.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
      </select>
      <div role="group" aria-label={`${label}: start corner`} className="relative h-14 w-24 rounded border-2 border-slate-300 bg-slate-50">
        <span className="absolute inset-x-0 -top-px mx-auto h-1 w-10 bg-slate-600" aria-hidden title="Board" />
        {CORNERS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-label={c.label}
            aria-pressed={value.corner === c.id}
            title={c.label}
            className={`absolute ${c.pos} m-0.5 h-5 w-5 rounded border ${value.corner === c.id ? "border-indigo-700 bg-indigo-600" : "border-slate-300 bg-white hover:border-slate-500"}`}
            onClick={() => onChange({ ...value, corner: c.id })}
          />
        ))}
      </div>
      <div className="segmented" role="group" aria-label={`${label}: roll direction`}>
        <button type="button" aria-pressed={!value.descending} onClick={() => onChange({ ...value, descending: false })}><ArrowUp size={14} /> Ascending</button>
        <button type="button" aria-pressed={value.descending} onClick={() => onChange({ ...value, descending: true })}><ArrowDown size={14} /> Descending</button>
      </div>
    </div>
  );
}

export function OptionsForm({ options, onChange, classes, rooms, pinCount, keepApart, onKeepApart, onClearPins, busy }: {
  options: GenOptions;
  onChange: (o: GenOptions) => void;
  classes: string[];
  /** The arrangement's rooms. */
  rooms: Room[];
  pinCount: number;
  keepApart: KeepApart[];
  onKeepApart: (k: KeepApart[]) => void;
  onClearPins: () => void;
  busy?: boolean;
}) {
  const [ka, setKa] = useState<[string, string]>(["", ""]);
  const set = (p: Partial<GenOptions>) => onChange({ ...options, ...p });
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.name ?? id;
  const rule = (id: string) => options.roomRules[id] ?? NO_RULE;
  const setRule = (id: string, p: Partial<RoomRule>) => set({ roomRules: { ...options.roomRules, [id]: { ...rule(id), ...p } } });
  const setPlacement = (c: string, p: Partial<ClassPlacement>) =>
    set({ placement: { ...options.placement, [c]: { ...(options.placement[c] ?? { mode: "inOrder", roomIds: [] }), ...p } } });
  const queues = options.pairing === "auto" ? null : manualQueues(options.pairing, options.lanes);
  const unlisted = queues ? classes.filter((c) => !queues.some((q) => q.includes(c))) : [];
  const setLanes = (n: 2 | 3 | 4) => set({ lanes: n, pairing: queues ? resizeQueues(queues, n) : "auto" });

  const addKeepApart = () => {
    const [a, b] = [ka[0].trim(), ka[1].trim()];
    if (!/^\d{1,12}$/.test(a) || !/^\d{1,12}$/.test(b) || a === b) return;
    onKeepApart([...keepApart, [a, b]]);
    setKa(["", ""]);
  };

  return (
    <div className="space-y-4" aria-busy={busy}>
      <Group title="Where classes go">
        <div className="space-y-2">
          {classes.map((c) => {
            const p = options.placement[c] ?? { mode: "inOrder" as const, roomIds: [] };
            return (
              <div key={c} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="w-24 shrink-0 font-medium text-slate-700">Class {c}</span>
                <select className={sel} aria-label={`Class ${c}: where it sits`} value={p.mode} onChange={(e) => setPlacement(c, { mode: e.target.value as ClassPlacement["mode"] })}>
                  {MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
                {p.mode === "onlyRooms" &&
                  rooms.map((r) => (
                    <label key={r.id} className="inline-flex items-center gap-1 text-xs text-slate-600">
                      <input type="checkbox" checked={p.roomIds.includes(r.id)} onChange={(e) => setPlacement(c, { roomIds: e.target.checked ? [...p.roomIds, r.id] : p.roomIds.filter((x) => x !== r.id) })} />
                      {r.name}
                    </label>
                  ))}
              </div>
            );
          })}
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-medium text-slate-600">Rooms, in fill order</p>
          {options.roomOrder.map((id, i) => {
            const r = rule(id);
            return (
              <div key={id} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="flex gap-0.5">
                  <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move ${roomName(id)} earlier`} disabled={i === 0} onClick={() => set({ roomOrder: shift(options.roomOrder, i, -1) })}><ArrowUp size={14} /></button>
                  <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move ${roomName(id)} later`} disabled={i === options.roomOrder.length - 1} onClick={() => set({ roomOrder: shift(options.roomOrder, i, 1) })}><ArrowDown size={14} /></button>
                </span>
                <span className="w-28 shrink-0 font-medium text-slate-700">{roomName(id)}</span>
                <label className="inline-flex items-center gap-1 text-xs text-slate-600">
                  <input type="checkbox" checked={r.skip} onChange={(e) => setRule(id, { skip: e.target.checked })} /> Skip this revision
                </label>
                <label className="inline-flex items-center gap-1 text-xs text-slate-600">
                  Max seats
                  <input
                    className="input h-8 w-20 px-2 py-1 text-sm tabular-nums"
                    type="number"
                    min={0}
                    aria-label={`${roomName(id)}: max seats used`}
                    placeholder="all"
                    value={r.maxSeats ?? ""}
                    onChange={(e) => setRule(id, { maxSeats: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value))) })}
                  />
                </label>
                <span className="inline-flex flex-wrap items-center gap-1 text-xs text-slate-600">
                  Allowed:
                  {classes.map((c) => (
                    <label key={c} className="inline-flex items-center gap-1">
                      <input
                        type="checkbox"
                        aria-label={`${roomName(id)}: allow class ${c}`}
                        checked={r.allowedClasses === null || r.allowedClasses.includes(c)}
                        onChange={(e) => {
                          const cur = r.allowedClasses ?? classes;
                          const next = e.target.checked ? [...new Set([...cur, c])] : cur.filter((x) => x !== c);
                          setRule(id, { allowedClasses: next.length === classes.length ? null : next });
                        }}
                      />
                      {c}
                    </label>
                  ))}
                </span>
              </div>
            );
          })}
        </div>
      </Group>

      <Group title="How tables are used" hint="How each class's rolls run through a room. Start corner is seen from the board.">
        <RollOrderFields label="Roll order" value={options.order} onChange={(order) => set({ order })} />
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-medium text-slate-600">Override for a class</p>
          {classes.map((c) => {
            const own = options.classOrder[c];
            const eff: RollOrder = { ...options.order, ...own };
            return (
              <div key={c} className="flex flex-wrap items-center gap-3 text-sm">
                <label className="inline-flex w-36 shrink-0 items-center gap-1.5 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={!!own}
                    onChange={(e) => {
                      const rest = { ...options.classOrder };
                      if (e.target.checked) rest[c] = { ...eff };
                      else delete rest[c];
                      set({ classOrder: rest });
                    }}
                  />
                  Class {c} own order
                </label>
                {own && <RollOrderFields label={`Class ${c}`} value={eff} onChange={(v) => set({ classOrder: { ...options.classOrder, [c]: v } })} />}
              </div>
            );
          })}
        </div>
      </Group>

      <Group title="Mixing">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="inline-flex items-center gap-2">
            Lanes
            <select className={sel} value={options.lanes} onChange={(e) => setLanes(Number(e.target.value) as 2 | 3 | 4)}>
              {[2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="inline-flex items-center gap-2">
            Pairing
            <select className={sel} value={queues ? "manual" : "auto"} onChange={(e) => set({ pairing: e.target.value === "auto" ? "auto" : dealQueues(classes, options.lanes) })}>
              <option value="auto">Automatic</option>
              <option value="manual">Manual</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2">
            When a class runs out
            <select className={sel} value={options.leftover} onChange={(e) => set({ leftover: e.target.value as GenOptions["leftover"] })}>
              <option value="onePerTable">One per table</option>
              <option value="gapSeat">Leave a gap seat</option>
              <option value="allowSame">Allow same-class neighbours</option>
            </select>
          </label>
        </div>
        {queues && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {queues.map((q, lane) => (
              <div key={lane} className="rounded-lg border border-slate-200 bg-slate-50 p-2" role="group" aria-label={`Lane ${lane + 1}`}>
                <p className="mb-1 text-xs font-semibold text-slate-600">Lane {lane + 1}</p>
                {q.length === 0 && <p className="text-xs text-slate-400">No classes</p>}
                {q.map((c, i) => (
                  <div key={c} className="flex items-center gap-1 py-0.5 text-sm">
                    <span className="flex-1">Class {c}</span>
                    <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Class ${c} earlier in lane ${lane + 1}`} disabled={i === 0} onClick={() => set({ pairing: queues.map((x, j) => (j === lane ? shift(x, i, -1) : x)) })}><ArrowUp size={12} /></button>
                    <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Class ${c} later in lane ${lane + 1}`} disabled={i === q.length - 1} onClick={() => set({ pairing: queues.map((x, j) => (j === lane ? shift(x, i, 1) : x)) })}><ArrowDown size={12} /></button>
                    <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move class ${c} to the previous lane`} disabled={lane === 0} onClick={() => set({ pairing: moveToLane(queues, c, lane - 1) })}><ChevronLeft size={12} /></button>
                    <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move class ${c} to the next lane`} disabled={lane === queues.length - 1} onClick={() => set({ pairing: moveToLane(queues, c, lane + 1) })}><ChevronRight size={12} /></button>
                  </div>
                ))}
              </div>
            ))}
            {unlisted.length > 0 && <p className="text-xs text-slate-500">Not listed (joins the lightest lane): {unlisted.join(", ")}</p>}
          </div>
        )}
      </Group>

      <Group title="Students" hint="Pins and keep-apart pairs are kept across revisions. Pin a seat from the seat editor.">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
          <span>{pinCount} pinned {pinCount === 1 ? "seat" : "seats"}</span>
          {pinCount > 0 && <button type="button" className="btn btn-sm" onClick={onClearPins}>Clear pins</button>}
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-600">Keep apart (roll numbers)</p>
          {keepApart.map(([a, b], i) => (
            <div key={`${a}-${b}-${i}`} className="flex items-center gap-2 text-sm tabular-nums">
              {a} and {b}
              <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Remove keep-apart ${a} and ${b}`} onClick={() => onKeepApart(keepApart.filter((_, j) => j !== i))}><X size={12} /></button>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <input className="input h-8 w-32 px-2 py-1 text-sm tabular-nums" inputMode="numeric" aria-label="First roll" placeholder="Roll" value={ka[0]} onChange={(e) => setKa([e.target.value, ka[1]])} />
            <input className="input h-8 w-32 px-2 py-1 text-sm tabular-nums" inputMode="numeric" aria-label="Second roll" placeholder="Roll" value={ka[1]} onChange={(e) => setKa([ka[0], e.target.value])} />
            <button type="button" className="btn btn-sm" onClick={addKeepApart}><Plus size={14} /> Add</button>
          </div>
        </div>
      </Group>

      <Group title="Revision" hint="Change these to get a different shuffle of the same students. Room order is above; reverse the roll order in the roll order block.">
        <label className="inline-flex items-center gap-2 text-sm">
          Start with class
          <select className={sel} value={options.startClass ?? ""} onChange={(e) => set({ startClass: e.target.value || null })}>
            <option value="">Automatic</option>
            {classes.map((c) => <option key={c} value={c}>Class {c}</option>)}
          </select>
        </label>
      </Group>
    </div>
  );
}
