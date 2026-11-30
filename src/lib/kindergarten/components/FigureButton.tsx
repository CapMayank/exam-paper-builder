"use client";

/** Draw a picture in Figure Studio, or reopen one drawn there, for a custom activity's own-picture piece. */
import { useState } from "react";
import dynamic from "next/dynamic";
import { PenTool } from "lucide-react";
import { imageUrl, uploadImage } from "@/lib/client";

// the studio is large and browser-only: load it when a teacher first opens it
const FigureStudio = dynamic(
  () => import("@/components/figure-studio").then((m) => m.FigureStudio),
  { ssr: false },
);

/** Uploads a figure drawn in Figure Studio and returns its URL. The drawing itself rides inside the PNG. */
export async function saveFigure(
  png: Blob,
  upload: (b: Blob) => Promise<string> = uploadImage,
): Promise<string> {
  return imageUrl(await upload(png));
}

/**
 * Saves a finished drawing, then closes the studio. The studio covers the page, so closing it only after the
 * upload means the teacher can't change the activity meanwhile and have that change overwritten by the save.
 * A failed upload keeps the old picture and shows why.
 */
export async function finishFigure(
  png: Blob,
  {
    upload = uploadImage,
    onSaved,
    close,
    setError,
  }: { upload?: (b: Blob) => Promise<string>; onSaved: (url: string) => void; close: () => void; setError: (e: string | null) => void },
): Promise<void> {
  setError(null);
  let url: string;
  try {
    url = await saveFigure(png, upload);
  } catch (e) {
    close();
    setError(`Could not save the figure: ${(e as Error).message}`);
    return;
  }
  onSaved(url);
  close();
}

/** "Draw in Figure Studio", or "Edit figure" once the block has a picture; reopens with the drawing still editable. */
export function FigureButton({
  url,
  onSaved,
  compact,
}: {
  url?: string;
  onSaved: (url: string) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // spans only: on the page it sits inside a printed line of pieces
  return (
    <span className="inline-block">
      <button
        type="button"
        onClick={(e) => {
          // on the page it sits inside the picture's own click-to-change area
          e.stopPropagation();
          setOpen(true);
        }}
        className={`flex items-center gap-1.5 rounded-lg border bg-white font-semibold hover:border-indigo-500 ${
          compact
            ? "border-indigo-300 px-2 py-1 text-[11px] text-indigo-700 shadow-sm"
            : "h-11 border-slate-300 px-2.5 text-xs text-slate-700"
        }`}
      >
        <PenTool size={14} />
        {url ? "Edit figure" : "Draw in Figure Studio"}
      </button>
      {error && (
        <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span>
      )}
      {open && (
        <FigureStudio
          initialImageUrl={url || null}
          onCancel={() => setOpen(false)}
          onDone={(png) => finishFigure(png, { onSaved, close: () => setOpen(false), setError })}
        />
      )}
    </span>
  );
}
