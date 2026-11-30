import React from "react";
import { decadeLead, gridOrder, gridShape, type GridDirection } from "../gridPlacement";
import type { NumberGridCell } from "../types";

/** Largest box: room for a child to write a two-digit number, small enough that a 1–100 grid leaves room for other activities. */
const CELL_MAX_MM = 12;

interface MathSquareGridProps {
  cells: NumberGridCell[];
  columns?: number;
  /** COLUMN counts down each column; ROW (the default, for older grids) counts across. */
  direction?: GridDirection;
  className?: string;
  /** Wraps each number box (the studio makes it tap-to-blank); left out, boxes print as they are. */
  wrapCell?: (box: React.ReactElement<{ className?: string; children?: React.ReactNode }>, cellIndex: number) => React.ReactNode;
}

export function MathSquareGrid({ cells = [], columns = 10, direction = "ROW", className = "", wrapCell }: MathSquareGridProps) {
  const lead = direction === "COLUMN" ? decadeLead(cells) : 0;
  const { columns: colCount, rows: rowCount } = gridShape(cells.length, columns, direction, lead);
  const slots = gridOrder(cells.length, columns, direction, lead);

  return (
    <div className={`my-3 ${className}`}>
      {/* boxes are square, so they are capped at a writing size: with few columns, full-width boxes would be huge */}
      <div
        className="mx-auto grid max-w-full rounded-md border-2 border-slate-900 bg-white"
        style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`, width: `min(100%, ${colCount * CELL_MAX_MM}mm)` }}
      >
        {slots.map((cellIndex, pos) => {
          const cell = cellIndex === null ? undefined : cells[cellIndex];
          const isRightEdge = (pos + 1) % colCount === 0;
          const isBottomEdge = Math.floor(pos / colCount) === rowCount - 1;
          const box = (
            <div
              key={pos}
              className={`flex aspect-square items-center justify-center p-1 text-center text-base font-bold sm:p-2 sm:text-lg ${
                !isRightEdge ? "border-r border-slate-900" : ""
              } ${!isBottomEdge ? "border-b border-slate-900" : ""} ${!cell || cell.isBlank ? "bg-slate-50/50" : "bg-white font-black text-slate-950"}`}
            >
              {!cell || cell.isBlank ? (
                <span className="select-none font-mono text-xs text-slate-300">&nbsp;</span>
              ) : (
                <span className="leading-none">{cell.value}</span>
              )}
            </div>
          );
          return wrapCell && cell && cellIndex !== null ? <React.Fragment key={pos}>{wrapCell(box, cellIndex)}</React.Fragment> : box;
        })}
      </div>
    </div>
  );
}
