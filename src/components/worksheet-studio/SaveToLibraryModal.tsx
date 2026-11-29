"use client";

import { useState } from "react";
import { ErrorBanner, Field, Modal } from "@/components/ui";
import { KG_SUBJECTS } from "@/lib/constants";

export type LibraryDetails = { name: string; subject: string; className?: string };

/** Name, subject and class of a custom activity in the library: for saving one, or changing an entry's details. */
export function SaveToLibraryModal({
  title,
  initial,
  submitLabel,
  onSubmit,
  onClose,
}: {
  title: string;
  initial: LibraryDetails;
  submitLabel: string;
  onSubmit: (d: LibraryDetails) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial.name);
  const [subject, setSubject] = useState(initial.subject);
  const [className, setClassName] = useState(initial.className ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subjects: string[] = KG_SUBJECTS.includes(initial.subject as (typeof KG_SUBJECTS)[number]) || !initial.subject ? [...KG_SUBJECTS] : [initial.subject, ...KG_SUBJECTS];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim(), subject, className: className.trim() });
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="ca-library" className="btn btn-primary" disabled={busy || !name.trim()}>
            {submitLabel}
          </button>
        </>
      }
    >
      <form id="ca-library" onSubmit={submit} className="space-y-3">
        <ErrorBanner message={error} />
        <p className="text-xs text-slate-500">Every teacher of the school can add it from the activity library. Worksheets that already use it keep their own copy.</p>
        <Field label="Name">
          <input className="input" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Subject">
          <select className="input" value={subject} onChange={(e) => setSubject(e.target.value)}>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Class (optional)">
          <input className="input" maxLength={40} placeholder="e.g. LKG" value={className} onChange={(e) => setClassName(e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
