import { strFromU8, unzipSync } from "fflate";

export type Cell = string | number | null;

const NOT_XLSX = "Not an Excel .xlsx file";

function decodeXml(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e: string) => {
    switch (e) {
      case "amp":
        return "&";
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "quot":
        return '"';
      case "apos":
        return "'";
    }
    const code = e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return String.fromCodePoint(code);
  });
}

function attr(attrs: string, name: string): string | null {
  const m = new RegExp(String.raw`(?:^|\s)${name}\s*=\s*(?:"([^"]*)"|'([^']*)')`).exec(attrs);
  return m ? decodeXml(m[1] ?? m[2] ?? "") : null;
}

/** Concatenated text of every <t> element inside `xml`. */
function textOf(xml: string): string {
  let out = "";
  for (const m of xml.matchAll(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g)) {
    out += decodeXml(m[1] ?? "");
  }
  return out;
}

function colIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function resolveTarget(target: string): string {
  if (target.startsWith("/")) return target.slice(1);
  return `xl/${target}`;
}

export function readFirstSheet(bytes: Uint8Array): Cell[][] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new Error(NOT_XLSX);
  }
  const workbook = files["xl/workbook.xml"];
  if (!workbook) throw new Error(NOT_XLSX);

  const sheetTag = /<sheet\b([^>]*?)\/?>/.exec(strFromU8(workbook));
  const rid = sheetTag ? /\sr:id\s*=\s*"([^"]*)"/.exec(sheetTag[1]!)?.[1] : undefined;
  const relsFile = files["xl/_rels/workbook.xml.rels"];
  if (!rid || !relsFile) throw new Error(NOT_XLSX);

  let target: string | null = null;
  for (const m of strFromU8(relsFile).matchAll(/<Relationship\b([^>]*?)\/?>/g)) {
    if (attr(m[1]!, "Id") === rid) {
      target = attr(m[1]!, "Target");
      break;
    }
  }
  const sheet = target ? files[resolveTarget(target)] : undefined;
  if (!sheet) throw new Error(NOT_XLSX);

  const shared: string[] = [];
  const sstFile = files["xl/sharedStrings.xml"];
  if (sstFile) {
    for (const m of strFromU8(sstFile).matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)) {
      shared.push(textOf(m[1] ?? ""));
    }
  }

  const rows: Cell[][] = [];
  const sheetXml = strFromU8(sheet);
  let seq = 0;
  for (const rm of sheetXml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rAttr = attr(rm[1]!, "r");
    const rowIdx = rAttr ? parseInt(rAttr, 10) - 1 : seq;
    seq = rowIdx + 1;
    const row: Cell[] = [];
    let nextCol = 0;
    for (const cm of (rm[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1]!;
      const body = cm[2] ?? "";
      const ref = attr(attrs, "r");
      const col = ref ? colIndex(/^[A-Za-z]+/.exec(ref)?.[0] ?? "A") : nextCol;
      nextCol = col + 1;
      const type = attr(attrs, "t");
      let value: Cell = null;
      if (type === "inlineStr") {
        value = textOf(body);
      } else {
        const v = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1];
        if (v !== undefined) {
          const raw = decodeXml(v);
          if (type === "s") value = shared[parseInt(raw, 10)] ?? null;
          else if (type === "str" || type === "e") value = raw;
          else {
            const n = Number(raw);
            value = raw.trim() === "" || Number.isNaN(n) ? raw : n;
          }
        }
      }
      while (row.length < col) row.push(null);
      row[col] = value;
    }
    while (rows.length < rowIdx) rows.push([]);
    rows[rowIdx] = row;
  }
  return rows;
}
