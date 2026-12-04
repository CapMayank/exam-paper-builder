"use client";

import { DoorOpen } from "lucide-react";
import { useState } from "react";
import { EmptyState, useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import { expandClass } from "@/lib/seating/rolls";
import type { SeatingView } from "@/lib/seating/server";
import type { Room } from "@/lib/seating/types";
import type { ExamChoice } from "./EnrolmentTable";
import { RoomEditor } from "./RoomEditor";
import { RoomList } from "./RoomList";
import { roomSeatCount } from "./roomEdit";

/** Rooms tab: list on the left, visual editor on the right, and exam seats against enrolled students on top. */
export function RoomsTab({ examId, view, otherExams, onRoomsChange }: {
  examId: string;
  view: SeatingView;
  otherExams: ExamChoice[];
  onRoomsChange: (update: (rooms: Room[]) => Room[]) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const rooms = view.rooms;
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const selected = rooms.find((r) => r.id === pick) ?? rooms[0] ?? null;

  const enrolled = view.classes.reduce((n, c) => {
    try {
      return n + expandClass(c).length;
    } catch {
      return n;
    }
  }, 0);
  const seats = rooms.reduce((n, r) => n + roomSeatCount(r.layout.tables), 0);
  const gap = seats - enrolled;

  const run = async (fn: () => Promise<void>, fallback: string) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : fallback);
    } finally {
      setBusy(false);
    }
  };
  const url = `/api/exams/${examId}/seating/rooms`;

  const add = () =>
    run(async () => {
      let n = rooms.length + 1;
      while (rooms.some((r) => r.name === `Room ${n}`)) n++;
      const room = await api<Room>(url, { method: "POST", json: { name: `Room ${n}` } });
      onRoomsChange((rs) => [...rs, room]);
      setPick(room.id);
    }, "Could not add the room");

  const rename = (room: Room, name: string) =>
    run(async () => {
      const next = await api<Room>(`${url}/${room.id}`, { method: "PATCH", json: { name } });
      onRoomsChange((rs) => rs.map((r) => (r.id === room.id ? { ...r, name: next.name } : r)));
    }, "Could not rename the room");

  const copy = (room: Room) =>
    run(async () => {
      const next = await api<Room>(`${url}/${room.id}`, { method: "POST" });
      onRoomsChange((rs) => [...rs, next]);
      setPick(next.id);
    }, "Could not copy the room");

  const remove = async (room: Room) => {
    if (!(await confirm({ title: `Delete ${room.name}?`, message: "The room and its layout are removed from this exam.", confirmLabel: "Delete", tone: "danger" }))) return;
    await run(async () => {
      await api(`${url}/${room.id}`, { method: "DELETE" });
      onRoomsChange((rs) => rs.filter((r) => r.id !== room.id));
      if (pick === room.id) setPick(null);
    }, "Could not delete the room");
  };

  const copyFromExam = async (fromExamId: string) => {
    const name = otherExams.find((x) => x.id === fromExamId)?.name ?? "that exam";
    await run(async () => {
      const next = await api<SeatingView>(url, { method: "POST", json: { copyFromExamId: fromExamId } });
      onRoomsChange(() => next.rooms);
      toast.success(`Copied the rooms of ${name}`);
    }, "Could not copy the rooms");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm" role="status">
        <span><strong className="tabular-nums">{seats}</strong> exam seats</span>
        <span><strong className="tabular-nums">{enrolled}</strong> students enrolled</span>
        {enrolled === 0 ? (
          <span className="text-slate-500">Enter the enrolment to compare.</span>
        ) : gap < 0 ? (
          <span className="font-semibold text-red-700">Short by {-gap} seats</span>
        ) : (
          <span className="font-semibold text-emerald-700">{gap === 0 ? "Exactly enough seats" : `${gap} spare seats`}</span>
        )}
      </div>
      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        <RoomList
          rooms={rooms}
          selectedId={selected?.id ?? null}
          otherExams={otherExams}
          busy={busy}
          onSelect={setPick}
          onAdd={() => void add()}
          onRename={(r, n) => void rename(r, n)}
          onCopy={(r) => void copy(r)}
          onDelete={(r) => void remove(r)}
          onCopyFromExam={(id) => void copyFromExam(id)}
        />
        <div className="min-w-0">
          {selected ? (
            <>
              <h2 className="mb-2 font-display text-base font-semibold text-slate-900">{selected.name}</h2>
              <RoomEditor key={selected.id} examId={examId} room={selected} onChange={(room) => onRoomsChange((rs) => rs.map((r) => (r.id === room.id ? room : r)))} />
            </>
          ) : (
            <EmptyState icon={DoorOpen} title="No rooms yet" description="Add a room, or copy the rooms of an earlier exam, then lay out its tables." />
          )}
        </div>
      </div>
    </div>
  );
}
