import { DEFAULT_SCHOOL_LOGO, SCHOOL_CODE, SCHOOL_LOCATION, SCHOOL_PRINT_NAME } from "@/lib/constants";
import type { SubjectRow } from "@/lib/admitCards/layout";
import type { Student } from "@/lib/admitCards/students";

const SERIF = { fontFamily: '"Times New Roman", Times, serif' };
/** Strength of the background logo watermark; kept very low so it never competes with the text. */
const WATERMARK_OPACITY = 0.07;

/** One admit card, a fixed quarter of an A4 landscape sheet (148.5 x 105 mm including its padding). */
export function AdmitCard({
  student,
  rows,
  timing,
  examName,
  classLabel,
  photoUrl,
  signatureUrl,
}: {
  student: Student;
  rows: SubjectRow[];
  timing: string | null;
  examName: string;
  classLabel: string;
  photoUrl: string | null;
  signatureUrl: string | null;
}) {
  const subjectSize = rows.length >= 7 ? "11.5px" : "13px";
  const cell = "border-[0.2mm] border-solid px-[1.5mm]";
  const line = { borderColor: "#8a8a8a" };
  const label = "text-[8.5px] font-bold uppercase text-[#666]";
  return (
    <div aria-label={`Admit card, ${classLabel}`} className="box-border h-[105mm] w-[148.5mm] overflow-hidden p-[3mm] text-black" style={SERIF}>
      <div className="flex h-full flex-col border-[0.35mm] border-solid p-[0.6mm]" style={{ borderColor: "#444" }}>
        <div className="relative isolate flex h-full flex-col border-[0.15mm] border-solid px-[2.5mm] py-[1.5mm]" style={{ borderColor: "#888" }}>
          {/* faint logo watermark, painted behind everything in the card */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={DEFAULT_SCHOOL_LOGO}
            alt=""
            aria-hidden
            data-watermark
            className="pointer-events-none absolute inset-0 -z-10 m-auto h-[58mm] w-[58mm] select-none object-contain"
            style={{ opacity: WATERMARK_OPACITY }}
          />
          <header className="flex shrink-0 items-center gap-[2.5mm] border-b-[0.2mm] border-solid pb-[1mm]" style={line}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={DEFAULT_SCHOOL_LOGO} alt="" className="h-[11mm] w-[11mm] object-contain" />
            <div className="min-w-0 flex-1 text-center leading-tight">
              <div className="text-[14.5px] font-bold uppercase">{SCHOOL_PRINT_NAME}</div>
              <div className="text-[12.5px] font-bold uppercase">{examName}</div>
              <div className="text-[11px] font-bold">
                ADMIT CARD · School Code {SCHOOL_CODE}
                {timing ? ` · ${timing}` : ""}
              </div>
            </div>
          </header>

          <div className="mt-[1.5mm] flex shrink-0 gap-[2.5mm]">
            <table className="min-w-0 flex-1 border-collapse text-[13px] leading-tight">
              <tbody>
                <tr>
                  <td className={cell} style={line}>
                    <span className={label}>Class</span>
                    <div className="font-bold">{student.classValue}</div>
                  </td>
                  <td className={cell} style={line}>
                    <span className={label}>Roll No.</span>
                    <div className="text-[17px] font-bold leading-none">{student.roll}</div>
                  </td>
                  <td className={cell} style={line}>
                    <span className={label}>Enrol No.</span>
                    <div className="font-bold">{student.enrol}</div>
                  </td>
                  <td className={cell} style={line}>
                    <span className={label}>Date of Birth</span>
                    <div className="font-bold">{student.dob}</div>
                  </td>
                </tr>
                <tr>
                  <td className={cell} style={line} colSpan={4}>
                    <span className={label}>Student </span>
                    <span className="font-bold uppercase">{student.name}</span>
                  </td>
                </tr>
                <tr>
                  <td className={cell} style={line} colSpan={4}>
                    <span className={label}>Father </span>
                    <span className="font-bold uppercase">{student.father}</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="h-[30mm] w-[25mm] shrink-0 border-[0.2mm] border-solid" style={line}>
              {photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="" className="h-full w-full object-cover" />
              )}
            </div>
          </div>

          <div className="mt-[1.5mm] min-h-0 flex-1">
            <table className="h-full w-full table-fixed border-collapse leading-none" style={{ fontSize: subjectSize }}>
              <colgroup>
                <col />
                <col style={{ width: "24mm" }} />
                <col style={{ width: "24mm" }} />
              </colgroup>
              <thead>
                <tr className="font-bold" style={{ background: "rgba(15, 23, 42, 0.05)", fontSize: "12px", height: "1px" }}>
                  <th className={`${cell} py-[0.6mm] text-left`} style={line}>Subject</th>
                  <th className={`${cell} py-[0.6mm] text-center`} style={line}>Date</th>
                  <th className={`${cell} py-[0.6mm] text-center`} style={line}>Day</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.date}>
                    <td className={`${cell} overflow-hidden`} style={line}><div className="truncate">{r.subjects}</div></td>
                    <td className={`${cell} text-center`} style={line}>{r.dateText}</td>
                    <td className={`${cell} text-center`} style={line}>{r.day}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="mt-[1mm] flex shrink-0 items-end justify-between text-[9px] font-bold">
            <span>
              CENTRE: {SCHOOL_PRINT_NAME.toUpperCase()} {SCHOOL_LOCATION.toUpperCase()}
            </span>
            <span className="flex w-[34mm] flex-col items-center">
              {signatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={signatureUrl} alt="Principal's signature" className="h-[8mm] max-w-full object-contain" />
              ) : (
                <span className="block h-[8mm] w-full border-b-[0.2mm] border-solid border-black" />
              )}
              PRINCIPAL
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
