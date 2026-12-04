"use client";

import { AlertCircle, AlertTriangle } from "lucide-react";
import { useMemo } from "react";
import { checkArrangement } from "@/lib/seating/checks";
import type { Assignment, ClassRange, KeepApart, Pin, Room, SeatRef } from "@/lib/seating/types";
import { classCounts, ownerOfRoll } from "./arrangements";
import { shortRoll } from "./classColors";
import { RoomCanvas, type SeatLook } from "./RoomCanvas";

/**
 * Read-only view of a draft or a saved revision: the checks, then one room drawing per room, with a legend.
 * Task 13 replaces this with the drag-to-swap seat editor.
 */
export function RevisionPreview({ classes, rooms, seats, pins, keepApart, colors }: {
  classes: ClassRange[];
  rooms: Room[];
  seats: Assignment;
  pins: Pin[];
  keepApart: KeepApart[];
  colors: Record<string, string>;
}) {
  const problems = useMemo(() => checkArrangement({ classes, rooms, seats, keepApart, pins }), [classes, rooms, seats, keepApart, pins]);
  const owner = useMemo(() => ownerOfRoll(classes), [classes]);
  const counts = useMemo(() => classCounts(classes, rooms, seats), [classes, rooms, seats]);

  return (
    <div className="space-y-4">
      {problems.length > 0 && (
        <ul className="space-y-1" aria-label="Checks">
          {problems.map((p, i) => (
            <li key={`${p.code}-${i}`} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${p.level === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
              {p.level === "error" ? <AlertCircle size={16} className="mt-0.5 shrink-0" /> : <AlertTriangle size={16} className="mt-0.5 shrink-0" />}
              <span>{p.message}</span>
            </li>
          ))}
        </ul>
      )}

      <ul className="flex flex-wrap gap-2" aria-label="Legend">
        {classes.map((c) => (
          <li key={c.className} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">
            <span className="h-3 w-3 rounded-sm border border-slate-400" style={{ background: colors[c.className] }} aria-hidden />
            {c.className}
            <span className="tabular-nums text-slate-500">{counts[c.className] ?? 0} seated</span>
          </li>
        ))}
      </ul>

      <div className="grid gap-4 lg:grid-cols-2">
        {rooms.map((room) => {
          const here = seats[room.id] ?? {};
          const look = (s: SeatRef): SeatLook | null => {
            const roll = here[s];
            if (!roll) return null;
            const cls = owner.get(roll);
            return { label: shortRoll(roll), color: (cls && colors[cls]) || "#e2e8f0" };
          };
          return (
            <section key={room.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <h3 className="mb-2 flex items-baseline justify-between text-sm font-semibold text-slate-800">
                {room.name}
                <span className="text-xs font-normal text-slate-500">{Object.keys(here).length} seated</span>
              </h3>
              <RoomCanvas tables={room.layout.tables} boardSide={room.boardSide} doorSide={room.doorSide} mode="view" seatFill={look} />
            </section>
          );
        })}
      </div>
    </div>
  );
}
