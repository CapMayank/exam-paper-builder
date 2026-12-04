"use client";

import { Armchair, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, useConfirm, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import { assignClassColors } from "./classColors";
import type { Work } from "./arrangements";
import { PlanList } from "./PlanList";
import { PlanWizard } from "./PlanWizard";

/** Arrangements tab ("Seating plans"): the list of plans, and a step-by-step wizard for the one opened. */
export function ArrangementsTab({ examId, view, onView, work, onWork }: {
  examId: string;
  view: SeatingView;
  onView: (v: SeatingView) => void;
  work: Record<string, Work>;
  onWork: (arrId: string, w: Work) => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [blockId, setBlockId] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/api/exams/${examId}/seating`;
  const colors = useMemo(() => assignClassColors(view.classes.map((c) => c.className), [...new Set([...view.classes.map((c) => c.className), ...view.arrangements.flatMap((a) => a.classes)])]), [view]);

  const reload = async () => onView(await api<SeatingView>(base));

  const defaultName = () => {
    let n = view.arrangements.length + 1;
    while (view.arrangements.some((a) => a.name === `Seating plan ${n}`)) n++;
    return `Seating plan ${n}`;
  };
  const startNew = () => {
    setName(defaultName());
    setBlockId("");
    setCreating(true);
  };
  const create = async () => {
    const b = view.blocks.find((x) => x.id === blockId);
    const finalName = name.trim() || b?.title || defaultName();
    setBusy(true);
    try {
      const made = await api<ArrangementView>(`${base}/arrangements`, { method: "POST", json: b ? { name: finalName, blockId: b.id, classes: b.classes } : { name: finalName, classes: [] } });
      await reload();
      setCreating(false);
      setOpenId(made.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add the seating plan");
    } finally {
      setBusy(false);
    }
  };
  const remove = async (a: ArrangementView) => {
    if (!(await confirm({ title: `Delete "${a.name}"?`, message: "Its saved versions are deleted too. The classes become free for another seating plan.", confirmLabel: "Delete", tone: "danger" }))) return;
    setBusy(true);
    try {
      await api(`${base}/arrangements/${a.id}`, { method: "DELETE" });
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete the seating plan");
    } finally {
      setBusy(false);
    }
  };

  const patch = async (arrId: string, p: Record<string, unknown>) => {
    try {
      await api<ArrangementView>(`${base}/arrangements/${arrId}`, { method: "PATCH", json: p });
      await reload();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save the change");
      return false;
    }
  };

  const open = view.arrangements.find((a) => a.id === openId);
  if (open) {
    return (
      <PlanWizard
        key={open.id}
        examId={examId}
        arr={open}
        view={view}
        work={work[open.id]}
        onWork={(w) => onWork(open.id, w)}
        colors={colors}
        onPatch={patch}
        onReload={reload}
        onBack={() => setOpenId(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={startNew}><Plus size={14} /> New seating plan</button>
      </div>

      {creating && (
        <form
          className="card flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label className="block">
            <span className="label">Name</span>
            <input className="input h-9 px-2 py-1" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </label>
          <label className="block">
            <span className="label">Start from a date sheet slot (optional)</span>
            <select className="input h-9 px-2 py-1 text-sm" value={blockId} onChange={(e) => { setBlockId(e.target.value); const b = view.blocks.find((x) => x.id === e.target.value); if (b) setName(b.title); }}>
              <option value="">No, I will pick the classes</option>
              {view.blocks.map((b) => <option key={b.id} value={b.id}>{b.title} ({b.classes.join(", ") || "no classes"})</option>)}
            </select>
          </label>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Start</button>
          <button type="button" className="btn btn-sm" disabled={busy} onClick={() => setCreating(false)}>Cancel</button>
        </form>
      )}

      {view.arrangements.length === 0 ? (
        <EmptyState icon={Armchair} title="No seating plans yet" description="Make one from a date sheet slot, or start a new one and pick the classes yourself." />
      ) : (
        <PlanList view={view} colors={colors} busy={busy} onOpen={(a) => setOpenId(a.id)} onDelete={(a) => void remove(a)} />
      )}
    </div>
  );
}
