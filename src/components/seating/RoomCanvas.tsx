"use client";

import { useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { SEAT_H, SEAT_W, seatPoint, usableSeats } from "@/lib/seating/geometry";
import { rollLabels } from "@/lib/seating/labels";
import type { Room, SeatRef, Table } from "@/lib/seating/types";
import { canvasBox, seatIndexAt, snap, tableBounds, tableSize, type Box } from "./roomEdit";

export type SeatLook = {
  /** Text shown when `roll` is not given. */
  label: string;
  color: string;
  outline?: "red" | "pin" | "focus";
  /** Hover text, e.g. the full roll. */
  title?: string;
  /** Full roll: the canvas shows its shortest suffix (3+ digits) that is unique among the rolls seated in this room. */
  roll?: string;
};

export type RoomCanvasProps = {
  tables: Table[];
  boardSide: Room["boardSide"];
  doorSide: string | null;
  /** Look of a seat that is in use. null means an empty seat. */
  seatFill?: (s: SeatRef) => SeatLook | null;
  /** view: look only (seats clickable via onSeatPointer); free: tables draggable, a click on a seat of the selected table calls onSeatPointer. */
  mode: "view" | "free";
  /** Free mode: called with the new table list while a table is dragged. */
  onChange?: (tables: Table[]) => void;
  onSeatPointer?: (s: SeatRef, e: ReactPointerEvent) => void;
  /** Walk path: seats in order, drawn as a line through the seats. A list of lists draws one faint arrowed path per lane, with step numbers. */
  path?: SeatRef[] | SeatRef[][];
  selectedId?: string | null;
  /** free mode: a table was pressed (on pointer down, before any drag). */
  onTableClick?: (id: string, e: ReactPointerEvent<SVGGElement>) => void;
  /** free mode: click on empty floor, in room coordinates. */
  onCanvasPoint?: (pt: { x: number; y: number }) => void;
  /** free mode: keyboard on a focused table: Enter/Space selects, arrows nudge by 10 px, Delete removes. */
  onTableKey?: (id: string, key: "select" | "left" | "right" | "up" | "down" | "delete") => void;
  className?: string;
  /** Show every roll in full (prints) instead of its shortest unique suffix. Long rolls wrap onto two lines. */
  fullRoll?: boolean;
};

const WALL = 24;
const INSET = 4;
const OUTLINE = { red: "#dc2626", pin: "#4338ca", focus: "#f59e0b" } as const;

type Drag = { id: string; dx: number; dy: number; box: Box; wasSelected: boolean; moved: boolean; at: { x: number; y: number }; cx: number; cy: number };

/** The room as an SVG: walls, board, door, tables with their seats. Shared by the editor and the prints. */
export function RoomCanvas(props: RoomCanvasProps) {
  const { tables, boardSide, doorSide, seatFill, mode, onChange, onSeatPointer, path, selectedId, onTableClick, onCanvasPoint, onTableKey, className, fullRoll } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [frozen, setFrozen] = useState<Box | null>(null);
  const gridId = useId();
  const free = mode === "free";
  const box = frozen ?? canvasBox(tables, free);

  const toRoom = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const b = tableBounds(tables);
  const has = tables.length > 0;
  const wall = has
    ? { x: b.minX - WALL, y: b.minY - WALL, w: b.maxX - b.minX + WALL * 2, h: b.maxY - b.minY + WALL * 2 }
    : { x: 0, y: 0, w: 240, h: 120 };

  const startDrag = (t: Table, e: ReactPointerEvent<SVGGElement>) => {
    onTableClick?.(t.id, e);
    const p = toRoom(e);
    if (!p || !onChange) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id: t.id, dx: p.x - t.x, dy: p.y - t.y, box: canvasBox(tables, true), wasSelected: t.id === selectedId, moved: false, at: p, cx: e.clientX, cy: e.clientY };
    setFrozen(dragRef.current.box);
    e.stopPropagation();
  };
  const moveDrag = (e: ReactPointerEvent<SVGGElement>) => {
    const d = dragRef.current;
    const p = toRoom(e);
    if (!d || !p || !onChange) return;
    const t = tables.find((x) => x.id === d.id);
    if (!t) return;
    const { w, h } = tableSize(t);
    const nx = Math.min(Math.max(0, snap(p.x - d.dx)), Math.max(0, snap(d.box.x + d.box.w - w - WALL)));
    const ny = Math.min(Math.max(0, snap(p.y - d.dy)), Math.max(0, snap(d.box.y + d.box.h - h - WALL)));
    if (nx !== t.x || ny !== t.y) {
      d.moved = true;
      onChange(tables.map((x) => (x.id === d.id ? { ...x, x: nx, y: ny } : x)));
    }
  };
  const endDrag = (e: ReactPointerEvent<SVGGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    // a plain click on a seat of an already selected table blocks or unblocks it
    const t = tables.find((x) => x.id === d.id);
    const far = Math.hypot(e.clientX - d.cx, e.clientY - d.cy) >= 4;
    if (t && !d.moved && !far && d.wasSelected && e.type === "pointerup" && onSeatPointer) onSeatPointer(`${t.id}:${seatIndexAt(t, d.at)}`, e);
    setFrozen(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  // seat labels: shortest roll suffix that is unique among the rolls seated in this room
  const looks = new Map<SeatRef, SeatLook>();
  if (seatFill) {
    for (const t of tables) {
      for (const i of usableSeats(t)) {
        const look = seatFill(`${t.id}:${i}`);
        if (look) looks.set(`${t.id}:${i}`, look);
      }
    }
  }
  const short = rollLabels([...looks.values()].flatMap((l) => (l.roll ? [l.roll] : [])));
  const textOf = (l: SeatLook) => (l.roll ? (fullRoll ? l.roll : short.get(l.roll) ?? l.roll) : l.label);

  const seatsClickable = !!onSeatPointer && mode === "view";

  // board: a bar straddling the wall at the middle of its side; door: a gap marker 85% along its side
  const horizontal = boardSide === "top" || boardSide === "bottom";
  const along = horizontal ? wall.w : wall.h;
  const bw = Math.max(120, Math.min(along * 0.4, 320));
  const boardRect = horizontal
    ? { x: wall.x + (wall.w - bw) / 2, y: (boardSide === "top" ? wall.y : wall.y + wall.h) - 5, w: bw, h: 10 }
    : { x: (boardSide === "left" ? wall.x : wall.x + wall.w) - 5, y: wall.y + (wall.h - bw) / 2, w: 10, h: bw };
  const boardText =
    boardSide === "top" ? { x: wall.x + wall.w / 2, y: wall.y - 12, r: 0 }
    : boardSide === "bottom" ? { x: wall.x + wall.w / 2, y: wall.y + wall.h + 20, r: 0 }
    : boardSide === "left" ? { x: wall.x - 12, y: wall.y + wall.h / 2, r: -90 }
    : { x: wall.x + wall.w + 20, y: wall.y + wall.h / 2, r: 90 };

  const door = (() => {
    if (doorSide !== "top" && doorSide !== "bottom" && doorSide !== "left" && doorSide !== "right") return null;
    const dl = 44;
    if (doorSide === "top" || doorSide === "bottom") {
      const y = doorSide === "top" ? wall.y : wall.y + wall.h;
      return { rect: { x: wall.x + wall.w * 0.85 - dl / 2, y: y - 4, w: dl, h: 8 }, text: { x: wall.x + wall.w * 0.85, y: doorSide === "top" ? y - 10 : y + 18, r: 0 } };
    }
    const x = doorSide === "left" ? wall.x : wall.x + wall.w;
    return { rect: { x: x - 4, y: wall.y + wall.h * 0.85 - dl / 2, w: 8, h: dl }, text: { x: doorSide === "left" ? x - 10 : x + 18, y: wall.y + wall.h * 0.85, r: doorSide === "left" ? -90 : 90 } };
  })();

  const pointOf = (ref: SeatRef) => {
    const i = ref.lastIndexOf(":");
    const t = tables.find((x) => x.id === ref.slice(0, i));
    return t ? seatPoint(t, Number(ref.slice(i + 1))) : null;
  };
  const lanes: SeatRef[][] = !path?.length ? [] : Array.isArray(path[0]) ? (path as SeatRef[][]) : [path as SeatRef[]];
  const arrowed = !!path?.length && Array.isArray(path[0]);
  const lanePoints = lanes.map((l) => l.map(pointOf).filter((p): p is { x: number; y: number } => !!p));
  const arrowId = `${gridId}-arrow`;

  return (
    <svg
      ref={svgRef}
      role="img"
      aria-label="Room layout"
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      className={`block w-full select-none ${free ? "touch-none" : ""} ${className ?? ""}`}
      style={{ aspectRatio: `${box.w} / ${box.h}`, maxHeight: "70vh" }}
      onPointerDown={(e) => {
        if (!onCanvasPoint || e.target !== e.currentTarget) return;
        const p = toRoom(e);
        if (p) onCanvasPoint(p);
      }}
    >
      {free && (
        <>
          <defs>
            <pattern id={gridId} width={50} height={50} patternUnits="userSpaceOnUse">
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#e2e8f0" strokeWidth={1} />
            </pattern>
          </defs>
          <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={`url(#${gridId})`} pointerEvents="none" />
        </>
      )}
      <rect x={wall.x} y={wall.y} width={wall.w} height={wall.h} rx={6} fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="6 4" pointerEvents="none" />
      <rect x={boardRect.x} y={boardRect.y} width={boardRect.w} height={boardRect.h} rx={2} fill="#334155" pointerEvents="none" />
      <text x={boardText.x} y={boardText.y} transform={boardText.r ? `rotate(${boardText.r} ${boardText.x} ${boardText.y})` : undefined} textAnchor="middle" fontSize={11} fontWeight={600} letterSpacing={1} fill="#475569" pointerEvents="none">
        BOARD
      </text>
      {door && (
        <>
          <rect x={door.rect.x} y={door.rect.y} width={door.rect.w} height={door.rect.h} rx={2} fill="#f59e0b" pointerEvents="none" />
          <text x={door.text.x} y={door.text.y} transform={door.text.r ? `rotate(${door.text.r} ${door.text.x} ${door.text.y})` : undefined} textAnchor="middle" fontSize={10} fontWeight={600} fill="#b45309" pointerEvents="none">
            DOOR
          </text>
        </>
      )}

      {tables.map((t) => {
        const { w, h } = tableSize(t);
        const used = new Set(usableSeats(t));
        const selected = t.id === selectedId;
        const interactive = free;
        return (
          <g
            key={t.id}
            data-table={t.id}
            {...(free && onTableKey
              ? {
                  tabIndex: 0,
                  role: "button",
                  "aria-label": `Table ${t.id}, ${t.seats} ${t.seats === 1 ? "seat" : "seats"}`,
                  onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
                    if (e.target !== e.currentTarget) return;
                    const k = e.key === "Enter" || e.key === " " ? "select" : e.key === "ArrowLeft" ? "left" : e.key === "ArrowRight" ? "right" : e.key === "ArrowUp" ? "up" : e.key === "ArrowDown" ? "down" : e.key === "Delete" || e.key === "Backspace" ? "delete" : null;
                    if (!k) return;
                    e.preventDefault();
                    onTableKey(t.id, k);
                  },
                }
              : {})}
            style={{ cursor: free ? "grab" : undefined }}
            onPointerDown={free ? (e) => startDrag(t, e) : undefined}
            onPointerMove={free ? moveDrag : undefined}
            onPointerUp={free ? endDrag : undefined}
            onPointerCancel={free ? endDrag : undefined}
          >
            <rect x={t.x} y={t.y} width={w} height={h} rx={6} fill="#fff" stroke={selected ? "#4f46e5" : "#94a3b8"} strokeWidth={selected ? 3 : 1.5} />
            {Array.from({ length: t.seats }, (_, i) => {
              const ref: SeatRef = `${t.id}:${i}`;
              const c = seatPoint(t, i);
              const blocked = t.blocked.includes(i);
              const isUsed = used.has(i);
              const look = isUsed ? looks.get(ref) ?? null : null;
              const text = look ? textOf(look) : "";
              const fill = blocked ? "#e2e8f0" : !isUsed ? "#f8fafc" : look ? look.color : "#e0e7ff";
              const stroke = look?.outline ? OUTLINE[look.outline] : blocked ? "#94a3b8" : isUsed ? "#6366f1" : "#cbd5e1";
              const x = c.x - SEAT_W / 2 + INSET;
              const y = c.y - SEAT_H / 2 + INSET;
              const sw = SEAT_W - INSET * 2;
              const sh = SEAT_H - INSET * 2;
              return (
                <g
                  key={i}
                  data-seat={ref}
                  style={{ cursor: seatsClickable ? "pointer" : undefined }}
                  onPointerDown={seatsClickable ? (e) => { e.stopPropagation(); onSeatPointer?.(ref, e); } : undefined}
                >
                  {look?.title && <title>{look.title}</title>}
                  <rect x={x} y={y} width={sw} height={sh} rx={4} fill={fill} stroke={stroke} strokeWidth={look?.outline ? 2.5 : 1.25} strokeDasharray={!isUsed && !blocked ? "3 3" : undefined} />
                  {blocked && (
                    <path d={`M ${x + 6} ${y + 6} L ${x + sw - 6} ${y + sh - 6} M ${x + sw - 6} ${y + 6} L ${x + 6} ${y + sh - 6}`} stroke="#64748b" strokeWidth={2} strokeLinecap="round" />
                  )}
                  {look && text.length > 6 ? (
                    // a long roll (e.g. 7720701001) on two lines: 77207 / 01001
                    <text x={c.x} y={c.y} textAnchor="middle" fontSize={8.5} fontWeight={600} fill="#0f172a" pointerEvents="none">
                      <tspan x={c.x} dy={-1.5}>{text.slice(0, Math.ceil(text.length / 2))}</tspan>
                      <tspan x={c.x} dy={9.5}>{text.slice(Math.ceil(text.length / 2))}</tspan>
                    </text>
                  ) : look && (
                    <text x={c.x} y={c.y} textAnchor="middle" dominantBaseline="central" fontSize={text.length <= 4 ? 9 : text.length === 5 ? 7.5 : 6.5} fontWeight={600} fill="#0f172a" pointerEvents="none">
                      {text}
                    </text>
                  )}
                </g>
              );
            })}
            {interactive && <rect x={t.x} y={t.y} width={w} height={h} fill="transparent" />}
          </g>
        );
      })}

      {arrowed && (
        <defs>
          <marker id={arrowId} viewBox="0 0 8 8" refX={6} refY={4} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M 0 0 L 8 4 L 0 8 z" fill="#0f766e" />
          </marker>
        </defs>
      )}
      {lanePoints.map((pts, li) =>
        pts.length > 1 && !arrowed ? (
          <polyline key={li} points={pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#0f766e" strokeWidth={2} strokeDasharray="5 4" strokeLinejoin="round" pointerEvents="none" />
        ) : arrowed ? (
          <g key={li} pointerEvents="none" opacity={0.55}>
            {pts.slice(1).map((p, i) => (
              <line key={i} x1={pts[i].x} y1={pts[i].y} x2={p.x} y2={p.y} stroke="#0f766e" strokeWidth={1.5} markerEnd={`url(#${arrowId})`} />
            ))}
            {pts.map((p, i) => (
              <text key={i} x={p.x - SEAT_W / 2 + 9} y={p.y - SEAT_H / 2 + 11} fontSize={8} fontWeight={700} fill="#0f766e" textAnchor="middle">{i + 1}</text>
            ))}
          </g>
        ) : null,
      )}
    </svg>
  );
}
