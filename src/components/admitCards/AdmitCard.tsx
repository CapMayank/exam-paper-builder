import { DEFAULT_SCHOOL_LOGO, SCHOOL_CODE, SCHOOL_LOCATION, SCHOOL_PRINT_NAME } from "@/lib/constants";
import type { SubjectRow } from "@/lib/admitCards/layout";
import type { Student } from "@/lib/admitCards/students";

const SERIF = { fontFamily: '"Times New Roman", Times, serif' };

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
  const font = rows.length >= 7 ? "9.5px" : "11px";
  const cell = "border border-black px-[1.5mm]";
  const label = "text-[8.5px] font-bold uppercase text-slate-700";
  return (
    <div aria-label={`Admit card, ${classLabel}`} className="box-border h-[105mm] w-[148.5mm] overflow-hidden p-[3mm] text-black" style={SERIF}>
      <div className="flex h-full flex-col border-[0.4mm] border-black p-[0.6mm]">
        <div className="flex h-full flex-col border-[0.2mm] border-black px-[2.5mm] py-[1.5mm]">
          <header className="flex shrink-0 items-center gap-[2.5mm] border-b border-black pb-[1mm]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={DEFAULT_SCHOOL_LOGO} alt="" className="h-[11mm] w-[11mm] object-contain" />
            <div className="min-w-0 flex-1 text-center leading-tight">
              <div className="text-[12px] font-bold uppercase">{SCHOOL_PRINT_NAME}</div>
              <div className="text-[10.5px] font-bold uppercase">{examName}</div>
              <div className="text-[9.5px] font-bold">
                ADMIT CARD · School Code {SCHOOL_CODE}
                {timing ? ` · ${timing}` : ""}
              </div>
            </div>
          </header>

          <div className="mt-[1.5mm] flex shrink-0 gap-[2.5mm]">
            <table className="min-w-0 flex-1 border-collapse text-[10.5px] leading-tight">
              <tbody>
                <tr>
                  <td className={cell}>
                    <span className={label}>Class</span>
                    <div className="font-bold">{student.classValue}</div>
                  </td>
                  <td className={cell}>
                    <span className={label}>Roll No.</span>
                    <div className="text-[14px] font-bold leading-none">{student.roll}</div>
                  </td>
                  <td className={cell}>
                    <span className={label}>Enrol No.</span>
                    <div className="font-bold">{student.enrol}</div>
                  </td>
                  <td className={cell}>
                    <span className={label}>Date of Birth</span>
                    <div className="font-bold">{student.dob}</div>
                  </td>
                </tr>
                <tr>
                  <td className={cell} colSpan={4}>
                    <span className={label}>Student </span>
                    <span className="font-bold uppercase">{student.name}</span>
                  </td>
                </tr>
                <tr>
                  <td className={cell} colSpan={4}>
                    <span className={label}>Father </span>
                    <span className="font-bold uppercase">{student.father}</span>
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="h-[32mm] w-[26mm] shrink-0 border border-black">
              {photoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="" className="h-full w-full object-cover" />
              )}
            </div>
          </div>

          <div className="mt-[1.5mm] flex min-h-0 flex-1 flex-col">
            <div className="grid shrink-0 grid-cols-[1fr_22mm_22mm] bg-slate-200 font-bold" style={{ fontSize: font }}>
              <span className={cell}>Subject</span>
              <span className={`${cell} text-center`}>Date</span>
              <span className={`${cell} text-center`}>Day</span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col" style={{ fontSize: font }}>
              {rows.map((r) => (
                <div key={r.date} className="grid min-h-0 flex-1 grid-cols-[1fr_22mm_22mm] items-center leading-none">
                  <span className={`${cell} flex h-full min-w-0 items-center overflow-hidden`}><span className="truncate">{r.subjects}</span></span>
                  <span className={`${cell} flex h-full items-center justify-center`}>{r.dateText}</span>
                  <span className={`${cell} flex h-full items-center justify-center`}>{r.day}</span>
                </div>
              ))}
            </div>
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
                <span className="block h-[8mm] w-full border-b border-black" />
              )}
              PRINCIPAL
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
