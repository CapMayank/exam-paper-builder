"use client";

/** Picks a built-in activity to put inside a custom activity: grouped like the activity library, with search. */
import { useState } from "react";
import { Search, Shapes, X } from "lucide-react";
import { libraryGroups } from "../library";

export function ActivityPickerModal({
  isOpen,
  onClose,
  onPick,
  subject,
}: {
  isOpen: boolean;
  onClose: () => void;
  onPick: (type: string) => void;
  subject?: string;
}) {
  const [query, setQuery] = useState("");
  if (!isOpen) return null;
  // every group, the worksheet's subject first; a custom activity can't hold another custom one
  const groups = libraryGroups({ subject, showAll: true, query })
    .map((g) => ({ ...g, plugins: g.plugins.filter((p) => p.type !== "KDG_CUSTOM") }))
    .filter((g) => g.plugins.length > 0);

  return (
    // clicks stay in here: the page behind would take them as selecting an activity
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={(e) => e.stopPropagation()}>
      <div role="dialog" aria-label="Add an activity" className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-xl bg-indigo-100 p-2 text-indigo-700">
              <Shapes size={18} />
            </span>
            <h3 className="text-base font-bold text-slate-900">Add an activity</h3>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <div className="border-b border-slate-100 p-4">
          <div className="relative">
            <Search className="absolute top-2.5 left-3.5 text-slate-400" size={16} />
            <input
              type="text"
              aria-label="Search activities"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search activities"
              className="w-full rounded-xl border border-slate-200 py-2 pr-4 pl-10 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
              autoFocus
            />
          </div>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {groups.length === 0 && <p className="text-sm text-slate-500">No activity matches “{query}”.</p>}
          {groups.map((g) => (
            <section key={g.category}>
              <h4 className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">{g.label}</h4>
              <div className="grid gap-2 sm:grid-cols-2">
                {g.plugins.map((p) => (
                  <button
                    key={p.type}
                    type="button"
                    onClick={() => {
                      onPick(p.type);
                      onClose();
                    }}
                    className="rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-indigo-400 hover:shadow-md focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
                  >
                    <span className="block text-sm font-semibold text-slate-900">{p.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{p.description}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
