import { Fragment, type ReactNode } from "react";
import { DEFAULT_SCHOOL_LOGO, SCHOOL_PRINT_NAME } from "@/lib/constants";
import { absenteeGroups, classWise, roomWise, type RangeRow } from "@/lib/seating/lists";
import { rollClassMap } from "@/lib/seating/rolls";
import type { Assignment, ClassRange, Room } from "@/lib/seating/types";
import { orientationFor, type PrintHeader } from "./printPage";
import { RoomCanvas } from "./RoomCanvas";

/**
 * Page CSS: a named @page per orientation, one sheet per page, the header repeating if a sheet runs over.
 * globals.css forces "@page { margin: 0 !important }" (for the papers) and Chrome lets that win over these
 * named pages, so the page margin stays 0 and the sheet carries its own 10 mm padding instead. "clone" repeats
 * that padding on every page a long sheet runs onto. (Before, the sheets printed flush against the left edge.)
 */
export const PRINT_CSS = `
@page portrait-a4 { size: A4 portrait; margin: 0; }
@page landscape-a4 { size: A4 landscape; margin: 0; }
.print-sheet { box-sizing: border-box; background: #fff; color: #000; padding: 10mm; margin: 0 auto 24px; box-shadow: 0 1px 8px rgba(0,0,0,.25); font-family: "Times New Roman", Times, serif; }
.print-sheet.portrait { width: 210mm; page: portrait-a4; }
.print-sheet.landscape { width: 297mm; page: landscape-a4; }
.print-sheet thead { display: table-header-group; }
.print-sheet table table tr, .print-sheet tbody.keep { break-inside: avoid; }
@media print {
  html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #fff !important; }
  .print-sheet { margin: 0; box-shadow: none; break-after: page; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  .print-sheet:last-child { break-after: auto; }
}
`;

function Header({ h }: { h: PrintHeader }) {
  return (
    <div className="mb-[4mm] flex items-center gap-[4mm] border-b-2 border-black pb-[2mm]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={DEFAULT_SCHOOL_LOGO} alt="" className="h-[14mm] w-[14mm] object-contain" />
      <div className="min-w-0 flex-1">
        <p className="text-[13pt] font-bold uppercase leading-tight">{SCHOOL_PRINT_NAME}</p>
        <p className="text-[11pt] font-bold leading-tight">{h.exam}</p>
        <p className="text-[10.5pt] leading-tight">
          {h.arrangement}
          {h.title && <> · <span className="font-bold">{h.title}</span></>}
        </p>
      </div>
      <p className="self-start text-[9.5pt]">{h.printed}</p>
    </div>
  );
}

/** One printed sheet. The header sits in the table head so it repeats on every page the sheet runs to. */
function Sheet({ orientation, header, children }: { orientation: "portrait" | "landscape"; header: PrintHeader; children: ReactNode }) {
  return (
    <section className={`print-sheet ${orientation}`}>
      <table className="w-full border-collapse">
        <thead>
          <tr><td className="p-0"><Header h={header} /></td></tr>
        </thead>
        <tbody>
          <tr><td className="p-0 align-top">{children}</td></tr>
        </tbody>
      </table>
    </section>
  );
}

type Common = { header: PrintHeader; classes: ClassRange[]; rooms: Room[]; seats: Assignment };

const TH = "border border-black bg-slate-100 px-[2mm] py-[1mm] text-left text-[10pt]";
const TD = "border border-black px-[2mm] py-[1mm] text-[10pt]";
const NUM = "tabular-nums";

function Exceptions({ r }: { r: RangeRow }) {
  if (!r.except.length && !r.also.length) return null;
  return (
    <tr>
      <td colSpan={5} className="border border-black px-[2mm] py-[0.5mm] text-[8.5pt] italic">
        {r.except.length > 0 && <>Except {r.except.join(", ")}. </>}
        {r.also.length > 0 && <>Also {r.also.join(", ")}.</>}
      </td>
    </tr>
  );
}

/** Small italic note under a roll range: rolls inside it that sit elsewhere, and rolls here from outside it. */
function ExceptNote({ r }: { r: RangeRow }) {
  if (!r.except.length && !r.also.length) return null;
  return (
    <span className="block text-[8.5pt] italic">
      {r.except.length > 0 && <>Except {r.except.join(", ")}. </>}
      {r.also.length > 0 && <>Also {r.also.join(", ")}.</>}
    </span>
  );
}

const range = (r: RangeRow) => (r.from === r.to ? r.from : `${r.from} – ${r.to}`);

