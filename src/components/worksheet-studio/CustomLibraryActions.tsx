"use client";

import { useState } from "react";
import { BookmarkPlus, RefreshCw } from "lucide-react";
import { normalizeCustomConfig, validateCustomConfig } from "@/lib/kindergarten/customActivity";
import { SaveToLibraryModal } from "./SaveToLibraryModal";
import type { Activity } from "./types";
import type { CustomLibrary } from "./useCustomLibrary";
import type { Draft } from "./useActivityDrafts";

/**
 * A custom activity's library buttons: "Save to library", and "Update library entry" when it was added from
 * an entry this teacher may change ("Save as new" when that entry is gone).
 */
export function CustomLibraryActions({
  activity,
  draft,
  library,
  subject,
  className,
  onEdit,
  announce,
}: {
  activity: Activity;
  draft: Draft;
  library: CustomLibrary;
  subject: string;
  className: string;
  onEdit: (patch: Partial<Draft>) => void;
  announce: (text: string) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const config = normalizeCustomConfig(draft.config);
  const text = draft.text.trim() || config.instruction;
  const marks = activity.section.marksEach;
  const entry = library.find(config.libraryId);
  const canUpdate = !!entry && library.mayChange(entry);
  const invalid = !validateCustomConfig(config).valid;

  async function update() {
    if (!entry) return;
    setBusy(true);
    setError(null);
    try {
      const { libraryId: _id, ...rest } = config;
      void _id;
      await library.update(entry.id, { text, config: rest, marks });
      announce(`“${entry.name}” updated in the library`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {canUpdate && (
          <button type="button" className="btn btn-sm" disabled={busy || invalid} onClick={() => void update()} title="Replace the library's copy with this one">
            <RefreshCw size={13} /> Update library entry
          </button>
        )}
        <button type="button" className="btn btn-sm" disabled={invalid} onClick={() => setSaving(true)}>
          <BookmarkPlus size={13} /> {config.libraryId && !entry ? "Save as new" : "Save to library"}
        </button>
      </div>
      {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
      {saving && (
        <SaveToLibraryModal
          title="Save to the activity library"
          submitLabel="Save"
          initial={{ name: text.slice(0, 80), subject, className }}
          onClose={() => setSaving(false)}
          onSubmit={async (d) => {
            const { libraryId: _old, ...rest } = config;
            void _old;
            const created = await library.save({ ...d, text, config: rest, marks });
            // this copy now belongs to the new entry, so "Update library entry" finds it
            onEdit({ config: { ...rest, libraryId: created.id } });
            announce(`“${created.name}” saved to the library`);
          }}
        />
      )}
    </div>
  );
}
