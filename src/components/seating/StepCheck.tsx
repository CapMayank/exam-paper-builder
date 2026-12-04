"use client";

import { AlertCircle, Check, CheckCircle2, Shuffle } from "lucide-react";
import { useState } from "react";
import { SeatEditor } from "./SeatEditor";
import type { SeatingPlan } from "./useSeatingPlan";
import { blocking, repeatText } from "./wizard";

const ALL = "__all__";

/** Step 4: check the seating, fix seats by hand, shuffle again, save versions. */
export function StepCheck({ plan, colors }: { plan: SeatingPlan; colors: Record<string, string> }) {
  const { arr, draft, shown, shownRev, stale, busy, patching, previewRooms, previewSeats, problems, repeat, base, ranges, taken, editable, saveStatus, shownOptions } = plan;
  const [roomPick, setRoomPick] = useState<string | null>(null);
  // "all" shows every room stacked, so a student can be dragged into another room
  const all = roomPick === ALL;
  const roomId = all ? null : previewRooms.some((r) => r.id === roomPick) ? roomPick : previewRooms[0]?.id ?? null;
  const errors = blocking(problems);
  const warnings = problems.length - errors.length;

  return (
    <section className="space-y-4" aria-label="Check">
      <h2 className="font-display text-xl font-semibold text-slate-900">Check the seating</h2>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-sm" onClick={() => void plan.doGenerate(true)} disabled={busy || patching > 0}><Shuffle size={14} /> Shuffle again</button>
        {draft && <button type="button" className="btn btn-primary btn-sm" onClick={() => void plan.save()} disabled={busy || stale}><Check size={14} /> Save this version</button>}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Versions">
        {draft && <button type="button" className="chip" aria-pressed={shown === "draft"} onClick={() => plan.setViewing("draft")}>New, not saved yet</button>}
        {arr.revisions.map((r) => (
          <span key={r.id} className="inline-flex items-center gap-1">
            <button type="button" className="chip" aria-pressed={shown === r.id} onClick={() => plan.setViewing(r.id)}>
              Version {r.number}{r.id === arr.currentRevisionId && <span className="ml-1 rounded bg-emerald-100 px-1.5 text-xs text-emerald-800">In use</span>}
            </button>
            {r.id !== arr.currentRevisionId && (
              <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={() => void plan.makeCurrent(r.id, r.number)}>Use this version</button>
            )}
          </span>
        ))}
        {!draft && arr.revisions.length === 0 && <span className="text-sm text-slate-500">Nothing made yet. Go back to step 3 and press Next.</span>}
      </div>

      {shown === "draft" && stale && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
          The classes, rooms or settings changed after this was made. Press Shuffle again to make it afresh.
        </p>
      )}
      {shown === "draft" && draft && !stale && draft.relaxed.length > 0 && (
        <ul className="space-y-1" aria-label="Rules that could not be followed">
          {draft.relaxed.map((m, i) => (
            <li key={i} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{m}</li>
          ))}
        </ul>
      )}

      {previewSeats && (
        errors.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800" role="status">
            <CheckCircle2 size={16} className="shrink-0" />
            {warnings === 0 ? "Everyone has a seat, and no one sits next to their own class." : `No blocking problems. ${warnings} ${warnings === 1 ? "thing" : "things"} to look at below.`}
          </p>
        ) : (
          <p className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800" role="status">
            <AlertCircle size={16} className="shrink-0" /> {errors.length} {errors.length === 1 ? "problem" : "problems"} to fix. Tap one below to see where.
          </p>
        )
      )}
      {repeat && base && !(shown === "draft" && stale) && (
        <p className="text-sm text-slate-700">{repeatText(repeat.pairs, base.number)} ({repeat.percent}%).</p>
      )}

      {previewSeats && previewRooms.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Room">
          <button type="button" className="chip" aria-pressed={all} onClick={() => setRoomPick(ALL)}>All rooms</button>
          {previewRooms.map((r) => (
            <button key={r.id} type="button" className="chip" aria-pressed={roomId === r.id} onClick={() => setRoomPick(r.id)}>{r.name}</button>
          ))}
        </div>
      )}
      {previewSeats && (
        <SeatEditor
          key={shown ?? "none"}
          classes={ranges}
          rooms={previewRooms}
          seats={previewSeats}
          pins={arr.pins}
          keepApart={arr.keepApart}
          colors={colors}
          taken={taken}
          options={shownOptions?.order ? shownOptions : undefined}
          readOnly={!editable}
          status={shownRev && saveStatus?.revId === shownRev.id ? saveStatus.s : null}
          visibleRoomId={roomId}
          onFocusRoom={(id) => setRoomPick((p) => (p === ALL ? p : id))}
          hideAllClear
          onChange={(next) => (shownRev ? plan.editRevision(shownRev.id, next) : plan.editDraft(next))}
          onPinsChange={plan.changePins}
        />
      )}
    </section>
  );
}
