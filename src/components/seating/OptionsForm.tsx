"use client";

import { ArrowDown, ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { ClassPlacement, Corner, GenOptions, KeepApart, Room, RollOrder, RoomRule, Walk } from "@/lib/seating/types";
import { dealQueues, manualQueues, moveToLane, shift } from "./arrangements";
import { cornerText, isDefaultOrder, LEFTOVERS, orderText, WALK_TEXT } from "./wizard";

const WALKS: Walk[] = ["col", "colSnake", "row", "rowSnake", "table"];
const CORNERS: { id: Corner; label: string; pos: string }[] = [
  { id: "frontLeft", label: "Front left", pos: "left-0 top-0" },
  { id: "frontRight", label: "Front right", pos: "right-0 top-0" },
  { id: "backLeft", label: "Back left", pos: "bottom-0 left-0" },
  { id: "backRight", label: "Back right", pos: "bottom-0 right-0" },
];
const NO_RULE: RoomRule = { allowedClasses: null, maxSeats: null, skip: false };
const sel = "input h-9 px-2 py-1 text-sm";

/** A closed card: the question, the current setting in plain words, and "Changed" when it is not the default. */
function Section({ title, summary, changed, children }: { title: string; summary: string; changed: boolean; children: ReactNode }) {
  return (
    <details className="group rounded-xl border border-slate-200 bg-white open:border-indigo-200 open:shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-slate-900">{title}</span>
          <span className="block truncate text-sm text-slate-500">{summary}</span>
        </span>
        {changed && <span className="badge badge-indigo">Changed</span>}
        <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-4 border-t border-slate-100 px-4 py-4">{children}</div>
    </details>
  );
}

/** Toggle chips, e.g. rooms or classes. */
function Chips({ items, on, onToggle, label }: { items: { id: string; name: string }[]; on: (id: string) => boolean; onToggle: (id: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {items.map((x) => (
        <button
          key={x.id}
          type="button"
          aria-pressed={on(x.id)}
          onClick={() => onToggle(x.id)}
          className={`rounded-full border px-3 py-1 text-sm ${on(x.id) ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"}`}
        >
          {x.name}
        </button>
      ))}
    </div>
  );
}

/** "Add …" picker: a select whose first option is the prompt. */
function AddPicker({ prompt, items, onPick }: { prompt: string; items: { id: string; name: string }[]; onPick: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <label className="inline-flex items-center gap-2 text-sm text-indigo-700">
      <Plus size={16} aria-hidden />
      <select className={`${sel} w-auto`} value="" aria-label={prompt} onChange={(e) => e.target.value && onPick(e.target.value)}>
        <option value="">{prompt}</option>
        {items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </label>
  );
}

/** A tiny room picture with the path a walk takes. */
function WalkPicture({ walk }: { walk: Walk }) {
  const d: Record<Walk, string> = {
    row: "M6 8 H38 M6 18 H38 M6 28 H38",
    rowSnake: "M6 8 H38 V18 H6 V28 H38",
    col: "M8 6 V30 M22 6 V30 M36 6 V30",
    colSnake: "M8 6 V30 H22 V6 H36 V30",
    table: "M6 8 H14 M18 8 H26 M30 8 H38 M6 22 H14 M18 22 H26 M30 22 H38",
  };
  return (
    <svg viewBox="0 0 44 36" className="h-9 w-11" aria-hidden>
      <rect x="1" y="1" width="42" height="34" rx="3" fill="#f8fafc" stroke="#cbd5e1" />
      <path d={d[walk]} fill="none" stroke="#4f46e5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Walk pictures, start corner (seen from the board) and lowest/highest first. */
function RollOrderFields({ value, onChange, label }: { value: RollOrder; onChange: (v: RollOrder) => void; label: string }) {
  return (
    <div className="space-y-3">
      <div role="group" aria-label={`${label}: how the rolls run`} className="flex flex-wrap gap-2">
        {WALKS.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={value.walk === w}
            onClick={() => onChange({ ...value, walk: w })}
            className={`flex w-28 flex-col items-center gap-1 rounded-lg border-2 p-2 text-xs ${value.walk === w ? "border-indigo-600 bg-indigo-50 text-indigo-900" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
          >
            <WalkPicture walk={w} />
            {WALK_TEXT[w]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-6 text-sm text-slate-700">
        <div className="flex items-center gap-2">
          <span>Start at</span>
          <div role="group" aria-label={`${label}: start corner`} className="relative h-12 w-20 rounded border-2 border-slate-300 bg-slate-50">
            <span className="absolute inset-x-0 -top-px mx-auto h-1 w-10 bg-slate-600" aria-hidden title="Board" />
            {CORNERS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={c.label}
                aria-pressed={value.corner === c.id}
                title={c.label}
                className={`absolute ${c.pos} m-0.5 h-4 w-4 rounded border ${value.corner === c.id ? "border-indigo-700 bg-indigo-600" : "border-slate-300 bg-white hover:border-slate-500"}`}
                onClick={() => onChange({ ...value, corner: c.id })}
              />
            ))}
          </div>
          <span className="text-slate-500">{cornerText(value.corner)}</span>
        </div>
        <div className="segmented" role="group" aria-label={`${label}: roll direction`}>
          <button type="button" aria-pressed={!value.descending} onClick={() => onChange({ ...value, descending: false })}><ArrowUp size={14} /> Lowest roll first</button>
          <button type="button" aria-pressed={value.descending} onClick={() => onChange({ ...value, descending: true })}><ArrowDown size={14} /> Highest first</button>
        </div>
      </div>
    </div>
  );
}

const RemoveButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={label} title="Remove" onClick={onClick}><X size={14} /></button>
);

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
  // rooms picked with "Choose a room…" that have no limit yet: shown so a limit can be set
  const [openRooms, setOpenRooms] = useState<string[]>([]);
  const set = (p: Partial<GenOptions>) => onChange({ ...options, ...p });
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.name ?? id;
  const roomItems = options.roomOrder.map((id) => ({ id, name: roomName(id) }));
  const classItems = classes.map((c) => ({ id: c, name: c }));

  // 1. classes kept to certain rooms
  const pl = (c: string): ClassPlacement => options.placement[c] ?? { mode: "inOrder", roomIds: [] };
  const restricted = classes.filter((c) => pl(c).mode === "onlyRooms");
  const usualMode: ClassPlacement["mode"] = classes.some((c) => pl(c).mode === "spread") ? "spread" : "inOrder";
  const setPlacement = (c: string, p: ClassPlacement) => set({ placement: { ...options.placement, [c]: p } });

  // 2. room limits
  const rule = (id: string) => options.roomRules[id] ?? NO_RULE;
  const hasRule = (id: string) => { const r = rule(id); return r.skip || r.maxSeats != null || r.allowedClasses != null; };
  const limited = options.roomOrder.filter((id) => hasRule(id) || openRooms.includes(id));
  const setRule = (id: string, p: Partial<RoomRule>) => set({ roomRules: { ...options.roomRules, [id]: { ...rule(id), ...p } } });
  const dropRule = (id: string) => {
    setOpenRooms((o) => o.filter((x) => x !== id));
    const rest = { ...options.roomRules };
    delete rest[id];
    set({ roomRules: rest });
  };
  const ruleText = (r: RoomRule) => r.skip ? "not used" : [r.maxSeats != null && `at most ${r.maxSeats} seats`, r.allowedClasses && `only ${r.allowedClasses.join(", ")}`].filter(Boolean).join(", ") || "no limit set yet";

  // 3. roll order
  const ownOrder = classes.filter((c) => options.classOrder[c]);

  // 6. who takes turns
  const queues = options.pairing === "auto" ? null : manualQueues(options.pairing, options.lanes);
  const unlisted = queues ? classes.filter((c) => !queues.some((q) => q.includes(c))) : [];

  const addKeepApart = () => {
    const [a, b] = [ka[0].trim(), ka[1].trim()];
    if (!/^\d{1,12}$/.test(a) || !/^\d{1,12}$/.test(b) || a === b) return;
    onKeepApart([...keepApart, [a, b]]);
    setKa(["", ""]);
  };

  const students = [keepApart.length && `${keepApart.length} ${keepApart.length === 1 ? "pair" : "pairs"} kept apart`, pinCount && `${pinCount} ${pinCount === 1 ? "student" : "students"} fixed to a seat`].filter(Boolean).join(" · ");

  return (
    <div className="space-y-2" aria-busy={busy}>
      <p className="text-sm text-slate-500">Most schools need none of these. Open one only if you need it.</p>

      <Section
        title="Keep a class in certain rooms"
        summary={restricted.length ? restricted.map((c) => `${c}: ${pl(c).roomIds.map(roomName).join(", ") || "no room picked yet"}`).join(" · ") : "Every class can sit in every room"}
        changed={restricted.length > 0}
      >
        <p className="text-sm text-slate-600">For example, keep Class 12 on the ground floor. Pick the class, then tap its rooms.</p>
        {restricted.map((c) => (
          <div key={c} className="space-y-2 rounded-lg bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-slate-800">{c} sits only in</span>
              <RemoveButton label={`Let ${c} sit in every room`} onClick={() => setPlacement(c, { mode: usualMode, roomIds: [] })} />
            </div>
            <Chips
              label={`Rooms for ${c}`}
              items={roomItems}
              on={(id) => pl(c).roomIds.includes(id)}
              onToggle={(id) => { const ids = pl(c).roomIds; setPlacement(c, { mode: "onlyRooms", roomIds: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] }); }}
            />
          </div>
        ))}
        <AddPicker prompt="Choose a class…" items={classItems.filter((x) => !restricted.includes(x.id))} onPick={(c) => setPlacement(c, { mode: "onlyRooms", roomIds: [] })} />
      </Section>

      <Section
        title="Limit a room"
        summary={limited.length ? limited.map((id) => `${roomName(id)}: ${ruleText(rule(id))}`).join(" · ") : "Every seat of every room can be used"}
        changed={options.roomOrder.some(hasRule)}
      >
        <p className="text-sm text-slate-600">Use fewer seats in a room, allow only some classes in it, or leave it out this time.</p>
        {limited.map((id) => {
          const r = rule(id);
          return (
            <div key={id} className="space-y-3 rounded-lg bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-800">{roomName(id)}</span>
                <RemoveButton label={`Remove the limits on ${roomName(id)}`} onClick={() => dropRule(id)} />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={r.skip} onChange={(e) => setRule(id, { skip: e.target.checked })} /> Don&apos;t use this room this time
              </label>
              {!r.skip && (
                <>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    Use at most
                    <input
                      className="input h-8 w-20 px-2 py-1 text-sm tabular-nums"
                      type="number"
                      min={0}
                      aria-label={`${roomName(id)}: most seats used`}
                      placeholder="all"
                      value={r.maxSeats ?? ""}
                      onChange={(e) => setRule(id, { maxSeats: e.target.value === "" ? null : Math.max(0, Math.floor(Number(e.target.value))) })}
                    />
                    seats
                  </label>
                  <div className="space-y-1.5">
                    <p className="text-sm text-slate-700">Classes allowed here</p>
                    <Chips
                      label={`Classes allowed in ${roomName(id)}`}
                      items={classItems}
                      on={(c) => r.allowedClasses === null || r.allowedClasses.includes(c)}
                      onToggle={(c) => {
                        const cur = r.allowedClasses ?? classes;
                        const next = cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c];
                        setRule(id, { allowedClasses: next.length === classes.length ? null : next });
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          );
        })}
        <AddPicker prompt="Choose a room…" items={roomItems.filter((x) => !limited.includes(x.id))} onPick={(id) => setOpenRooms((o) => [...o, id])} />
      </Section>

      <Section
        title="Order of roll numbers in a room"
        summary={`${orderText(options.order)}${ownOrder.length ? ` · own order for ${ownOrder.join(", ")}` : ""}`}
        changed={!isDefaultOrder(options.order) || ownOrder.length > 0}
      >
        <RollOrderFields label="Roll order" value={options.order} onChange={(order) => set({ order })} />
        {ownOrder.map((c) => (
          <div key={c} className="space-y-2 rounded-lg bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-slate-800">{c} uses its own order</span>
              <RemoveButton label={`${c} uses the order above`} onClick={() => { const rest = { ...options.classOrder }; delete rest[c]; set({ classOrder: rest }); }} />
            </div>
            <RollOrderFields label={c} value={{ ...options.order, ...options.classOrder[c] }} onChange={(v) => set({ classOrder: { ...options.classOrder, [c]: v } })} />
          </div>
        ))}
        <AddPicker prompt="Give a class its own order…" items={classItems.filter((x) => !ownOrder.includes(x.id))} onPick={(c) => set({ classOrder: { ...options.classOrder, [c]: { ...options.order } } })} />
      </Section>

      <Section
        title="When a class has more students than the others"
        summary={LEFTOVERS.find((l) => l.id === options.leftover)?.title ?? ""}
        changed={options.leftover !== "onePerTable"}
      >
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="When a class has more students than the others">
          {LEFTOVERS.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={options.leftover === l.id}
              onClick={() => set({ leftover: l.id })}
              className={`rounded-lg border-2 p-3 text-left ${options.leftover === l.id ? "border-indigo-600 bg-indigo-50" : "border-slate-200 bg-white hover:border-slate-300"}`}
            >
              <span className="block text-sm font-medium text-slate-900">{l.title}</span>
              <span className="block text-xs text-slate-500">{l.hint}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Students who must not sit together" summary={students || "None"} changed={!!students}>
        <p className="text-sm text-slate-600">Type two roll numbers. They will never sit side by side.</p>
        {keepApart.map(([a, b], i) => (
          <div key={`${a}-${b}-${i}`} className="flex items-center gap-2 text-sm tabular-nums text-slate-800">
            {a} and {b}
            <RemoveButton label={`Remove keep-apart ${a} and ${b}`} onClick={() => onKeepApart(keepApart.filter((_, j) => j !== i))} />
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <input className="input h-9 w-36 px-2 py-1 text-sm tabular-nums" inputMode="numeric" aria-label="First roll" placeholder="Roll number" value={ka[0]} onChange={(e) => setKa([e.target.value, ka[1]])} />
          <span className="text-sm text-slate-500">and</span>
          <input className="input h-9 w-36 px-2 py-1 text-sm tabular-nums" inputMode="numeric" aria-label="Second roll" placeholder="Roll number" value={ka[1]} onChange={(e) => setKa([ka[0], e.target.value])} />
          <button type="button" className="btn btn-sm" onClick={addKeepApart}><Plus size={14} /> Add</button>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm text-slate-600">
          {pinCount ? <span>{pinCount} {pinCount === 1 ? "student is" : "students are"} fixed to a seat (set on the Check step).</span> : <span>To fix a student to a seat, use the pin on the Check step.</span>}
          {pinCount > 0 && <button type="button" className="btn btn-sm" onClick={onClearPins}>Unfix all</button>}
        </div>
      </Section>

      <Section title="Which classes take turns on a bench" summary={queues ? "Set by hand" : "Chosen for you, so every bench is evenly mixed"} changed={!!queues}>
        <div className="segmented" role="group" aria-label="Who decides">
          <button type="button" aria-pressed={!queues} onClick={() => set({ pairing: "auto" })}>Choose for me</button>
          <button type="button" aria-pressed={!!queues} onClick={() => set({ pairing: dealQueues(classes, options.lanes) })}>I&apos;ll choose</button>
        </div>
        {queues && (
          <>
            <p className="text-sm text-slate-600">Each box is one seat of the bench. Classes in the same box take turns in it, one after another.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {queues.map((q, lane) => (
                <div key={lane} className="rounded-lg border border-slate-200 bg-slate-50 p-2" role="group" aria-label={`Seat ${lane + 1}`}>
                  <p className="mb-1 text-xs font-semibold text-slate-600">Seat {lane + 1} of the bench</p>
                  {q.length === 0 && <p className="text-xs text-slate-400">No classes</p>}
                  {q.map((c, i) => (
                    <div key={c} className="flex items-center gap-1 py-0.5 text-sm">
                      <span className="flex-1">{c}</span>
                      <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`${c} earlier in seat ${lane + 1}`} disabled={i === 0} onClick={() => set({ pairing: queues.map((x, j) => (j === lane ? shift(x, i, -1) : x)) })}><ArrowUp size={12} /></button>
                      <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`${c} later in seat ${lane + 1}`} disabled={i === q.length - 1} onClick={() => set({ pairing: queues.map((x, j) => (j === lane ? shift(x, i, 1) : x)) })}><ArrowDown size={12} /></button>
                      <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move ${c} to the previous seat`} disabled={lane === 0} onClick={() => set({ pairing: moveToLane(queues, c, lane - 1) })}><ChevronLeft size={12} /></button>
                      <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move ${c} to the next seat`} disabled={lane === queues.length - 1} onClick={() => set({ pairing: moveToLane(queues, c, lane + 1) })}><ChevronRight size={12} /></button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {unlisted.length > 0 && <p className="text-xs text-slate-500">Not placed yet (goes where there is most room): {unlisted.join(", ")}</p>}
          </>
        )}
      </Section>
    </div>
  );
}
