import { commitText, type EditOnPage } from "@/lib/kindergarten/edit-on-page";
import type { AnyActivityPlugin } from "@/lib/kindergarten/types";
import type { Draft } from "./useActivityDrafts";

/** What the selected activity's on-page controls read and write: its draft, saved through the studio's edit path. */
export function editOnPageValue(draft: Draft, plugin: AnyActivityPlugin, onEdit: (patch: Partial<Draft>) => void): EditOnPage {
  const fallback = (plugin.defaultConfig() as { instruction?: string } | null)?.instruction || plugin.label;
  return {
    config: draft.config,
    update: (config) => onEdit({ config }),
    instruction: draft.text,
    setInstruction: (t) => onEdit({ text: commitText(fallback, t) }),
    defaultInstruction: fallback,
  };
}