/** One block per class: the class in a single tall cell, then a line per room with its roll range and count. */
export function ClassListSheet({ header, classes, rooms, seats }: Common) {
  const rows = classWise(classes, rooms, seats);
  const byClass = classes.map((c) => ({ c, rows: rows.filter((r) => r.className === c.className) })).filter((g) => g.rows.length);
  const total = rows.reduce((n, r) => n + r.count, 0);
  return (
    <Sheet orientation="portrait" header={header}>
      <h2 className="mb-[2mm] text-[12pt] font-bold">Class-wise seating list</h2>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={`${TH} w-[22%]`}>Class</th>
            <th className={TH}>Roll numbers</th>
            <th className={`${TH} w-[22%]`}>Room</th>
            <th className={`${TH} w-[12%] text-right`}>Students</th>
          </tr>
        </thead>
        {byClass.map(({ c, rows: rs }) => (
          <tbody key={c.className} className="keep">
            {rs.map((r, i) => (
              <tr key={r.roomId}>
                {i === 0 && (
                  <td rowSpan={rs.length} className={`${TD} border-t-2 align-middle`}>
                    <span className="block text-[12pt] font-bold">{c.className}</span>
                    <span className="block text-[9pt]">{rs.reduce((n, x) => n + x.count, 0)} students · {rs.length} {rs.length === 1 ? "room" : "rooms"}</span>
                  </td>
                )}
                <td className={`${TD} ${NUM} ${i === 0 ? "border-t-2" : ""}`}>
                  <span className="font-bold">{range(r)}</span>
                  <ExceptNote r={r} />
                </td>
                <td className={`${TD} ${i === 0 ? "border-t-2" : ""}`}>{r.roomName}</td>
                <td className={`${TD} ${NUM} text-right ${i === 0 ? "border-t-2" : ""}`}>{r.count}</td>
              </tr>
            ))}
          </tbody>
        ))}
        <tfoot>
          <tr>
            <td colSpan={3} className={`${TD} border-t-2 text-right font-bold`}>Total</td>
            <td className={`${TD} ${NUM} border-t-2 text-right font-bold`}>{total}</td>
          </tr>
        </tfoot>
      </table>
    </Sheet>
  );
}

export function RoomListSheet({ header, classes, rooms, seats }: Common) {
  const rows = roomWise(classes, rooms, seats);
  const byRoom = rooms.map((room) => ({ room, rows: rows.filter((r) => r.roomId === room.id) })).filter((g) => g.rows.length);
  return (
    <Sheet orientation="portrait" header={header}>
      <h2 className="mb-[2mm] text-[12pt] font-bold">Room-wise seating list</h2>
      <table className="w-full border-collapse">
        <thead>
          <tr>{["Room", "Class", "Roll from", "Roll to", "Count"].map((c) => <th key={c} className={TH}>{c}</th>)}</tr>
        </thead>
        {/* one tbody per room, so a room and its total are not split over two pages */}
        {byRoom.map(({ room, rows: rs }) => (
          <tbody key={room.id} className="keep">
            {rs.map((r, i) => (
              <Fragment key={r.className}>
                <tr>
                  <td className={`${TD} font-bold`}>{i === 0 ? room.name : ""}</td>
                  <td className={TD}>{r.className}</td>
                  <td className={`${TD} ${NUM}`}>{r.from}</td>
                  <td className={`${TD} ${NUM}`}>{r.to}</td>
                  <td className={`${TD} ${NUM} text-right`}>{r.count}</td>
                </tr>
                <Exceptions r={r} />
              </Fragment>
            ))}
            <tr>
              <td colSpan={4} className={`${TD} bg-slate-50 text-right font-bold`}>{room.name} total</td>
              <td className={`${TD} ${NUM} bg-slate-50 text-right font-bold`}>{rs.reduce((n, r) => n + r.count, 0)}</td>
            </tr>
          </tbody>
        ))}
      </table>
    </Sheet>
  );
}

