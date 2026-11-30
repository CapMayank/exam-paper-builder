"use client";

import React, { useContext } from "react";

/**
 * Present only around the activity selected in the worksheet studio. Print components read it through the
 * edit-on-page primitives: without it (print view, PDF, other activities) they draw exactly what they always did.
 */
export type EditOnPage = {
  config: unknown;
  update(next: unknown): void;
  instruction: string;
  setInstruction(text: string): void;
  defaultInstruction: string;
  /** The worksheet's subject, for what an activity adds while edited (e.g. the defaults of an embedded activity). */
  subject?: string;
};

export const EditOnPageContext = React.createContext<EditOnPage | null>(null);

export function useEditOnPage<T>(): (Omit<EditOnPage, "config" | "update"> & { config: T; update(next: T): void }) | null {
  return useContext(EditOnPageContext) as (Omit<EditOnPage, "config" | "update"> & { config: T; update(next: T): void }) | null;
}

/** What typing `next` over `previous` leaves: the trimmed text, or the old value when nothing was typed. */
export function commitText(previous: string, next: string): string {
  const t = next.trim();
  return t ? t : previous;
}

/** What a key does in a text being typed: Enter commits, Escape cancels; nothing while an input method composes. */
export function keyAction(key: string, composing: boolean): "commit" | "cancel" | "none" {
  if (composing) return "none";
  return key === "Enter" ? "commit" : key === "Escape" ? "cancel" : "none";
}

/** Classes for the box an open popover input sits in: the element's own layout, so nothing moves while typing. */
export function popoverWrapperClass(childClass: string | undefined): string {
  return childClass?.trim() ? `relative ${childClass.trim()}` : "relative block";
}

/**
 * React key for a repeated item: its place plus its content, so per-item state (an open text box) stays with the
 * item it belongs to when an item before it is removed.
 */
export function itemKey(index: number, item: unknown): string {
  return `${index}:${JSON.stringify(item)}`;
}

/** An item may be removed only while another one remains, so an activity never ends up empty. */
export const canRemove = (count: number) => count > 1;
