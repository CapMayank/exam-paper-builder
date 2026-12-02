/**
 * The school's picture library: every picture a teacher uploads to a worksheet is kept here so any teacher can
 * reuse it. Each picture gets a name, one category from a fixed KG-friendly list and a few search tags, chosen
 * by the AI when it is on, or from the file name when it is not. Shared by the API and the picker.
 */

export const PICTURE_CATEGORIES = [
  "Animals",
  "Birds & insects",
  "Fruits & vegetables",
  "Food",
  "Vehicles",
  "Nature & weather",
  "People & body",
  "Home & things",
  "School",
  "Shapes & numbers",
  "Letters & words",
  "Festivals",
  "Other",
] as const;
export type PictureCategory = (typeof PICTURE_CATEGORIES)[number];
export const OTHER_CATEGORY: PictureCategory = "Other";

export interface LibraryPicture {
  id: string;
  url: string;
  name: string;
  category: string;
  tags: string[];
  subject: string;
  uploadedByName: string;
}

export interface PictureLabel {
  name: string;
  category: PictureCategory;
  tags: string[];
}

const MAX_TAGS = 8;
const capitalise = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "red_apple-01.png" → "Red apple 01"; camera or random names (IMG_2026…, uuids) → "Picture". */
export function nameFromFilename(file: string): string {
  const base = file.replace(/\.[^/.]+$/, "").trim();
  if (!base || /^(img|dsc|pxl|screenshot|photo|image)[\s_-]?\d/i.test(base) || /^[0-9a-f]{8}-[0-9a-f-]{20,}$/i.test(base)) return "Picture";
  const words = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  return capitalise(words.toLowerCase()) || "Picture";
}

/** Makes whatever the AI answered safe to store: a known category, a short name, a few unique lowercase tags. */
export function normalizeLabel(raw: unknown, fallbackName: string): PictureLabel {
  const r = (raw && typeof raw === "object" ? raw : {}) as { name?: unknown; category?: unknown; tags?: unknown };
  const name = typeof r.name === "string" && r.name.trim() ? capitalise(r.name.trim().replace(/\s+/g, " ").slice(0, 60)) : fallbackName;
  const wanted = typeof r.category === "string" ? r.category.trim().toLowerCase() : "";
  const category = PICTURE_CATEGORIES.find((c) => c.toLowerCase() === wanted) ?? OTHER_CATEGORY;
  const tags = Array.isArray(r.tags)
    ? [...new Set(r.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim().toLowerCase().slice(0, 30)).filter(Boolean))].slice(0, MAX_TAGS)
    : [];
  return { name, category, tags };
}

/** Pictures matching the search words (name, tags, category, subject or uploader) within a category ("all" = any). */
export function filterPictures<T extends LibraryPicture>(pictures: T[], query: string, category: string): T[] {
  const q = query.trim().toLowerCase();
  return pictures.filter((p) => {
    if (category !== "all" && p.category !== category) return false;
    if (!q) return true;
    return [p.name, p.category, p.subject, p.uploadedByName, ...p.tags].some((s) => s.toLowerCase().includes(q));
  });
}

/** Tags are stored as one comma-separated string. */
export const tagsToString = (tags: string[]) => tags.join(",");
export const tagsFromString = (s: string) => s.split(",").map((t) => t.trim()).filter(Boolean);
