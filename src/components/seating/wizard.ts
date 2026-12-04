import { checkArrangement } from "@/lib/seating/checks";
import { defaultOptions } from "@/lib/seating/generate";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import type { ClassPlacement, Corner, GenOptions, Problem, RollOrder, Walk } from "@/lib/seating/types";
import { classRanges, resizeQueues, takenRooms } from "./arrangements";

export type Lanes = 2 | 3 | 4;
export const STEPS = ["Classes", "Rooms", "Mixing", "Check", "Print"] as const;
export type Step = 1 | 2 | 3 | 4 | 5;

/** The mixing cards that make sense for this many classes: never more lanes than classes, but 2 is always offered. */
export const availablePresets = (classCount: number): Lanes[] => (classCount >= 4 ? [2, 3, 4] : classCount === 3 ? [2, 3] : [2]);

/** Three classes on a bench mix best; with fewer classes use all of them. */
export const recommendedPreset = (classCount: number): Lanes => (classCount >= 3 ? 3 : 2);

export const PRESET_TITLES: Record<Lanes, string> = {
  2: "Two classes take turns",
  3: "Three classes on every bench",
  4: "Four classes on every bench",
};

/** Whether every class (except those limited to certain rooms) is spread over all rooms. */
export function isSpread(options: GenOptions, classes: string[]): boolean {
  const free = classes.filter((c) => options.placement[c]?.mode !== "onlyRooms");
  return free.length > 0 && free.every((c) => options.placement[c]?.mode === "spread");
}

/** Mixing card and spread box -> the same GenOptions the "More choices" form writes. Classes limited to certain rooms are left alone. */
export function applyMixing(options: GenOptions, classes: string[], m: { lanes?: Lanes; spread?: boolean }): GenOptions {
  let next = options;
  if (m.lanes && m.lanes !== options.lanes) {
    next = { ...next, lanes: m.lanes, pairing: next.pairing === "auto" ? "auto" : resizeQueues(next.pairing.length ? next.pairing : [], m.lanes) };
  }
  if (m.spread !== undefined) {
    const placement: Record<string, ClassPlacement> = { ...next.placement };
    for (const c of classes) {
      const p = placement[c] ?? { mode: "inOrder" as const, roomIds: [] };
      if (p.mode !== "onlyRooms") placement[c] = { ...p, mode: m.spread ? "spread" : "inOrder" };
    }
    next = { ...next, placement };
  }
  return next;
}

/** Options of a plan nobody has touched: the recommended card, spread over all rooms. */
export function initialOptions(classes: string[], roomIds: string[]): GenOptions {
  const base = defaultOptions(classes, roomIds);
  return applyMixing({ ...base, lanes: recommendedPreset(classes.length) }, classes, { spread: true });
}

/** A class with no placement yet (just ticked) is spread, unless the others are not. */
export function fillPlacement(options: GenOptions, classes: string[]): GenOptions {
  const missing = classes.filter((c) => !options.placement[c]);
  if (!missing.length) return options;
  const known = classes.filter((c) => options.placement[c]);
  const spread = known.length === 0 || known.every((c) => options.placement[c].mode === "spread");
  const placement = { ...options.placement };
  for (const c of missing) placement[c] = { mode: spread ? "spread" : "inOrder", roomIds: [] };
  return { ...options, placement };
}

/** "More choices" words: how roll numbers run through a room. */
export const WALK_TEXT: Record<Walk, string> = {
  col: "Down each column",
  colSnake: "Down and up, column by column",
  row: "Along each row",
  rowSnake: "Along and back, row by row",
  table: "Table by table",
};
export const cornerText = (c: Corner): string =>
  ({ frontLeft: "front left (near the board)", frontRight: "front right (near the board)", backLeft: "back left", backRight: "back right" })[c];
export const isDefaultOrder = (o: RollOrder) => o.walk === "col" && o.corner === "frontLeft" && !o.descending;
export const orderText = (o: RollOrder): string =>
  `${WALK_TEXT[o.walk]}, from the ${cornerText(o.corner).replace(/ \(.*\)/, "")}, ${o.descending ? "highest roll first" : "lowest roll first"}`;

/** "More choices": what to do with the students of a class left over when the others have run out. */
export const LEFTOVERS: { id: GenOptions["leftover"]; title: string; hint: string }[] = [
  { id: "onePerTable", title: "One to a table", hint: "The extra students never share a table with their own class." },
  { id: "gapSeat", title: "Leave a seat between them", hint: "They may share a table, with an empty seat in between." },
  { id: "allowSame", title: "Let them sit side by side", hint: "Only when there is no other way to seat everyone." },
];

/** A fresh seed for the cross-room shuffle (GenOptions.mix). */
export const newMix = (): number => Math.floor(Math.random() * 2 ** 31);

/** Start classes to try for "Shuffle again": every class after the current one, wrapping round, current last. */
export function startClassCandidates(classes: string[], current: string | null): (string | null)[] {
  if (classes.length < 2) return [null];
  const i = current ? classes.indexOf(current) : -1;
  const order = i < 0 ? classes : [...classes.slice(i + 1), ...classes.slice(0, i + 1)];
  return order;
}

/** Errors that stop a printout (warnings do not). */
export const blocking = (problems: Problem[]) => problems.filter((p) => p.level === "error");

export type PlanStatus = { text: string; tone: "idle" | "ok" | "bad" };

/** The one-line status on the plan list. */
export function planStatus(arr: ArrangementView, view: SeatingView): PlanStatus {
  if (arr.revisions.length === 0) return { text: "Not made yet", tone: "idle" };
  const rev = arr.revisions.find((r) => r.id === arr.currentRevisionId);
  if (!rev) return { text: `Version ${Math.max(...arr.revisions.map((r) => r.number))} saved · not in use yet`, tone: "idle" };
  const problems = checkArrangement({ classes: classRanges(arr, view.classes), rooms: rev.rooms, seats: rev.seats, keepApart: arr.keepApart, pins: arr.pins, taken: takenRooms(arr, view) });
  return blocking(problems).length ? { text: "Has problems", tone: "bad" } : { text: `Version ${rev.number} in use · ready to print`, tone: "ok" };
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** "144 seats for 124 students. Enough room." or how many seats are short. */
export function capacityText(seats: number, students: number, roomCount: number): { ok: boolean; text: string } {
  if (roomCount === 0) return { ok: false, text: "Pick at least one room." };
  if (seats >= students) return { ok: true, text: `${seats} seats for ${students} ${plural(students, "student", "students")}. Enough room.` };
  const short = students - seats;
  return { ok: false, text: `${short} ${plural(short, "seat", "seats")} short. Add a room or build one on the Rooms tab.` };
}

/** Which steps can be opened: each step needs the ones before it. */
export function reachableStep(i: { classes: number; rooms: number; hasSeats: boolean; hasSavedVersion: boolean }): Step {
  if (i.classes === 0) return 1;
  if (i.rooms === 0) return 2;
  if (!i.hasSeats) return 3;
  return i.hasSavedVersion ? 5 : 4;
}

/** Plain reason the Next button is off, or null. */
export function nextBlocker(step: Step, i: { classes: number; rooms: number }): string | null {
  if (step === 1 && i.classes === 0) return "Pick at least one class";
  if (step === 2 && i.rooms === 0) return "Pick at least one room";
  return null;
}

/** "47 pairs sit together again from version 1". */
export const repeatText = (pairs: number, from: number) => `${pairs} ${plural(pairs, "pair sits", "pairs sit")} together again from version ${from}`;
