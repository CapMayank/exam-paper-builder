import type { CustomLibraryEntry } from "@/lib/customActivities";
import { normalizeCustomConfig } from "@/lib/kindergarten/customActivity";
import { subjectCategory } from "@/lib/kindergarten/library";
import type { ActivitySnapshot } from "./templates";

/**
 * Saved custom activities the library lists, by the same rule as the built-in ones: the worksheet's own
 * subject and fun & drawing; everything with "show all" or a search (which matches name or instruction).
 */
export function entriesForLibrary(entries: CustomLibraryEntry[], opts: { subject?: string | null; showAll: boolean; query: string }): CustomLibraryEntry[] {
  const q = opts.query.trim().toLowerCase();
  if (q) return entries.filter((e) => `${e.name} ${e.text}`.toLowerCase().includes(q));
  if (opts.showAll) return entries;
  const own = subjectCategory(opts.subject);
  return entries.filter((e) => {
    const c = subjectCategory(e.subject);
    return c === own || c === "general";
  });
}

/** The activity a library entry adds: a copy of its settings, remembering which entry it came from. */
export function entryToSnapshot(e: CustomLibraryEntry): ActivitySnapshot & { type: "KDG_CUSTOM"; options: [string] } {
  const config = { ...normalizeCustomConfig(e.config), libraryId: e.id };
  return { type: "KDG_CUSTOM", text: e.text.trim() || config.instruction || e.name, options: [JSON.stringify(config)], marks: e.marks };
}

/** The list without `id` when the server answered that it no longer has it (deleted elsewhere); otherwise unchanged. */
export function withoutMissing(entries: CustomLibraryEntry[], id: string, err: unknown): CustomLibraryEntry[] {
  return (err as { status?: number })?.status === 404 ? entries.filter((e) => e.id !== id) : entries;
}
