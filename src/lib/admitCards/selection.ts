import type { Student } from "./students";

/** Rolls inside the inclusive range; ends in either order, null = open side, both null = nothing. */
export function rollsInRange(students: Student[], from: number | null, to: number | null): Set<number> {
  if (from === null && to === null) return new Set();
  let lo = from ?? -Infinity;
  let hi = to ?? Infinity;
  if (from !== null && to !== null && from > to) [lo, hi] = [to, from];
  return new Set(students.filter((s) => s.roll >= lo && s.roll <= hi).map((s) => s.roll));
}

export function matchesSearch(student: Student, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !q || student.name.toLowerCase().includes(q) || String(student.roll).includes(q);
}

export function selectedStudents(students: Student[], ticked: Set<number>): Student[] {
  return students.filter((s) => ticked.has(s.roll));
}
