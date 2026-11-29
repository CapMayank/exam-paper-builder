import { describe, expect, it } from "vitest";
import type { CustomLibraryEntry } from "@/lib/customActivities";
import { customDefaultConfig } from "@/lib/kindergarten/customActivity";
import { entriesForLibrary, entryToSnapshot, withoutMissing } from "./customLibrary";

const entry = (id: string, name: string, subject: string): CustomLibraryEntry => ({ id, name, subject, text: name, config: customDefaultConfig(), marks: 2 });
const list = [entry("ca-1", "Letter boxes", "English"), entry("ca-2", "अक्षर लिखो", "Hindi"), entry("ca-3", "Colour fun", "Rhymes & Activities")];

describe("custom activities in the library", () => {
  it("entriesForLibrary keeps the worksheet's subject", () => {
    expect(entriesForLibrary(list, { subject: "English", showAll: false, query: "" }).map((e) => e.id)).toEqual(["ca-1", "ca-3"]);
    expect(entriesForLibrary(list, { subject: "English", showAll: true, query: "" })).toHaveLength(3);
    expect(entriesForLibrary(list, { subject: "English", showAll: false, query: "अक्षर" }).map((e) => e.id)).toEqual(["ca-2"]);
  });

  it("entryToSnapshot normalizes and stamps libraryId", () => {
    const e = { ...entry("ca-9", "x", "English"), config: { instruction: "x", perRow: 2, cells: [{ blocks: [{ kind: "NOPE" }, { kind: "BOX", count: 1 }] }] } } as unknown as CustomLibraryEntry;
    const snap = entryToSnapshot(e);
    expect(snap.type).toBe("KDG_CUSTOM");
    const config = JSON.parse(snap.options[0]);
    expect(config.libraryId).toBe("ca-9");
    expect(config.cells[0].blocks.map((b: { kind: string }) => b.kind)).toEqual(["BOX"]);
  });

  it("entryToSnapshot falls back to the config's instruction, then the name", () => {
    const e = { ...entry("ca-1", "Letter boxes", "English"), text: "" };
    expect(entryToSnapshot(e).text).toBe("Look and write.");
    expect(entryToSnapshot({ ...e, config: { ...e.config, instruction: "" } }).text).toBe("Letter boxes");
  });

  it("withoutMissing forgets an entry the server no longer has", () => {
    expect(withoutMissing(list, "ca-2", Object.assign(new Error("gone"), { status: 404 })).map((e) => e.id)).toEqual(["ca-1", "ca-3"]);
    expect(withoutMissing(list, "ca-2", Object.assign(new Error("no"), { status: 403 }))).toBe(list);
    expect(withoutMissing(list, "ca-2", new Error("offline"))).toBe(list);
  });
});
