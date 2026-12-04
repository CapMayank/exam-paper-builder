import type { ReactNode } from "react";

/** One 297 x 210 mm sheet per page, each a 2x2 grid of cards; null slots stay empty. */
export function AdmitSheets({ pages }: { pages: (ReactNode | null)[][] }) {
  return (
    <>
      <style>{"@page { size: A4 landscape; margin: 0 } @media print { html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .admit-sheet { box-shadow: none !important; margin: 0 !important; break-inside: avoid; } }"}</style>
      {pages.map((slots, p) => (
        <div key={p}>
        <p className="no-print mx-auto mb-2 w-[297mm] text-xl font-semibold text-slate-500">
          Page {p + 1} of {pages.length}
        </p>
        <section
          className="admit-sheet relative mx-auto mb-6 grid h-[209.5mm] w-[297mm] grid-cols-2 grid-rows-2 overflow-hidden bg-white shadow-lg"
          style={p < pages.length - 1 ? { breakAfter: "page" } : undefined}
        >
          {slots.map((card, i) => (
            <div key={i} className="overflow-hidden">
              {card}
            </div>
          ))}
          <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-full border-l border-dashed border-slate-300" />
          <span aria-hidden className="pointer-events-none absolute left-0 top-1/2 w-full border-t border-dashed border-slate-300" />
        </section>
        </div>
      ))}
    </>
  );
}