export function LayoutSheets({ header, classes, rooms, seats, colors, colour, doorBoard }: Common & { colors: Record<string, string>; colour: boolean; doorBoard: boolean }) {
  const classOf = rollClassMap(classes);
  return (
    <>
      {rooms.filter((r) => Object.keys(seats[r.id] ?? {}).length > 0).map((room) => {
        const here = seats[room.id] ?? {};
        const orientation = orientationFor(room.layout.tables);
        const counts = new Map<string, number>();
        for (const roll of Object.values(here)) {
          const c = classOf.get(roll);
          if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
        }
        const total = Object.keys(here).length;
        return (
          <Sheet key={room.id} orientation={orientation} header={header}>
            <h2 className="mb-[2mm] flex items-baseline justify-between text-[12pt] font-bold">
              <span>{room.name} · seating layout</span>
              <span className="text-[10pt] font-normal">{total} students</span>
            </h2>
            <div style={{ height: orientation === "landscape" ? "128mm" : "218mm" }}>
              <RoomCanvas
                mode="view"
                tables={room.layout.tables}
                boardSide={room.boardSide}
                doorSide={doorBoard ? room.doorSide : null}
                className="h-full! w-full max-h-none!"
                fullRoll
                seatFill={(s) => {
                  const roll = here[s];
                  if (!roll) return null;
                  const c = classOf.get(roll);
                  return { label: roll, roll, title: roll, color: colour && c ? colors[c] ?? "#fff" : "#fff" };
                }}
              />
            </div>
            <ul className="mt-[2mm] flex flex-wrap gap-x-[5mm] gap-y-[1mm] text-[9.5pt]" aria-label="Legend">
              {classes.filter((c) => counts.has(c.className)).map((c) => (
                <li key={c.className} className="inline-flex items-center gap-[1.5mm]">
                  {colour && <span className="inline-block h-[3.5mm] w-[3.5mm] border border-black" style={{ background: colors[c.className] }} />}
                  {c.className} ({counts.get(c.className)})
                </li>
              ))}
              <li className="font-bold">Total {total}</li>
            </ul>
          </Sheet>
        );
      })}
    </>
  );
}

/** One list for all rooms: per room and class, the students seated, then blanks for present, absent and absentee rolls. */
export function AbsenteeSheets({ header, classes, rooms, seats, invigilator }: Common & { invigilator: boolean }) {
  const groups = absenteeGroups(classes, rooms, seats);
  const total = groups.reduce((n, g) => n + g.total, 0);
  const cols = invigilator ? 7 : 6;
  return (
    <Sheet orientation="landscape" header={header}>
      <h2 className="mb-[2mm] text-[12pt] font-bold">Absentee sheet</h2>
      <p className="mb-[3mm] flex gap-[8mm] text-[10.5pt]">
        <span className="flex flex-1 items-end gap-[1.5mm]">Date <span className="inline-block flex-1 border-b border-black" /></span>
        <span className="flex flex-1 items-end gap-[1.5mm]">Paper <span className="inline-block flex-1 border-b border-black" /></span>
      </p>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={`${TH} w-[12%]`}>Room</th>
            <th className={`${TH} w-[13%]`}>Class</th>
            <th className={`${TH} w-[9%] text-right`}>Students</th>
            <th className={`${TH} w-[9%]`}>Present</th>
            <th className={`${TH} w-[9%]`}>Absent</th>
            <th className={TH}>Absentee roll numbers</th>
            {invigilator && <th className={`${TH} w-[15%]`}>Invigilator sign</th>}
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.roomId} className="keep">
            {g.groups.map((grp, i) => (
              <tr key={grp.className} className="h-[9mm]">
                {i === 0 && <td rowSpan={g.groups.length + 1} className={`${TD} border-t-2 align-middle font-bold`}>{g.roomName}</td>}
                <td className={`${TD} ${i === 0 ? "border-t-2" : ""}`}>{grp.className}</td>
                <td className={`${TD} ${NUM} text-right ${i === 0 ? "border-t-2" : ""}`}>{grp.rolls.length}</td>
                <td className={`${TD} ${i === 0 ? "border-t-2" : ""}`} />
                <td className={`${TD} ${i === 0 ? "border-t-2" : ""}`} />
                <td className={`${TD} ${i === 0 ? "border-t-2" : ""}`} />
                {invigilator && i === 0 && <td rowSpan={g.groups.length + 1} className={`${TD} border-t-2`} />}
              </tr>
            ))}
            <tr className="h-[7mm] bg-slate-50">
              <td className={`${TD} font-bold`}>Room total</td>
              <td className={`${TD} ${NUM} text-right font-bold`}>{g.total}</td>
              <td className={TD} />
              <td className={TD} />
              <td className={TD} />
            </tr>
          </tbody>
        ))}
        <tfoot>
          <tr className="h-[8mm]">
            <td colSpan={2} className={`${TD} border-t-2 text-right font-bold`}>All rooms</td>
            <td className={`${TD} ${NUM} border-t-2 text-right font-bold`}>{total}</td>
            {Array.from({ length: cols - 3 }, (_, i) => <td key={i} className={`${TD} border-t-2`} />)}
          </tr>
        </tfoot>
      </table>
    </Sheet>
  );
}
