import type { Cell } from "./xlsx";

export type Student = {
  row: number;
  roll: number;
  enrol: string;
  name: string;
  father: string;
  classValue: string;
  dob: string;
  photoKeys: string[];
};
export type RowIssue = { row: number; problem: "NO_ROLL" | "NO_NAME" | "NO_DOB" };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const text = (c: Cell | undefined) => (c === null || c === undefined ? "" : String(c).trim());
const pad2 = (n: number) => String(n).padStart(2, "0");

function formatDob(c: Cell | undefined): string {
  if (typeof c === "number" && Number.isFinite(c)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(c) * 86400000);
    return `${pad2(d.getUTCDate())}-${pad2(d.getUTCMonth() + 1)}-${d.getUTCFullYear()}`;
  }
  return text(c);
}

function photoKeys(path: string, dsc: string): string[] {
  const keys: string[] = [];
  const file = path.split(/[\\/]/).pop() ?? "";
  const base = file.replace(/\.[^.]*$/, "").trim().toLowerCase();
  if (base) keys.push(base);
  if (/^\d+$/.test(dsc)) keys.push(`dsc${dsc.padStart(5, "0")}`);
  return [...new Set(keys)];
}

export function parseStudents(rows: Cell[][]): {
  students: Student[];
  classValues: string[];
  rowIssues: RowIssue[];
} {
  const header = rows[0] ?? [];
  const col = new Map<string, number>();
  header.forEach((h, i) => {
    const k = norm(text(h));
    if (k && !col.has(k)) col.set(k, i);
  });
  const required: [string, string][] = [
    ["roll", "Roll"], ["enrol", "Enrol"], ["studentn", "StudentN"],
    ["fathern", "FatherN"], ["class", "Class"], ["dob", "DOB"],
  ];
  const missing = required.filter(([k]) => !col.has(k)).map(([, label]) => label);
  if (missing.length) throw new Error(`Missing column(s): ${missing.join(", ")}`);

  const at = (r: Cell[], key: string): Cell | undefined => {
    const i = col.get(key);
    return i === undefined ? undefined : r[i];
  };
  const pathKey = col.has("picturepath") ? "picturepath" : "";

  const students: Student[] = [];
  const rowIssues: RowIssue[] = [];
  const classValues: string[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] ?? [];
    const rowNo = i + 1;
    const roll = text(at(r, "roll"));
    const name = text(at(r, "studentn"));
    const father = text(at(r, "fathern"));
    const classValue = text(at(r, "class"));
    const enrol = text(at(r, "enrol"));
    const dob = formatDob(at(r, "dob"));
    const dsc = text(at(r, "dscno"));
    const path = pathKey ? text(at(r, pathKey)) : "";

    if (![roll, name, father, classValue, enrol, dob, dsc, path].some(Boolean)) continue;

    const rollNum = /^\d+$/.test(roll) ? Number(roll) : /^\d+\.0+$/.test(roll) ? Number(roll) : NaN;
    if (!Number.isFinite(rollNum)) {
      rowIssues.push({ row: rowNo, problem: "NO_ROLL" });
      continue;
    }
    if (!name) rowIssues.push({ row: rowNo, problem: "NO_NAME" });
    if (!dob) rowIssues.push({ row: rowNo, problem: "NO_DOB" });
    if (classValue && !classValues.includes(classValue)) classValues.push(classValue);
    students.push({
      row: rowNo, roll: rollNum, enrol, name, father, classValue, dob,
      photoKeys: photoKeys(path, dsc),
    });
  }
  students.sort((a, b) => a.roll - b.roll);
  return { students, classValues, rowIssues };
}
