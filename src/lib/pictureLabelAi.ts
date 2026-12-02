import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { callGeminiApi } from "@/lib/gemini";
import { normalizeLabel, PICTURE_CATEGORIES, type PictureLabel } from "@/lib/pictureLibrary";
import { UPLOAD_DIR } from "@/lib/uploads";

const MIME_BY_EXT: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

const SYSTEM = `You file pictures for a kindergarten teachers' picture library.
Look at the picture and answer JSON only: {"name": string, "category": string, "tags": string[]}.
- name: what it shows in 1-4 plain words a child would know (e.g. "Ice cream cone", "Red apple", "Clock face").
- category: exactly one of ${PICTURE_CATEGORIES.map((c) => `"${c}"`).join(", ")}.
- tags: 3-6 lowercase search words (synonyms, colour, what it is used for in a worksheet).`;

/**
 * Asks the AI what an uploaded picture shows. Returns null when the AI is off, the file is not a photo the AI can
 * read (SVG, GIF) or anything fails: the picture is then filed by its file name instead.
 */
export async function labelPictureWithAi(url: string, fallbackName: string, apiKey?: string | null): Promise<PictureLabel | null> {
  const file = url.match(/^\/api\/uploads\/([\w-]+\.(\w+))$/);
  const mimeType = file && MIME_BY_EXT[file[2].toLowerCase()];
  if (!file || !mimeType) return null;
  try {
    const data = (await readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, file[1]))).toString("base64");
    const res = await callGeminiApi<unknown>([{ inlineData: { mimeType, data } }, { text: "File this picture." }], SYSTEM, { json: true, apiKey });
    if (!res.success || res.isMock) return null;
    return normalizeLabel(res.data, fallbackName);
  } catch {
    return null;
  }
}
