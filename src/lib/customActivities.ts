/**
 * Custom activities saved to the school's activity library. Stored as PresetOverride rows of this kind,
 * like worksheet templates. Adding one to a worksheet copies it, so editing an entry never changes a
 * worksheet that already used it. No server imports here: the studio uses these too.
 */
import { z } from "zod";
import { normalizeCustomConfig, validateCustomConfig, type CustomActivityConfig } from "./kindergarten/customActivity";

export const CUSTOM_ACTIVITY_KIND = "CUSTOM_ACTIVITY";

export type CustomLibraryEntry = {
  id: string;
  name: string;
  subject: string;
  className?: string;
  text: string;
  config: CustomActivityConfig;
  marks: number;
  createdById?: string;
  createdByName?: string;
};

export type StoredCustomEntry = Omit<CustomLibraryEntry, "id" | "createdById" | "createdByName">;

/** Checks and tidies an entry sent by a teacher; throws with a plain message when it can't be saved. */
export function cleanEntry(input: { name: string; subject: string; className?: string; text: string; config: unknown; marks: number }): StoredCustomEntry {
  const name = input.name.trim().slice(0, 80);
  if (!name) throw new Error("Give the activity a name");
  const check = validateCustomConfig(input.config);
  if (!check.valid) throw new Error(check.error);
  // the entry is the original; a libraryId only means something on a worksheet copy
  const { libraryId: _drop, ...config } = normalizeCustomConfig(input.config);
  void _drop;
  const className = input.className?.trim();
  const marks = Math.round(input.marks || 0);
  return {
    name,
    subject: input.subject.trim(),
    ...(className ? { className } : {}),
    text: input.text.trim().slice(0, 500),
    config,
    marks: marks === 0 ? 2 : Math.min(20, Math.max(1, marks)),
  };
}

export function canManage(entry: { createdById?: string }, user: { id: string; role: string }): boolean {
  return entry.createdById === user.id || user.role === "ADMIN" || user.role === "SUPER_ADMIN";
}

/** What the library API accepts when saving or changing an entry. */
export const customEntrySchema = z.object({
  name: z.string().max(200),
  subject: z.string().max(80),
  className: z.string().max(40).optional(),
  text: z.string().max(500),
  config: z.unknown(),
  marks: z.number().int().min(0).max(50),
});
