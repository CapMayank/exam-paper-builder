"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { canManage, type CustomLibraryEntry } from "@/lib/customActivities";
import { withoutMissing } from "./customLibrary";

export type EntryFields = { name: string; subject: string; className?: string; text: string; config: unknown; marks: number };

/** The school's saved custom activities, and who is signed in (to know which ones they may change). */
export function useCustomLibrary() {
  const [entries, setEntries] = useState<CustomLibraryEntry[]>([]);
  const [me, setMe] = useState<{ id: string; role: string } | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([api<CustomLibraryEntry[]>("/api/custom-activities"), api<{ id: string; role?: string }>("/api/me")])
      .then(([list, who]) => {
        if (!live) return;
        setEntries(list);
        setMe({ id: who.id, role: who.role ?? "TEACHER" });
      })
      .catch(() => {}); // the built-in activities still work without the library
    return () => {
      live = false;
    };
  }, []);

  const mayChange = (e: CustomLibraryEntry) => !!me && canManage(e, me);
  const find = (id?: string) => (id ? entries.find((e) => e.id === id) : undefined);

  async function save(fields: EntryFields) {
    const created = await api<CustomLibraryEntry>("/api/custom-activities", { method: "POST", json: fields });
    setEntries((list) => [created, ...list]);
    return created;
  }

  async function update(id: string, fields: Partial<EntryFields>) {
    const next = await api<CustomLibraryEntry>(`/api/custom-activities/${id}`, { method: "PATCH", json: fields }).catch((err) => {
      // deleted elsewhere: forget it, so the worksheet copy offers "Save as new" instead
      setEntries((list) => withoutMissing(list, id, err));
      throw err;
    });
    setEntries((list) => list.map((e) => (e.id === id ? next : e)));
    return next;
  }

  async function remove(id: string) {
    await api(`/api/custom-activities/${id}`, { method: "DELETE" }).catch((err) => {
      setEntries((list) => withoutMissing(list, id, err));
      throw err;
    });
    setEntries((list) => list.filter((e) => e.id !== id));
  }

  return { entries, mayChange, find, save, update, remove };
}

export type CustomLibrary = ReturnType<typeof useCustomLibrary>;
