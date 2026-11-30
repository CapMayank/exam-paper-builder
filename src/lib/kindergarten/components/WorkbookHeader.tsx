import React from "react";
import { DEFAULT_SCHOOL_LOGO, DEFAULT_SCHOOL_NAME } from "@/lib/constants";

interface WorkbookHeaderProps {
  schoolName?: string;
  logoSrc?: string | null;
  classNameTitle?: string;
  subjectTitle?: string;
  sessionText?: string;
  examHeading?: string;
  examDate?: string;
  /** The worksheet's total marks, printed as "Marks: ____ / total"; left out when 0 or missing. */
  totalMarks?: number;
}

/** A labelled blank for the child or teacher to fill in. */
function Blank({ label, className = "", children }: { label: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`flex items-end gap-1 ${className}`}>
      <span className="whitespace-nowrap font-bold">{label}</span>
      <span className="min-w-6 flex-1 border-b-2 border-dotted border-slate-800">&nbsp;</span>
      {children}
    </div>
  );
}

/**
 * The top of a Nursery–KG worksheet: school, exam and class on two short lines, then one line for the
 * child's details, the marks and the teacher's signature. Kept compact so activities get the page.
 */
export function WorkbookHeader({
  schoolName = DEFAULT_SCHOOL_NAME,
  logoSrc = DEFAULT_SCHOOL_LOGO,
  classNameTitle = "Nursery",
  subjectTitle = "English Activity Workbook",
  sessionText = "2025–26",
  examHeading = "Evaluation Examination",
  examDate = "",
  totalMarks,
}: WorkbookHeaderProps) {
  return (
    <div className="w-full select-none border-b-2 border-slate-900 pb-2">
      <div className="flex items-center justify-between gap-3">
        {logoSrc && (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-slate-900 bg-white p-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} alt="School Logo" className="max-h-full max-w-full object-contain" />
          </div>
        )}

        <div className="min-w-0 flex-1 text-center">
          <h1 className="font-sans text-lg font-black uppercase leading-tight tracking-wide text-slate-950">{schoolName}</h1>
          <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-bold text-slate-800">
            <span className="rounded-full border border-slate-900 bg-slate-100 px-2.5 py-px text-xs font-black uppercase tracking-wider text-slate-950">
              {classNameTitle} — {subjectTitle}
            </span>
            <span>{examHeading}</span>
            <span>•</span>
            <span>Session {sessionText}</span>
            {examDate && (
              <>
                <span>•</span>
                <span>Date: {examDate}</span>
              </>
            )}
          </div>
        </div>

        {logoSrc && <div className="w-11 shrink-0" aria-hidden />}
      </div>

      <div className="mt-2 flex items-end gap-3 rounded-lg border-2 border-slate-900 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900">
        <Blank label="Student Name:" className="flex-[3]" />
        <Blank label="Sec:" className="flex-[0.7]" />
        <Blank label="Roll No:" className="flex-1" />
        <Blank label="Marks:" className="flex-[1.2]">
          {!!totalMarks && <span className="whitespace-nowrap font-bold">/ {totalMarks}</span>}
        </Blank>
        <Blank label="Signature:" className="flex-[1.4]" />
      </div>
    </div>
  );
}
