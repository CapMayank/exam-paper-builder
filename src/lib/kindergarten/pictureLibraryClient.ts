import { api } from "@/lib/client";
import type { LibraryPicture } from "@/lib/pictureLibrary";
import { readRecentUploads } from "./recentUploads";

export type SchoolPicture = LibraryPicture & { uploadedById: string | null };

const MIGRATED_KEY = "kg-recent-uploads-filed";

export const fetchSchoolPictures = () => api<SchoolPicture[]>("/api/pictures");

/** Files a freshly uploaded picture in the school library (the server names and sorts it). */
export const fileSchoolPicture = (url: string, fileName: string, subject = "") =>
  api<SchoolPicture>("/api/pictures", { method: "POST", json: { url, fileName, subject } });

export const markPictureUsed = (id: string) => api(`/api/pictures/${id}`, { method: "PATCH", json: { used: true } });
export const renameSchoolPicture = (id: string, name: string) => api<SchoolPicture>(`/api/pictures/${id}`, { method: "PATCH", json: { name } });
export const removeSchoolPicture = (id: string) => api(`/api/pictures/${id}`, { method: "DELETE" });

/**
 * Pictures uploaded before the library existed were only listed in this browser: file them once, oldest first so
 * the newest stays in front. Returns whether anything was sent.
 */
export async function fileBrowserRecentsOnce(): Promise<boolean> {
  try {
    if (localStorage.getItem(MIGRATED_KEY)) return false;
    const recents = readRecentUploads().reverse();
    for (const r of recents) await fileSchoolPicture(r.url, r.name).catch(() => {});
    localStorage.setItem(MIGRATED_KEY, "1");
    return recents.length > 0;
  } catch {
    return false;
  }
}
