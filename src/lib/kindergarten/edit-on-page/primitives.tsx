"use client";

/**
 * Pieces of an activity a teacher can change right on the page. Each wraps the element the print component
 * already draws: without the edit context it returns that element untouched, so printing never changes.
 */
import React, { useContext, useState } from "react";
import { X } from "lucide-react";
import { ClipartPickerModal } from "../components/ClipartPickerModal";
import { commitText, EditOnPageContext, keyAction, popoverWrapperClass } from "./context";

type El = React.ReactElement<{ className?: string; children?: React.ReactNode }>;

const HOVER = "cursor-pointer rounded-sm hover:outline-2 hover:outline-dashed hover:outline-offset-2 hover:outline-indigo-400 focus-visible:outline-2 focus-visible:outline-indigo-500";
const withClass = (el: El, extra: string) => `${el.props.className ?? ""} ${extra}`.trim();
/**
 * The child with control props: cloned when it is a plain element, wrapped in a span when it is a component
 * (Art, FourLineGuide…) that would drop them. Only used while editing, so print markup never sees the span.
 */
function asControl(el: El, props: Record<string, unknown>): React.ReactElement {
  if (typeof el.type === "string") return React.cloneElement(el, { ...props, className: withClass(el, String(props.className ?? "")) } as Record<string, unknown>);
  return (
    <span {...props} className={`inline-block ${el.props.className ?? ""} ${String(props.className ?? "")}`.trim()}>
      {el}
    </span>
  );
}

const keyActivate = (fn: () => void) => (e: React.KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    e.stopPropagation();
    fn();
  }
};

/**
 * Text you click and type over. "inline" swaps the element for an input in the same style; "popover" keeps the
 * element (text drawn in an SVG, say) and floats the input over it.
 */
export function EditableText({ value, onCommit, label, children, mode = "inline" }: { value: string; onCommit: (v: string) => void; label: string; children: El; mode?: "inline" | "popover" }) {
  const ctx = useContext(EditOnPageContext);
  const [open, setOpen] = useState(false);
  if (!ctx) return children;

  const input = (className: string) => (
    <input
      autoFocus
      aria-label={label}
      defaultValue={value}
      onClick={(e) => e.stopPropagation()}
      onBlur={(e) => {
        setOpen(false);
        const next = commitText(value, e.currentTarget.value);
        if (next !== value) onCommit(next);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        const action = keyAction(e.key, e.nativeEvent.isComposing);
        if (action === "commit") e.currentTarget.blur();
        if (action === "cancel") {
          e.currentTarget.value = value;
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );

  if (open && mode === "inline") return input(withClass(children, "min-w-12 rounded-sm bg-indigo-50 outline-2 outline-indigo-500"));

  const trigger = asControl(children, {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    title: `${label} – click to change`,
    className: HOVER,
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      setOpen(true);
    },
    onKeyDown: keyActivate(() => setOpen(true)),
  });

  if (mode === "inline" || !open) return trigger;
  return (
    <span className={popoverWrapperClass(children.props.className)}>
      {trigger}
      <span className="absolute inset-x-0 top-0 z-20">{input("w-full rounded-md border-2 border-indigo-500 bg-white px-2 py-1 text-base font-bold shadow-lg")}</span>
    </span>
  );
}

/** A picture you click to swap for clipart or an upload (`uploadsOnly`: uploads alone, for "own picture"). */
export function EditablePicture({ onPick, uploadsOnly, children }: { clipartId?: string; customUrl?: string; onPick: (p: { clipartId?: string; customUrl?: string }) => void; uploadsOnly?: boolean; children: El }) {
  const ctx = useContext(EditOnPageContext);
  const [open, setOpen] = useState(false);
  if (!ctx) return children;
  return (
    <>
      {asControl(children, {
        role: "button",
        tabIndex: 0,
        "aria-label": "Change picture",
        title: "Change picture",
        className: HOVER,
        onClick: (e: React.MouseEvent) => {
          e.stopPropagation();
          setOpen(true);
        },
        onKeyDown: keyActivate(() => setOpen(true)),
      })}
      <ClipartPickerModal
        isOpen={open}
        title={uploadsOnly ? "Upload your own picture" : "Change picture"}
        subject={ctx.subject}
        onClose={() => setOpen(false)}
        onSelect={(item) => {
          if ("customUrl" in item) onPick({ customUrl: item.customUrl });
          else if (!uploadsOnly) onPick({ clipartId: item.id });
          setOpen(false);
        }}
      />
    </>
  );
}

/** A box or letter you tap to make blank (for the child to fill) or filled. */
export function TapToggle({ on, onToggle, label, children }: { on: boolean; onToggle: () => void; label: string; children: El }) {
  const ctx = useContext(EditOnPageContext);
  if (!ctx) return children;
  return asControl(children, {
    role: "button",
    tabIndex: 0,
    "aria-pressed": on,
    "aria-label": `${label}${on ? " (blank)" : ""} – tap to ${on ? "fill in" : "leave blank"}`,
    className: HOVER,
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggle();
    },
    onKeyDown: keyActivate(onToggle),
  });
}

/** An item with a small × in its corner while editing (none when `onRemove` is left out, e.g. the last item). */
export function RemovableItem({ onRemove, children }: { onRemove?: () => void; children: El }) {
  const ctx = useContext(EditOnPageContext);
  if (!ctx || !onRemove) return children;
  return React.cloneElement(
    children,
    { className: withClass(children, "group/item relative") },
    children.props.children,
    <button
      key="remove"
      type="button"
      aria-label="Remove"
      title="Remove"
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
      className="absolute -top-2 -right-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white opacity-0 shadow transition group-hover/item:opacity-100 focus-visible:opacity-100"
    >
      <X size={12} />
    </button>,
  );
}

/** "+ Add one more" tile, shown only while editing. */
export function AddItemTile({ onAdd, label = "+ Add one more", full }: { onAdd: () => void; label?: string; full?: boolean }) {
  const ctx = useContext(EditOnPageContext);
  if (!ctx || full) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onAdd();
      }}
      className="flex min-h-12 items-center justify-center gap-1 rounded-lg border-2 border-dashed border-indigo-300 px-3 text-sm font-bold text-indigo-600 hover:bg-indigo-50"
    >
      {label}
    </button>
  );
}

/** The activity's instruction, typed over in place while editing. */
export function EditableInstruction({ children }: { children: El }) {
  const ctx = useContext(EditOnPageContext);
  if (!ctx) return children;
  return (
    <EditableText value={ctx.instruction || ctx.defaultInstruction} onCommit={ctx.setInstruction} label="Instruction">
      {children}
    </EditableText>
  );
}
