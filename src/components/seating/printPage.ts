import type { Table } from "@/lib/seating/types";
import { tableBounds } from "./roomEdit";

export type PrintKind = "class" | "room" | "layout" | "absentee";
export const PRINT_KINDS: { kind: PrintKind; label: string }[] = [
  { kind: "class", label: "Class-wise list" },
  { kind: "room", label: "Room-wise list" },
  { kind: "layout", label: "Seating layout" },
  { kind: "absentee", label: "Absentee sheet" },
];

export type PrintQuery = { kind: PrintKind; rev: number | null; colour: boolean; doorBoard: boolean; invigilator: boolean; title: string };

const isKind = (k: string | null): k is PrintKind => k === "class" || k === "room" || k === "layout" || k === "absentee";

/** Reads `?kind=&rev=&colour=&doorBoard=&invigilator=&title=`. Flags are on unless "0"; rev null = the current revision. */
export function parsePrintQuery(search: string): PrintQuery {
  const q = new URLSearchParams(search);
  const kind = q.get("kind");
  const rev = Number(q.get("rev"));
  const on = (k: string) => q.get(k) !== "0";
  return {
    kind: isKind(kind) ? kind : "class",
    rev: Number.isInteger(rev) && rev > 0 ? rev : null,
    colour: on("colour"),
    doorBoard: on("doorBoard"),
    invigilator: on("invigilator"),
    title: (q.get("title") ?? "").trim(),
  };
}

export function printQueryString(p: PrintQuery): string {
  const q = new URLSearchParams({ kind: p.kind });
  if (p.rev !== null) q.set("rev", String(p.rev));
  q.set("colour", p.colour ? "1" : "0");
  q.set("doorBoard", p.doorBoard ? "1" : "0");
  q.set("invigilator", p.invigilator ? "1" : "0");
  if (p.title) q.set("title", p.title);
  return q.toString();
}

export const printUrl = (examId: string, arrangementId: string, p: PrintQuery) =>
  `/exams/${examId}/seating/print/${arrangementId}?${printQueryString(p)}`;

/** A room wider than tall (by its tables' bounding box) prints on a landscape page. */
export function orientationFor(tables: Table[]): "portrait" | "landscape" {
  if (!tables.length) return "portrait";
  const b = tableBounds(tables);
  return b.maxX - b.minX > b.maxY - b.minY ? "landscape" : "portrait";
}

/** "2026-12-04" -> "04-12-2026". */
export const printedOn = (isoDate: string) => isoDate.split("-").reverse().join("-");

export type PrintHeader = { exam: string; arrangement: string; title: string | null; printed: string };

export function headerText(i: { examName: string; arrangementName: string; revision: number; title: string; today: string }): PrintHeader {
  return {
    exam: i.examName,
    arrangement: `${i.arrangementName} · Rev ${i.revision}`,
    title: i.title.trim() || null,
    printed: `Printed ${printedOn(i.today)}`,
  };
}

/** One short label per class for black-and-white seats: A, B, ... Z, AA. Follows the given order. */
export function classCodes(classNames: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  classNames.forEach((c, i) => {
    out[c] = i < 26 ? String.fromCharCode(65 + i) : `${String.fromCharCode(65 + Math.floor(i / 26) - 1)}${String.fromCharCode(65 + (i % 26))}`;
  });
  return out;
}
