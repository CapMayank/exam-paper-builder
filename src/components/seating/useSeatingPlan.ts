"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import { checkArrangement, repeatNeighbours } from "@/lib/seating/checks";
import { generate } from "@/lib/seating/generate";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import type { Assignment, GenOptions, Pin } from "@/lib/seating/types";
import { arrangementRooms, blockDifference, classRanges, inputSignature, lastOptions, normalizeOptions, seatCount, studentCount, takenRooms, toDraft, type Work } from "./arrangements";
import type { SaveStatus } from "./SeatEditor";
import { fillPlacement, initialOptions, newMix, startClassCandidates } from "./wizard";

export type Patch = Partial<Pick<ArrangementView, "name" | "classes" | "roomIds" | "sameTimeAs" | "pins" | "keepApart">>;

/**
 * All the state and actions of one seating plan: ticks (optimistic, sent one after another),
 * options, generate, draft / saved versions, seat-edit autosave and pins.
 */
export function useSeatingPlan({ examId, arr, view, work, onWork, onPatch, onReload }: {
  examId: string;
  arr: ArrangementView;
  view: SeatingView;
  work: Work | undefined;
  onWork: (w: Work) => void;
  onPatch: (arrId: string, patch: Patch) => Promise<boolean>;
  onReload: () => Promise<void>;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [patching, setPatching] = useState(0);
  const [picked, setPicked] = useState<{ classes?: string[]; roomIds?: string[] } | null>(null);
  const inFlight = useRef(0);
  const patchChain = useRef<Promise<void>>(Promise.resolve());
  const [viewing, setViewing] = useState<string | null>(null);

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

  // a plan nobody has touched gets the recommended mixing, spread over all rooms
  const rawOptions = work?.options ?? (arr.revisions.length ? lastOptions(arr) : initialOptions(arr.classes, arr.roomIds));
  const options = normalizeOptions(fillPlacement(rawOptions, arr.classes), arr.classes, arr.roomIds);
  const draft = work?.draft ?? null;
  const current = arr.revisions.find((r) => r.id === arr.currentRevisionId) ?? null;
  const shown = viewing === "draft" && draft ? "draft" : arr.revisions.some((r) => r.id === viewing) ? viewing : draft ? "draft" : (current ?? arr.revisions[arr.revisions.length - 1])?.id ?? null;
  const shownRev = shown && shown !== "draft" ? arr.revisions.find((r) => r.id === shown) ?? null : null;
  const nextNumber = arr.revisions.reduce((m, r) => Math.max(m, r.number), 0) + 1;

  const sigFor = (o: GenOptions, pins: Pin[] = arr.pins) => inputSignature({ classes: arr.classes, ranges, rooms, pins, keepApart: arr.keepApart, options: o });
  const signature = sigFor(options);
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
      toast.info("The unsaved version was discarded because the classes or rooms changed.");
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

  // the preview target and the repeat-neighbour figure
  const previewRooms = shownRev ? shownRev.rooms : rooms;
  const previewSeats = shown === "draft" ? (stale ? undefined : draft?.seats) : shownRev ? (edits?.revId === shownRev.id ? edits.seats : shownRev.seats) : undefined;
  const base = shown === "draft" ? (current ?? arr.revisions[arr.revisions.length - 1] ?? null) : shownRev ? [...arr.revisions].reverse().find((r) => r.number < shownRev.number) ?? null : null;
  const repeat = previewSeats && base ? repeatNeighbours(previewRooms, base.seats, previewSeats, base.rooms) : null;
  const problems = useMemo(
    () => (previewSeats ? checkArrangement({ classes: ranges, rooms: previewRooms, seats: previewSeats, keepApart: arr.keepApart, pins: arr.pins, taken }) : []),
    [previewSeats, ranges, previewRooms, arr.keepApart, arr.pins, taken],
  );

  /**
   * Make a draft. Each run deals the classes' roll runs to the rooms in a new random order (`mix`), so students
   * move between rooms; `shuffle` also makes sure the result differs from what is shown. Returns whether it worked.
   */
  const doGenerate = async (shuffle = false): Promise<boolean> => {
    if (patching) return false;
    if (!rooms.length) {
      toast.error("Pick at least one room first.");
      return false;
    }
    if (!ranges.length) {
      toast.error("None of the picked classes has a roll range yet. Fill the Enrolment tab.");
      return false;
    }
    try {
      let o: GenOptions = { ...options, mix: newMix() };
      let result = generate({ classes: ranges, rooms, options: o, pins: arr.pins, keepApart: arr.keepApart });
      if (shuffle) {
        if (draft && !stale && JSON.stringify(draft.seats) !== JSON.stringify(generate({ classes: ranges, rooms, options, pins: arr.pins, keepApart: arr.keepApart }).seats)) {
          const ok = await confirm({ title: "Replace your changes?", message: "This draft has seats you moved by hand. Shuffling again replaces them.", confirmLabel: "Shuffle again" });
          if (!ok) return false;
        }
        const before = JSON.stringify(previewSeats ?? result.seats);
        let first: { o: GenOptions; r: typeof result } | null = null;
        // a new room mix first (a few tries), then also rotate the start class
        const tries: GenOptions[] = [o, { ...options, mix: newMix() }, { ...options, mix: newMix() }, ...startClassCandidates(arr.classes, options.startClass).map((c) => ({ ...options, startClass: c, mix: newMix() }))];
        for (const tryOptions of tries) {
          const r = generate({ classes: ranges, rooms, options: tryOptions, pins: arr.pins, keepApart: arr.keepApart });
          first ??= { o: tryOptions, r };
          if (JSON.stringify(r.seats) !== before) {
            first = { o: tryOptions, r };
            break;
          }
        }
        if (first) {
          o = first.o;
          result = first.r;
        }
        if (JSON.stringify(result.seats) === before) {
          toast.info("Nothing else to try with these settings");
          return false;
        }
      }
      onWork({ options: o, draft: toDraft(o, result, current?.number ?? arr.revisions[arr.revisions.length - 1]?.number ?? null, sigFor(o)) });
      setViewing("draft");
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not make the seating");
      return false;
    }
  };

  /** Save the draft as the next version. Returns whether it worked. */
  const save = async (): Promise<boolean> => {
    if (!draft || stale) return false;
    let ok = false;
    await run(async () => {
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
      ok = true;
      if (madeCurrent) toast.success(`Saved as version ${rev.number}`);
      else toast.error(`Saved as version ${rev.number}, but couldn't make it the one in use`);
    }, "Could not save this version");
    return ok;
  };

  const makeCurrent = (id: string, n: number) =>
    run(async () => {
      await api(`/api/exams/${examId}/seating/arrangements/${arr.id}/revisions/${id}`, { method: "POST", json: { makeCurrent: true } });
      await onReload();
      toast.success(`Version ${n} is now in use`);
    }, "Could not change the version in use");

  const editable = shownRev ? shownRev.number === arr.revisions.reduce((m, r) => Math.max(m, r.number), 0) || shownRev.id === arr.currentRevisionId : true;
  const seatsUrl = (revId: string) => `/api/exams/${examId}/seating/arrangements/${arr.id}/revisions/${revId}`;

  // saved versions: edits show at once and are PATCHed 600 ms after the last one, one request at a time.
  // A save that fails for a passing reason (no network, server busy) is kept and tried again after 5 s;
  // one the server refuses (4xx) is not retried, since it would fail the same way.
  const flush = (keepalive = false) => {
    timer.current = null;
    chain.current = chain.current.then(async () => {
      const p = pending.current;
      if (!p) return;
      pending.current = null;
      try {
        await api(seatsUrl(p.revId), { method: "PATCH", json: { seats: p.seats }, keepalive });
        if (pending.current) return;
        setSaveStatus({ revId: p.revId, s: "saved" });
        await reloadRef.current();
        if (!pending.current) setEdits(null);
      } catch (e) {
        const status = (e as { status?: number }).status;
        const passing = status === undefined || status >= 500;
        setSaveStatus({ revId: p.revId, s: "error" });
        if (passing && !pending.current) {
          pending.current = p;
          if (!timer.current && !keepalive) timer.current = setTimeout(() => flushRef.current(), 5000);
          toast.error("Could not save the seat change. Trying again in a few seconds…");
        } else {
          toast.error(e instanceof Error ? e.message : "Could not save the seat change");
        }
      }
    });
  };
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  // leaving the wizard: send what is waiting at once; keepalive lets the request finish after the page moves on
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (pending.current) flushRef.current(true);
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
      draftRef.current = { ...d, signature: sigFor(options, pins) };
      onWork({ options, draft: draftRef.current });
    }
    // through the same queue as class and room changes, so the two never cross
    void patch({ pins });
  };

  return {
    examId, arr, view, busy, patching, patch, run, onPatch,
    pickedClasses, pickedRooms, rooms, ranges, taken, diff, seats, students, missingEnrolment, classOwner, allClasses,
    options, setOptions, draft, current, shown, shownRev, setViewing, nextNumber, stale,
    doGenerate, save, makeCurrent, editable, editRevision, editDraft, changePins,
    previewRooms, previewSeats, base, repeat, problems, saveStatus,
    shownOptions: shown === "draft" ? draft?.options : shownRev?.options,
  };
}

export type SeatingPlan = ReturnType<typeof useSeatingPlan>;
