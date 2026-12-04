"use client";

import { Lock, Pin as PinIcon, PinOff, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { checkArrangement } from "@/lib/seating/checks";
import type { Assignment, ClassRange, GenOptions, KeepApart, Pin, Problem, Roll, Room, SeatRef } from "@/lib/seating/types";
import { classCounts, ownerOfRoll } from "./arrangements";
import { rollLabels } from "@/lib/seating/labels";
import { ChecksPanel } from "./ChecksPanel";
import { RoomCanvas, type SeatLook } from "./RoomCanvas";
import { clearSeat, lanePaths, moveOrSwap, pinHere, pinOf, pinsAfterClear, pinsAfterMove, unpin, type SeatAt } from "./seatEdits";

export type SaveStatus = "saving" | "saved" | "error" | null;
const DRAG_MIN = 4;
const key = (roomId: string, seat: SeatRef) => `${roomId}|${seat}`;

type Press = { at: SeatAt; roll: Roll; x: number; y: number; dragging: boolean };
type Ghost = { x: number; y: number; label: string; color: string };
type Pop = { at: SeatAt; roll: Roll; x: number; y: number };

/** Visual editor for a draft or a revision: room drawings, drag to swap or move, pins, checks, search and walk order. */
export function SeatEditor({ rooms, classes, seats, pins, readOnly, onChange, onPinsChange, taken, keepApart = [], colors, options, status = null, visibleRoomId = null, onFocusRoom, hideAllClear = false }: {
  rooms: Room[];
  classes: ClassRange[];
  seats: Assignment;
  pins: Pin[];
  readOnly: boolean;
  onChange: (seats: Assignment) => void;
  onPinsChange: (pins: Pin[]) => void;
  keepApart?: KeepApart[];
  colors: Record<string, string>;
  /** Walk order for the "Show order" arrows. Without it the toggle is hidden. */
  taken?: Map<string, string>;
  options?: Pick<GenOptions, "lanes" | "order" | "classOrder">;
  status?: SaveStatus;
  /** Show only this room's drawing (the others stay in checks and search). */
  visibleRoomId?: string | null;
  /** Asked to bring a room into view, e.g. from a check or a search hit. */
  onFocusRoom?: (roomId: string) => void;
  /** Do not print the green "all checks pass" line (the page shows its own). */
  hideAllClear?: boolean;
}) {
  const problems = useMemo(() => checkArrangement({ classes, rooms, seats, keepApart, pins, taken }), [classes, rooms, seats, keepApart, pins, taken]);
  const owner = useMemo(() => ownerOfRoll(classes), [classes]);
  const counts = useMemo(() => classCounts(classes, rooms, seats), [classes, rooms, seats]);

  const [zoom, setZoom] = useState(420);
  const [showOrder, setShowOrder] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Problem | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [pop, setPop] = useState<Pop | null>(null);
  // every seat edit also moves the pins with their rolls, and clears the selected check
  function edit(next: Assignment, nextPins: Pin[]) {
    setActive(null);
    onChange(next);
    if (nextPins !== pins) onPinsChange(nextPins);
  }
  const cards = useRef(new Map<string, HTMLElement>());
  const press = useRef<Press | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const latest = useRef({ rooms, seats, pins, readOnly, edit });
  useEffect(() => {
    latest.current = { rooms, seats, pins, readOnly, edit };
  });
  useEffect(() => () => stop.current?.(), []);

  const scrollTo = (roomId: string | undefined) => {
    if (!roomId) return;
    onFocusRoom?.(roomId);
    cards.current.get(roomId)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  // seats named by the active check
  const focus = useMemo(() => {
    const out = new Set<string>();
    if (!active) return out;
    const inRooms = active.rooms?.length ? rooms.filter((r) => active.rooms!.includes(r.id)) : rooms;
    for (const r of inRooms) {
      const m = seats[r.id] ?? {};
      for (const s of active.seats ?? []) if (m[s]) out.add(key(r.id, s));
      for (const [s, roll] of Object.entries(m)) if (active.rolls?.includes(roll) && (active.seats ?? []).length === 0) out.add(key(r.id, s));
    }
    return out;
  }, [active, rooms, seats]);

  // search: exact roll first, else rolls ending with the digits typed
  const found = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const all: { roomId: string; seat: SeatRef; roll: Roll }[] = [];
    for (const r of rooms) for (const [seat, roll] of Object.entries(seats[r.id] ?? {})) all.push({ roomId: r.id, seat, roll });
    const exact = all.filter((x) => x.roll === q);
    return exact.length ? exact : all.filter((x) => x.roll.endsWith(q));
  }, [query, rooms, seats]);
  const foundKeys = useMemo(() => new Set(found.map((f) => key(f.roomId, f.seat))), [found]);

  const red = useMemo(() => {
    const out = new Set<string>();
    for (const p of problems) if (p.code === "SAME_CLASS_NEIGHBOURS") for (const r of p.rooms ?? []) for (const s of p.seats ?? []) out.add(key(r, s));
    return out;
  }, [problems]);
  const pinned = useMemo(() => new Set(pins.map((p) => key(p.roomId, p.seat))), [pins]);

  const labels = useMemo(() => {
    const out = new Map<string, Map<string, string>>();
    for (const [roomId, m] of Object.entries(seats)) out.set(roomId, rollLabels(Object.values(m)));
    return out;
  }, [seats]);
  const labelOf = (roomId: string, roll: string) => labels.get(roomId)?.get(roll) ?? roll;

  const lookFor = (roomId: string) => (s: SeatRef): SeatLook | null => {
    const roll = seats[roomId]?.[s];
    if (!roll) return null;
    const k = key(roomId, s);
    const cls = owner.get(roll);
    const isPop = pop && pop.at.roomId === roomId && pop.at.seat === s;
    return {
      label: labelOf(roomId, roll),
      roll,
      color: (cls && colors[cls]) || "#e2e8f0",
      title: cls ? `${roll} (${cls})` : roll,
      outline: focus.has(k) || foundKeys.has(k) || isPop ? "focus" : red.has(k) ? "red" : pinned.has(k) ? "pin" : undefined,
    };
  };

  const pathsFor = (room: Room): SeatRef[][] | undefined =>
    showOrder && options ? lanePaths(room, seats[room.id] ?? {}, options, (roll) => owner.get(roll)) : undefined;

  const onSeatPointer = (roomId: string, seat: SeatRef, e: ReactPointerEvent) => {
    const roll = seats[roomId]?.[seat];
    if (!roll || e.button !== 0) return;
    stop.current?.();
    const cls = owner.get(roll);
    const st: Press = { at: { roomId, seat }, roll, x: e.clientX, y: e.clientY, dragging: false };
    press.current = st;
    const move = (ev: PointerEvent) => {
      if (!st.dragging && Math.hypot(ev.clientX - st.x, ev.clientY - st.y) < DRAG_MIN) return;
      if (latest.current.readOnly) return;
      st.dragging = true;
      setPop(null);
      setGhost({ x: ev.clientX, y: ev.clientY, label: labelOf(roomId, roll), color: (cls && colors[cls]) || "#e2e8f0" });
    };
    const end = (ev: PointerEvent) => {
      cleanup();
      if (ev.type === "pointercancel") return;
      if (!st.dragging) {
        setPop({ at: st.at, roll, x: ev.clientX, y: ev.clientY });
        return;
      }
      const hit = document.elementFromPoint(ev.clientX, ev.clientY);
      const seatEl = hit?.closest<HTMLElement>("[data-seat]");
      const roomEl = hit?.closest<HTMLElement>("[data-room]");
      if (!seatEl || !roomEl) return;
      const cur = latest.current;
      const to = { roomId: roomEl.dataset.room!, seat: seatEl.dataset.seat! };
      const next = moveOrSwap(cur.rooms, cur.seats, st.at, to);
      if (next) cur.edit(next, pinsAfterMove(cur.pins, cur.seats, st.at, to));
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      press.current = null;
      stop.current = null;
      setGhost(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    stop.current = cleanup;
  };

  useEffect(() => {
    if (!pop) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPop(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [pop]);

  const popRoll = pop ? seats[pop.at.roomId]?.[pop.at.seat] : undefined;
  const popPin = pop && popRoll ? pinOf(pins, popRoll) : undefined;
  const popClass = popRoll ? owner.get(popRoll) : undefined;
  const popRoom = pop ? rooms.find((r) => r.id === pop.at.roomId) : undefined;

  return (
    <div className="space-y-4">
      <ChecksPanel
        problems={problems}
        hideWhenClear={hideAllClear}
        active={active}
        onSelect={(p) => {
          setActive(p);
          if (p) scrollTo(p.rooms?.[0] ?? [...focus][0]?.split("|")[0] ?? undefined);
        }}
      />

      <div className="flex flex-wrap items-center gap-3">
        <ul className="flex flex-1 flex-wrap gap-2" aria-label="Legend">
          {classes.map((c) => (
            <li key={c.className} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">
              <span className="h-3 w-3 rounded-sm border border-slate-400" style={{ background: colors[c.className] }} aria-hidden />
              {c.className}
              <span className="tabular-nums text-slate-500">{counts[c.className] ?? 0} seated</span>
            </li>
          ))}
        </ul>
        {readOnly && (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600" title="Older versions cannot be edited">
            <Lock size={12} /> Read-only
          </span>
        )}
        {status && (
          <span className={`text-xs ${status === "error" ? "text-red-700" : "text-slate-500"}`} role="status">
            {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Not saved"}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="relative inline-flex items-center">
          <Search size={14} className="pointer-events-none absolute left-2 text-slate-400" aria-hidden />
          <input
            className="input h-9 w-48 pl-7"
            aria-label="Find a roll"
            placeholder="Find roll or last digits"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              const q = e.target.value.trim();
              if (!q) return;
              const exact: string[] = [];
              const tail: string[] = [];
              for (const r of rooms) for (const roll of Object.values(seats[r.id] ?? {})) (roll === q ? exact : roll.endsWith(q) ? tail : []).push(r.id);
              scrollTo((exact.length ? exact : tail)[0]);
            }}
          />
        </label>
        {query.trim() && <span className="text-xs text-slate-500" role="status">{found.length === 0 ? "No seat with that roll" : `${found.length} found`}</span>}
        {options && (
          <label className="inline-flex items-center gap-1.5 text-slate-700">
            <input type="checkbox" checked={showOrder} onChange={(e) => setShowOrder(e.target.checked)} /> Show order
          </label>
        )}
        <label className="ml-auto inline-flex items-center gap-2 text-slate-700">
          Zoom
          <input type="range" min={280} max={900} step={20} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom" />
        </label>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${zoom}px), 1fr))` }}>
        {rooms.filter((room) => !visibleRoomId || room.id === visibleRoomId).map((room) => {
          const here = seats[room.id] ?? {};
          return (
            <section
              key={room.id}
              data-room={room.id}
              ref={(el) => {
                if (el) cards.current.set(room.id, el);
                else cards.current.delete(room.id);
              }}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <h3 className="mb-2 flex items-baseline justify-between text-sm font-semibold text-slate-800">
                {room.name}
                <span className="text-xs font-normal text-slate-500">{Object.keys(here).length} seated</span>
              </h3>
              <RoomCanvas
                tables={room.layout.tables}
                boardSide={room.boardSide}
                doorSide={room.doorSide}
                mode="view"
                seatFill={lookFor(room.id)}
                path={pathsFor(room)}
                onSeatPointer={(s, e) => onSeatPointer(room.id, s, e)}
              />
            </section>
          );
        })}
      </div>

      {ghost && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded border border-slate-500 px-2 py-1 text-xs font-semibold text-slate-900 shadow-lg"
          style={{ left: ghost.x, top: ghost.y, background: ghost.color }}
          aria-hidden
        >
          {ghost.label}
        </div>
      )}

      {pop && popRoll && (
        <>
          <div className="fixed inset-0 z-40" onPointerDown={() => setPop(null)} aria-hidden />
          <div
            role="dialog"
            aria-label={`Seat of roll ${popRoll}`}
            className="fixed z-50 w-56 space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-xl"
            style={{ left: Math.max(8, Math.min(pop.x + 8, (typeof window === "undefined" ? 800 : window.innerWidth) - 232)), top: Math.max(8, Math.min(pop.y + 8, (typeof window === "undefined" ? 600 : window.innerHeight) - 190)) }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold tabular-nums text-slate-900">{popRoll}</p>
                <p className="text-xs text-slate-500">{popClass ? popClass : "Not enrolled"}{popRoom ? ` · ${popRoom.name}` : ""}</p>
                {popPin && <p className="text-xs text-indigo-700">Pinned{popPin.roomId !== pop.at.roomId || popPin.seat !== pop.at.seat ? " to another seat" : ""}</p>}
              </div>
              <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label="Close" onClick={() => setPop(null)}><X size={14} /></button>
            </div>
            {readOnly ? (
              <p className="text-xs text-slate-500">This version is read-only.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {popPin ? (
                  <button type="button" className="btn btn-sm" onClick={() => { onPinsChange(unpin(pins, popRoll)); setPop(null); }}><PinOff size={14} /> Unpin</button>
                ) : null}
                {!(popPin && popPin.roomId === pop.at.roomId && popPin.seat === pop.at.seat) && (
                  <button type="button" className="btn btn-sm" onClick={() => { onPinsChange(pinHere(pins, popRoll, pop.at)); setPop(null); }}><PinIcon size={14} /> Pin here</button>
                )}
                <button type="button" className="btn btn-sm btn-danger" onClick={() => { edit(clearSeat(seats, pop.at), pinsAfterClear(pins, seats, pop.at)); setPop(null); }}><Trash2 size={14} /> Clear seat</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
