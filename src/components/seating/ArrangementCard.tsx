"use client";

import { AlertTriangle, ArrowDown, ArrowUp, Check, Printer, Shuffle, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import { repeatNeighbours } from "@/lib/seating/checks";
import { generate } from "@/lib/seating/generate";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import { arrangementRooms, blockDifference, classRanges, inputSignature, lastOptions, normalizeOptions, seatCount, shift, studentCount, takenRooms, toDraft, type Work } from "./arrangements";
import { OptionsForm } from "./OptionsForm";
import { parsePrintQuery, PRINT_KINDS, printUrl } from "./printPage";
import { SeatEditor, type SaveStatus } from "./SeatEditor";
import type { Assignment, GenOptions, Pin } from "@/lib/seating/types";

type Patch = Partial<Pick<ArrangementView, "name" | "classes" | "roomIds" | "sameTimeAs" | "pins" | "keepApart">>;

/** One arrangement: classes, rooms, options, generate, draft and saved revisions. */
export function ArrangementCard({ examId, arr, view, work, onWork, colors, onPatch, onReload, onDeleted }: {
  examId: string;
  arr: ArrangementView;
  view: SeatingView;
  work: Work | undefined;
  onWork: (w: Work) => void;
  colors: Record<string, string>;
  onPatch: (arrId: string, patch: Patch) => Promise<boolean>;
  onReload: () => Promise<void>;
  onDeleted: () => Promise<void>;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [patching, setPatching] = useState(0);
  const [picked, setPicked] = useState<{ classes?: string[]; roomIds?: string[] } | null>(null);
  const inFlight = useRef(0);
  const patchChain = useRef<Promise<void>>(Promise.resolve());
  const [viewing, setViewing] = useState<string | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [name, setName] = useState(arr.name);
  const [nameFor, setNameFor] = useState(arr.name);
  if (nameFor !== arr.name) {
    setNameFor(arr.name);
    setName(arr.name);
  }

  const [edits, setEdits] = useState<{ revId: string; seats: Assignment } | null>(null);
  const [saveStatus, setSaveStatus] = useState<{ revId: string; s: SaveStatus } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ revId: string; seats: Assignment } | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const reloadRef = useRef(onReload);
  useEffect(() => {
    reloadRef.current = onReload;
  });

  const pickedClasses = picked?.classes ?? arr.classes;
  const pickedRooms = picked?.roomIds ?? arr.roomIds;
  const rooms = useMemo(() => arrangementRooms(arr, view.rooms), [arr, view.rooms]);
  const ranges = useMemo(() => classRanges(arr, view.classes), [arr, view.classes]);
  const taken = useMemo(() => takenRooms(arr, view), [arr, view]);
  const diff = blockDifference(arr, view);
  const seats = seatCount(rooms);
  const students = studentCount(ranges);
  const missingEnrolment = arr.classes.filter((c) => !view.classes.some((r) => r.className === c));
  const classOwner = (c: string) => view.arrangements.find((o) => o.id !== arr.id && o.classes.includes(c))?.name;
  const allClasses = [...new Set([...view.classes.map((c) => c.className), ...arr.classes])];

  const options = normalizeOptions(work?.options ?? lastOptions(arr), arr.classes, arr.roomIds);
  const draft = work?.draft ?? null;
  const current = arr.revisions.find((r) => r.id === arr.currentRevisionId) ?? null;
  const shown = viewing === "draft" && draft ? "draft" : arr.revisions.some((r) => r.id === viewing) ? viewing : draft ? "draft" : (current ?? arr.revisions[arr.revisions.length - 1])?.id ?? null;
  const shownRev = shown && shown !== "draft" ? arr.revisions.find((r) => r.id === shown) ?? null : null;
  const nextNumber = arr.revisions.reduce((m, r) => Math.max(m, r.number), 0) + 1;

  const signature = inputSignature({ classes: arr.classes, ranges, rooms, pins: arr.pins, keepApart: arr.keepApart, options });
  const stale = !!draft && draft.signature !== signature;

  const setOptions = (o: GenOptions) => onWork({ options: o, draft });
  const patch = async (p: Patch) => {
    // Show the change at once and send patches one after another, so a quick
    // second tick builds on the first instead of on the stale server copy.
    if (p.classes || p.roomIds) setPicked((o) => ({ ...o, ...(p.classes ? { classes: p.classes } : {}), ...(p.roomIds ? { roomIds: p.roomIds } : {}) }));
    inFlight.current += 1;
    setPatching((n) => n + 1);
    let ok = false;
    const prev = patchChain.current;
    const mine = prev.then(() => onPatch(arr.id, p)).then((r) => { ok = r; }, () => { ok = false; });
    patchChain.current = mine;
    try {
      await mine;
    } finally {
      inFlight.current -= 1;
      if (inFlight.current === 0) setPicked(null);
      setPatching((n) => n - 1);
    }
    if (ok && draft && (p.classes || p.roomIds)) {
      onWork({ options, draft: null });
      toast.info("The unsaved draft was discarded because the classes or rooms changed.");
    }
  };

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

  const doGenerate = () => {
    if (patching) return;
    if (!rooms.length) return toast.error("Pick at least one room first.");
    if (!ranges.length) return toast.error("None of this arrangement's classes has a roll range yet. Fill the Enrolment tab.");
    try {
      const result = generate({ classes: ranges, rooms, options, pins: arr.pins, keepApart: arr.keepApart });
      onWork({ options, draft: toDraft(options, result, current?.number ?? arr.revisions[arr.revisions.length - 1]?.number ?? null, signature) });
      setViewing("draft");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not generate the arrangement");
    }
  };

  const save = () =>
    run(async () => {
      if (!draft || stale) return;
      const rev = await api<{ id: string; number: number }>(`/api/exams/${examId}/seating/arrangements/${arr.id}/revisions`, { method: "POST", json: { options: draft.options, seats: draft.seats } });
      let madeCurrent = true;
      if (!arr.currentRevisionId) {
        try {
          await api(`/api/exams/${examId}/seating/arrangements/${arr.id}/revisions/${rev.id}`, { method: "POST", json: { makeCurrent: true } });
        } catch {
          madeCurrent = false;
        }
      }
      onWork({ options: draft.options, draft: null });
      setViewing(rev.id);
      await onReload();
      if (madeCurrent) toast.success(`Saved as Rev ${rev.number}`);
      else toast.error(`Saved as Rev ${rev.number}, but couldn't make it current`);
    }, "Could not save the revision");

  const makeCurrent = (id: string, n: number) =>
    run(async () => {
      await api(`/api/exams/${examId}/seating/arrangements/${arr.id}/revisions/${id}`, { method: "POST", json: { makeCurrent: true } });
      await onReload();
      toast.success(`Rev ${n} is now current`);
    }, "Could not change the current revision");

  const remove = async () => {
    if (!(await confirm({ title: `Delete "${arr.name}"?`, message: "Its revisions are deleted too. The classes become free for another arrangement.", confirmLabel: "Delete", tone: "danger" }))) return;
    await run(async () => {
      await api(`/api/exams/${examId}/seating/arrangements/${arr.id}`, { method: "DELETE" });
      await onDeleted();
    }, "Could not delete the arrangement");
  };

  // the preview target and the same-neighbours figure
  const previewRooms = shownRev ? shownRev.rooms : rooms;
  const previewSeats = shown === "draft" ? (stale ? undefined : draft?.seats) : shownRev ? (edits?.revId === shownRev.id ? edits.seats : shownRev.seats) : undefined;
  const base = shown === "draft" ? (current ?? arr.revisions[arr.revisions.length - 1] ?? null) : shownRev ? [...arr.revisions].reverse().find((r) => r.number < shownRev.number) ?? null : null;
  const repeat = previewSeats && base ? repeatNeighbours(previewRooms, base.seats, previewSeats, base.rooms) : null;

  const editable = shownRev ? shownRev.number === arr.revisions.reduce((m, r) => Math.max(m, r.number), 0) || shownRev.id === arr.currentRevisionId : true;
  const seatsUrl = (revId: string) => `/api/exams/${examId}/seating/arrangements/${arr.id}/revisions/${revId}`;

  // saved revisions: edits show at once and are PATCHed 600 ms after the last one, one request at a time
  const flush = () => {
    timer.current = null;
    chain.current = chain.current.then(async () => {
      const p = pending.current;
      if (!p) return;
      pending.current = null;
      try {
        await api(seatsUrl(p.revId), { method: "PATCH", json: { seats: p.seats } });
        if (pending.current) return;
        setSaveStatus({ revId: p.revId, s: "saved" });
        await reloadRef.current();
        if (!pending.current) setEdits(null);
      } catch (e) {
        setSaveStatus({ revId: p.revId, s: "error" });
        toast.error(e instanceof Error ? e.message : "Could not save the seat change");
      }
    });
  };
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  useEffect(() => () => {
    if (timer.current) {
      clearTimeout(timer.current);
      flushRef.current();
    }
  }, []);
  const editRevision = (revId: string, next: Assignment) => {
    if (pending.current && pending.current.revId !== revId) {
      if (timer.current) clearTimeout(timer.current);
      flush();
    }
    pending.current = { revId, seats: next };
    setEdits({ revId, seats: next });
    setSaveStatus({ revId, s: "saving" });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 600);
  };
  // the latest draft, so a seat change and the pin change that goes with it (two calls in one tick) both land
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  });
  const editDraft = (next: Assignment) => {
    const d = draftRef.current;
    if (!d) return;
    draftRef.current = { ...d, seats: next };
    onWork({ options, draft: draftRef.current });
  };
  // Pins changed: a draft being edited stays saveable by recomputing its signature with the new pins.
  const changePins = (pins: Pin[]) => {
    const d = draftRef.current;
    if (d && d.signature === signature) {
      draftRef.current = { ...d, signature: inputSignature({ classes: arr.classes, ranges, rooms, pins, keepApart: arr.keepApart, options }) };
      onWork({ options, draft: draftRef.current });
    }
    void onPatch(arr.id, { pins });
  };
  const shownOptions = shown === "draft" ? draft?.options : shownRev?.options;


  return (
    <article className="card space-y-4" aria-label={`Arrangement ${arr.name}`}>
      <header className="flex flex-wrap items-center gap-3">
        <input
          className="input h-9 max-w-xs flex-1 px-2 py-1 font-semibold"
          aria-label="Arrangement name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            const n = name.trim();
            if (!n) setName(arr.name);
            else if (n !== arr.name) void onPatch(arr.id, { name: n });
          }}
        />
        <span className={`badge ${students > seats ? "badge-danger" : "badge-success"}`}>{seats} seats for {students} students</span>
        {arr.blockId && <span className="badge badge-indigo">{view.blocks.find((b) => b.id === arr.blockId)?.title ?? "Date sheet block"}</span>}
        <button type="button" className="btn btn-sm btn-danger ml-auto" onClick={() => void remove()} disabled={busy}><Trash2 size={14} /> Delete</button>
      </header>

      {diff && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>
            The date sheet block now lists different classes.
            {diff.missing.length > 0 && <> Not in this arrangement: {diff.missing.join(", ")}.</>}
            {diff.extra.length > 0 && <> Not in the block: {diff.extra.join(", ")}.</>}
          </span>
        </p>
      )}
      {missingEnrolment.length > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
          No roll range yet for {missingEnrolment.join(", ")}. Add it on the Enrolment tab.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <fieldset className="space-y-1">
          <legend className="label">Classes</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {allClasses.map((c) => {
              const owner = classOwner(c);
              return (
                <label key={c} className={`inline-flex items-center gap-1.5 text-sm ${owner ? "text-slate-400" : "text-slate-700"}`} title={owner ? `Already in "${owner}"` : undefined}>
                  <input
                    type="checkbox"
                    disabled={!!owner || busy}
                    checked={pickedClasses.includes(c)}
                    onChange={(e) => void patch({ classes: e.target.checked ? [...pickedClasses, c] : pickedClasses.filter((x) => x !== c) })}
                  />
                  <span className="h-2.5 w-2.5 rounded-sm border border-slate-400" style={{ background: colors[c] }} aria-hidden />
                  {c}
                </label>
              );
            })}
            {allClasses.length === 0 && <p className="text-sm text-slate-500">Add classes on the Enrolment tab first.</p>}
          </div>
        </fieldset>

        <fieldset className="space-y-1">
          <legend className="label">Rooms, in fill order</legend>
          {view.rooms.length === 0 && <p className="text-sm text-slate-500">Build rooms on the Rooms tab first.</p>}
          {view.rooms.map((r) => {
            const on = pickedRooms.includes(r.id);
            const by = taken.get(r.id);
            const i = pickedRooms.indexOf(r.id);
            return (
              <div key={r.id} className="flex items-center gap-2 text-sm" title={by && !on ? `Used by "${by}" at the same time` : undefined}>
                <label className={`inline-flex flex-1 items-center gap-1.5 ${by && !on ? "text-slate-400" : "text-slate-700"}`}>
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={busy || (!!by && !on)}
                    onChange={(e) => void patch({ roomIds: e.target.checked ? [...pickedRooms, r.id] : pickedRooms.filter((x) => x !== r.id) })}
                  />
                  {on && <span className="w-5 text-xs tabular-nums text-slate-500" title="Fill order">{i + 1}.</span>}
                  {r.name}
                  {by && <span className="text-xs text-red-700">{on ? `also used by "${by}" at the same time` : `used by "${by}"`}</span>}
                </label>
                {on && (
                  <span className="flex gap-0.5">
                    <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move ${r.name} earlier`} disabled={i === 0 || busy} onClick={() => void patch({ roomIds: shift(pickedRooms, i, -1) })}><ArrowUp size={14} /></button>
                    <button type="button" className="btn btn-sm btn-ghost btn-icon" aria-label={`Move ${r.name} later`} disabled={i === pickedRooms.length - 1 || busy} onClick={() => void patch({ roomIds: shift(pickedRooms, i, 1) })}><ArrowDown size={14} /></button>
                  </span>
                )}
              </div>
            );
          })}
        </fieldset>
      </div>

      {!arr.blockId && (
        <fieldset className="space-y-1">
          <legend className="label">Same time as</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {view.arrangements.filter((o) => o.id !== arr.id).map((o) => (
              <label key={o.id} className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={arr.sameTimeAs.includes(o.id)}
                  onChange={(e) => void patch({ sameTimeAs: e.target.checked ? [...arr.sameTimeAs, o.id] : arr.sameTimeAs.filter((x) => x !== o.id) })}
                />
                {o.name}
              </label>
            ))}
            {view.arrangements.length < 2 && <p className="text-sm text-slate-500">No other arrangements.</p>}
          </div>
          <p className="text-xs text-slate-500">Arrangements at the same time cannot share a room.</p>
        </fieldset>
      )}

      <div className="space-y-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-sm" aria-expanded={showOptions} onClick={() => setShowOptions((v) => !v)}>{showOptions ? "Hide options" : "Options"}</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={doGenerate} disabled={busy || patching > 0}><Shuffle size={14} /> Generate</button>
          {draft && <button type="button" className="btn btn-primary btn-sm" onClick={() => void save()} disabled={busy || stale}><Check size={14} /> Save as Rev {nextNumber}</button>}
          {shownRev ? (
            <details className="relative">
              <summary className="btn btn-sm cursor-pointer list-none"><Printer size={14} /> Print Rev {shownRev.number}</summary>
              <div className="absolute left-0 z-20 mt-1 flex min-w-44 flex-col rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {PRINT_KINDS.map((k) => (
                  <a
                    key={k.kind}
                    href={printUrl(examId, arr.id, { ...parsePrintQuery(`kind=${k.kind}`), rev: shownRev.number })}
                    target="_blank"
                    rel="noopener"
                    className="rounded-md px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    {k.label}
                  </a>
                ))}
              </div>
            </details>
          ) : (
            <button type="button" className="btn btn-sm" disabled title="Save the draft first"><Printer size={14} /> Print</button>
          )}
          {!shownRev && shown === "draft" && <span className="text-xs text-slate-500">Save the draft first</span>}
        </div>
        {showOptions && (
          <OptionsForm
            options={options}
            onChange={setOptions}
            classes={arr.classes}
            rooms={rooms}
            pinCount={arr.pins.length}
            keepApart={arr.keepApart}
            onKeepApart={(keepApart) => void onPatch(arr.id, { keepApart })}
            onClearPins={() => changePins([])}
            busy={busy}
          />
        )}

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Revisions">
          {draft && (
            <button type="button" className="chip" aria-pressed={shown === "draft"} onClick={() => setViewing("draft")}>Draft (unsaved)</button>
          )}
          {arr.revisions.map((r) => (
            <span key={r.id} className="inline-flex items-center gap-1">
              <button type="button" className="chip" aria-pressed={shown === r.id} onClick={() => setViewing(r.id)}>
                Rev {r.number}{r.id === arr.currentRevisionId && <span title="Current"> ● current</span>}
              </button>
              {r.id !== arr.currentRevisionId && (
                <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={() => void makeCurrent(r.id, r.number)}>Make current</button>
              )}
            </span>
          ))}
          {!draft && arr.revisions.length === 0 && <span className="text-sm text-slate-500">No revisions yet. Generate one.</span>}
        </div>

        {shown === "draft" && stale && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
            Rooms, rolls or settings changed since this was generated. Generate again.
          </p>
        )}
        {shown === "draft" && draft && !stale && draft.relaxed.length > 0 && (
          <ul className="space-y-1" aria-label="Rules relaxed">
            {draft.relaxed.map((m, i) => (
              <li key={i} className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{m}</li>
            ))}
          </ul>
        )}
        {repeat && base && !(shown === "draft" && stale) && (
          <p className="text-sm text-slate-700">
            Same neighbours as Rev {base.number}: <strong className="tabular-nums">{repeat.pairs}</strong> pairs (<span className="tabular-nums">{repeat.percent}%</span>)
          </p>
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
            onChange={(next) => (shownRev ? editRevision(shownRev.id, next) : editDraft(next))}
            onPinsChange={changePins}
          />
        )}
      </div>
    </article>
  );
}
