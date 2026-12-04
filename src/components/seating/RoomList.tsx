"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { RowMenu } from "@/components/RowMenu";
import type { Room } from "@/lib/seating/types";
import type { ExamChoice } from "./EnrolmentTable";
import { roomSeatCount } from "./roomEdit";

/** Rooms of the exam: name and exam seats, a ... menu per room, Add room and Copy rooms from exam. */
export function RoomList({ rooms, selectedId, otherExams, busy, onSelect, onAdd, onRename, onCopy, onDelete, onCopyFromExam }: {
  rooms: Room[];
  selectedId: string | null;
  otherExams: ExamChoice[];
  busy: boolean;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onRename: (room: Room, name: string) => void;
  onCopy: (room: Room) => void;
  onDelete: (room: Room) => void;
  onCopyFromExam: (examId: string) => void;
}) {
  const [menu, setMenu] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);

  const commit = () => {
    if (!renaming) return;
    const room = rooms.find((r) => r.id === renaming.id);
    const name = renaming.name.trim();
    setRenaming(null);
    if (room && name && name !== room.name) onRename(room, name);
  };

  return (
    <aside className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={onAdd}><Plus size={14} /> Add room</button>
        <select
          className="input h-8 w-44 py-1 text-xs"
          aria-label="Copy rooms from exam"
          value=""
          disabled={busy || otherExams.length === 0}
          onChange={(e) => e.target.value && onCopyFromExam(e.target.value)}
        >
          <option value="">Copy rooms from exam…</option>
          {otherExams.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      {rooms.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">No rooms yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {rooms.map((r) => {
            const active = r.id === selectedId;
            return (
              <li key={r.id} className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${active ? "border-indigo-300 bg-indigo-50" : "border-slate-200 bg-white"}`}>
                {renaming?.id === r.id ? (
                  <input
                    autoFocus
                    className="input h-8 flex-1 py-1 text-sm"
                    aria-label="Room name"
                    maxLength={80}
                    value={renaming.name}
                    onChange={(e) => setRenaming({ id: r.id, name: e.target.value })}
                    onBlur={commit}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commit();
                      if (e.key === "Escape") setRenaming(null);
                    }}
                  />
                ) : (
                  <button type="button" className="min-w-0 flex-1 text-left" aria-current={active} onClick={() => onSelect(r.id)}>
                    <span className="block truncate text-sm font-medium text-slate-800">{r.name}</span>
                    <span className="text-xs text-slate-500">{roomSeatCount(r.layout.tables)} exam seats</span>
                  </button>
                )}
                <RowMenu
                  label="⋯"
                  ariaLabel={`Actions for ${r.name}`}
                  open={menu === r.id}
                  onOpenChange={(o) => setMenu(o ? r.id : null)}
                  items={[
                    { key: "rename", label: "Rename" },
                    { key: "copy", label: "Copy" },
                    { key: "delete", label: "Delete", danger: true },
                  ]}
                  onSelect={(k) => {
                    setMenu(null);
                    if (k === "rename") setRenaming({ id: r.id, name: r.name });
                    else if (k === "copy") onCopy(r);
                    else onDelete(r);
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
