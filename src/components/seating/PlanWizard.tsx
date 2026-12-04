"use client";

import { ArrowLeft, ArrowRight, Check, Shuffle } from "lucide-react";
import { useState } from "react";
import type { ArrangementView, SeatingView } from "@/lib/seating/server";
import type { Work } from "./arrangements";
import { StepCheck } from "./StepCheck";
import { StepClasses } from "./StepClasses";
import { StepMixing } from "./StepMixing";
import { StepPrint } from "./StepPrint";
import { StepRooms } from "./StepRooms";
import { useSeatingPlan, type Patch } from "./useSeatingPlan";
import { nextBlocker, reachableStep, STEPS, type Step } from "./wizard";

/** One seating plan as five steps: classes, rooms, mixing, check, print. */
export function PlanWizard({ examId, arr, view, work, onWork, colors, onPatch, onReload, onBack }: {
  examId: string;
  arr: ArrangementView;
  view: SeatingView;
  work: Work | undefined;
  onWork: (w: Work) => void;
  colors: Record<string, string>;
  onPatch: (arrId: string, patch: Patch) => Promise<boolean>;
  onReload: () => Promise<void>;
  onBack: () => void;
}) {
  const plan = useSeatingPlan({ examId, arr, view, work, onWork, onPatch, onReload });
  // a plan with a saved or unsaved version opens on the check step
  const [step, setStep] = useState<Step>(arr.revisions.length > 0 || work?.draft ? 4 : 1);
  const reach = reachableStep({ classes: plan.pickedClasses.length, rooms: plan.pickedRooms.length, hasSeats: !!plan.draft || arr.revisions.length > 0, hasSavedVersion: arr.revisions.length > 0 });
  const blocker =
    nextBlocker(step, { classes: plan.pickedClasses.length, rooms: plan.pickedRooms.length }) ??
    (step === 4 && plan.draft && plan.stale ? "Shuffle again first" : null) ??
    (step === 4 && !plan.draft && arr.revisions.length === 0 ? "Nothing made yet" : null) ??
    (plan.patching > 0 || plan.busy ? "Saving…" : null);

  const next = async () => {
    if (step === 3) {
      // keep seats already made (and any hand edits) unless something changed since
      if (plan.draft && !plan.stale) return setStep(4);
      if (await plan.doGenerate()) setStep(4);
    } else if (step === 4) {
      if (plan.draft && !(await plan.save())) return;
      setStep(5);
    } else if (step < 5) setStep((step + 1) as Step);
  };

  return (
    <div className="space-y-5">
      <button type="button" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900" onClick={onBack}>
        <ArrowLeft size={14} /> Back to all seating plans
      </button>
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 className="font-display text-xl font-semibold text-slate-900">{arr.name}</h2>
        {arr.blockId && <span className="badge badge-indigo">{view.blocks.find((b) => b.id === arr.blockId)?.title ?? "Date sheet slot"}</span>}
      </div>

      <ol className="flex flex-wrap gap-2" aria-label="Steps">
        {STEPS.map((label, i) => {
          const n = (i + 1) as Step;
          const ok = n <= reach;
          return (
            <li key={label}>
              <button
                type="button"
                disabled={!ok}
                aria-current={step === n ? "step" : undefined}
                onClick={() => setStep(n)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${step === n ? "border-indigo-600 bg-indigo-600 text-white" : ok ? "border-slate-300 bg-white text-slate-800 hover:border-indigo-400" : "border-slate-200 bg-slate-50 text-slate-400"}`}
              >
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${step === n ? "bg-white/20" : "bg-slate-100 text-slate-600"}`}>{n < step && ok ? <Check size={12} /> : n}</span>
                {label}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="card">
        {step === 1 && <StepClasses plan={plan} colors={colors} />}
        {step === 2 && <StepRooms plan={plan} />}
        {step === 3 && <StepMixing plan={plan} colors={colors} />}
        {step === 4 && <StepCheck plan={plan} colors={colors} />}
        {step === 5 && <StepPrint plan={plan} />}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn" disabled={step === 1} onClick={() => setStep((step - 1) as Step)}><ArrowLeft size={14} /> Back</button>
        {step < 5 && (
          <button type="button" className="btn btn-primary" disabled={!!blocker} onClick={() => void next()}>
            {step === 3 ? <><Shuffle size={14} /> Make the seating</> : step === 4 && plan.draft ? <>Save and continue <ArrowRight size={14} /></> : <>Next <ArrowRight size={14} /></>}
          </button>
        )}
        {step < 5 && blocker && <span className="text-sm text-slate-500" role="status">{blocker}</span>}
      </div>
    </div>
  );
}
