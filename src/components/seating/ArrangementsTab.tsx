"use client";

import { Armchair, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, useToast } from "@/components/ui";
import { api } from "@/lib/client";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import { ArrangementCard } from "./ArrangementCard";
import { assignClassColors } from "./classColors";
import type { Work } from "./arrangements";

/** Arrangements tab: sitting groups with rooms, options, drafts and revisions. */
export function ArrangementsTab({ examId, view, onView, work, onWork }: {
  examId: string;
  view: SeatingView;
  onView: (v: SeatingView) => void;
  work: Record<string, Work>;
  onWork: (arrId: string, w: Work) => void;
}) {
  const toast = useToast();
  const [blockId, setBlockId] = useState("");
  const [busy, setBusy] = useState(false);
  const base = `/api/exams/${examId}/seating`;
  const colors = useMemo(() => assignClassColors(view.classes.map((c) => c.className), [...new Set([...view.classes.map((c) => c.className), ...view.arrangements.flatMap((a) => a.classes)])]), [view]);

  const reload = async () => onView(await api<SeatingView>(base));

  const create = async (body: { name: string; blockId?: string; classes: string[] }) => {
    setBusy(true);
    try {
      await api<ArrangementView>(`${base}/arrangements`, { method: "POST", json: body });
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add the arrangement");
    } finally {
      setBusy(false);
    }
  };
  const fromBlock = () => {
    const b = view.blocks.find((x) => x.id === blockId);
    if (!b) return;
    void create({ name: b.title, blockId: b.id, classes: b.classes }).then(() => setBlockId(""));
  };
  const blank = () => {
    let n = view.arrangements.length + 1;
    while (view.arrangements.some((a) => a.name === `Arrangement ${n}`)) n++;
    void create({ name: `Arrangement ${n}`, classes: [] });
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

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="label">New from a date sheet block</span>
          <select className="input h-9 px-2 py-1 text-sm" value={blockId} onChange={(e) => setBlockId(e.target.value)}>
            <option value="">Pick a block</option>
            {view.blocks.map((b) => <option key={b.id} value={b.id}>{b.title} ({b.classes.join(", ") || "no classes"})</option>)}
          </select>
        </label>
        <button type="button" className="btn btn-primary btn-sm" disabled={!blockId || busy} onClick={fromBlock}><Plus size={14} /> New from block</button>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={blank}><Plus size={14} /> New blank</button>
      </div>

      {view.arrangements.length === 0 ? (
        <EmptyState icon={Armchair} title="No arrangements yet" description="Make one from a date sheet block, or start blank and pick the classes yourself." />
      ) : (
        view.arrangements.map((a) => (
          <ArrangementCard
            key={a.id}
            examId={examId}
            arr={a}
            view={view}
            work={work[a.id]}
            onWork={(w) => onWork(a.id, w)}
            colors={colors}
            onPatch={patch}
            onReload={reload}
            onDeleted={reload}
          />
        ))
      )}
    </div>
  );
}
