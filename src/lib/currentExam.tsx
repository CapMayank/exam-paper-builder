"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAcademicSession } from "@/lib/academicSession";
import { api } from "@/lib/client";
import { resolveActiveExam } from "@/lib/exams/currentExamRules";
import type { ExamOption } from "@/lib/exams/types";

/** A personal pick of another exam: lasts until the tab is closed, never changes the school's current exam. */
const OVERRIDE_KEY = "exam-builder:active-exam";
/** Once per tab, the year switcher moves to the school's current exam's year. */
const SYNCED_KEY = "exam-builder:active-exam-year-synced";

export type CurrentExamContextType = {
  ready: boolean;
  schoolCurrent: ExamOption | null;
  /** The exam the screens default to: the personal pick, else the school's current exam (in the shown year). */
  active: ExamOption | null;
  exams: ExamOption[];
  setActive: (id: string | null) => void;
  makeCurrent: (id: string | null) => Promise<void>;
  reload: () => Promise<void>;
};

const fallback: CurrentExamContextType = {
  ready: true,
  schoolCurrent: null,
  active: null,
  exams: [],
  setActive: () => {},
  makeCurrent: async () => {},
  reload: async () => {},
};

const CurrentExamContext = createContext<CurrentExamContextType | null>(null);

function readOverride(): string | null {
  try {
    return sessionStorage.getItem(OVERRIDE_KEY);
  } catch {
    return null;
  }
}

export function CurrentExamProvider({ children }: { children: React.ReactNode }) {
  const { currentSession, setSession } = useAcademicSession();
  const [state, setState] = useState<{ current: ExamOption | null; exams: ExamOption[] } | null>(null);
  const [overrideId, setOverrideId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setState(await api<{ current: ExamOption | null; exams: ExamOption[] }>("/api/current-exam"));
    } catch {
      // signed out or offline: behave as if there is no current exam
      setState({ current: null, exams: [] });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the tab's pick once on mount
    setOverrideId(readOverride());
    void reload();
  }, [reload]);

  // another tab may have changed or deleted the current exam: catch up when this tab is shown again
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  // a tab with no pick of its own opens on the school's current exam's year
  useEffect(() => {
    if (!state?.current || overrideId) return;
    try {
      if (sessionStorage.getItem(SYNCED_KEY)) return;
      sessionStorage.setItem(SYNCED_KEY, "1");
    } catch {
      return;
    }
    setSession(state.current.academicSession);
  }, [state, overrideId, setSession]);

  function setActive(id: string | null) {
    const exam = id ? state?.exams.find((e) => e.id === id) : undefined;
    // picking the school's own current exam is no personal pick: the tab keeps following the school
    const pick = exam && exam.id !== state?.current?.id ? exam.id : null;
    try {
      if (pick) sessionStorage.setItem(OVERRIDE_KEY, pick);
      else sessionStorage.removeItem(OVERRIDE_KEY);
    } catch {
      // ignore
    }
    setOverrideId(pick);
    if (exam) setSession(exam.academicSession);
  }

  async function makeCurrent(id: string | null) {
    const { current } = await api<{ current: ExamOption | null }>("/api/current-exam", { method: "PUT", json: { examId: id } });
    setActive(null);
    if (current) setSession(current.academicSession);
    await reload();
  }

  const schoolCurrent = state?.current ?? null;
  const exams = state?.exams ?? [];
  const value: CurrentExamContextType = {
    ready: state !== null,
    schoolCurrent,
    active: resolveActiveExam({ schoolCurrent, overrideId, exams, session: currentSession }),
    exams,
    setActive,
    makeCurrent,
    reload,
  };

  return <CurrentExamContext.Provider value={value}>{children}</CurrentExamContext.Provider>;
}

export function useCurrentExam(): CurrentExamContextType {
  return useContext(CurrentExamContext) ?? fallback;
}
