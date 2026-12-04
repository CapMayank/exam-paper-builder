import type { ClassRange, Problem, Roll } from "./types";

export const MAX_RANGE = 2000;

const DIGITS = /^\d+$/;

/** Order rolls by length then lexically, so 10-digit rolls never touch Number. */
export function compareRoll(a: Roll, b: Roll): number {
  if (a.length !== b.length) return a.length - b.length;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** How many rolls from..to spans (0 when reversed). BigInt-safe. */
function rangeSize(c: ClassRange): bigint {
  const n = BigInt(c.to) - BigInt(c.from) + BigInt(1);
  return n > BigInt(0) ? n : BigInt(0);
}

/** Every roll of a class: from..to, minus excluded, plus extra; sorted, no duplicates. */
export function expandClass(c: ClassRange): Roll[] {
  const out = new Set<Roll>();
  const width = c.from.length;
  const end = BigInt(c.to);
  for (let n = BigInt(c.from); n <= end; n += BigInt(1)) out.add(n.toString().padStart(width, "0"));
  for (const x of c.excluded) out.delete(x);
  for (const x of c.extra) out.add(x);
  return [...out].sort(compareRoll);
}

export function validateEnrolment(cs: ClassRange[]): Problem[] {
  const problems: Problem[] = [];
  const err = (code: string, message: string, rolls?: Roll[]) => problems.push({ level: "error", code, message, ...(rolls ? { rolls } : {}) });

  const usable: ClassRange[] = [];
  for (const c of cs) {
    const all = [c.from, c.to, ...c.excluded, ...c.extra];
    if (all.some((r) => !DIGITS.test(r))) {
      err("NOT_DIGITS", `${c.className}: roll numbers must be digits only.`);
      continue;
    }
    if (c.from.length !== c.to.length) continue; // reported as LENGTH_MISMATCH below
    if (BigInt(c.from) > BigInt(c.to)) {
      err("FROM_AFTER_TO", `${c.className}: the first roll (${c.from}) is after the last roll (${c.to}).`);
      continue;
    }
    if (rangeSize(c) > BigInt(MAX_RANGE)) {
      err("RANGE_TOO_BIG", `${c.className}: the range ${c.from} to ${c.to} has more than ${MAX_RANGE} rolls.`);
      continue;
    }
    usable.push(c);
  }

  // Roll length must be the same everywhere (within a class and across classes).
  const wellFormed = cs.filter((c) => [c.from, c.to, ...c.excluded, ...c.extra].every((r) => DIGITS.test(r)));
  const lengthsOf = (c: ClassRange) => new Set([c.from, c.to, ...c.extra].map((r) => r.length));
  const allLengths = new Set<number>();
  for (const c of wellFormed) for (const l of lengthsOf(c)) allLengths.add(l);
  if (allLengths.size > 1) {
    const names = wellFormed.filter((c) => lengthsOf(c).size > 1).map((c) => c.className);
    const byLen = new Map<number, string[]>();
    for (const c of wellFormed) for (const l of lengthsOf(c)) byLen.set(l, [...(byLen.get(l) ?? []), c.className]);
    const detail = [...byLen].map(([l, n]) => `${l} digits: ${[...new Set(n)].join(", ")}`).join("; ");
    err("LENGTH_MISMATCH", `Roll numbers have different lengths (${detail}).${names.length ? ` Check ${names.join(", ")}.` : ""}`);
  }

  // Overlaps between classes (only classes that expanded cleanly, same length).
  const seen = new Map<Roll, string>();
  const reported = new Set<string>();
  for (const c of usable) {
    if (lengthsOf(c).size > 1) continue;
    for (const r of expandClass(c)) {
      const prev = seen.get(r);
      if (prev === undefined) seen.set(r, c.className);
      else if (prev !== c.className) {
        const key = `${prev}\u0000${c.className}`;
        if (!reported.has(key)) {
          reported.add(key);
          err("OVERLAP", `${prev} and ${c.className} share roll numbers (for example ${r}).`, [r]);
        }
      }
    }
  }
  return problems;
}

/** Roll -> class name. First class wins if rolls overlap. */
export function rollClassMap(cs: ClassRange[]): Map<Roll, string> {
  const m = new Map<Roll, string>();
  for (const c of cs) for (const r of expandClass(c)) if (!m.has(r)) m.set(r, c.className);
  return m;
}
