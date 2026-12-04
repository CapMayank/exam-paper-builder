/** Eight light seat colours that keep the dark seat label readable (contrast above 7:1). Shared by the editor and prints. */
export const CLASS_PALETTE = ["#fca5a5", "#7dd3fc", "#fcd34d", "#86efac", "#c4b5fd", "#fdba74", "#5eead4", "#f9a8d4"] as const;

/** Colour per class by its order in the enrolment; the palette repeats after eight classes. */
export function assignClassColors(enrolmentOrder: string[], classes: string[] = enrolmentOrder): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of classes) {
    const i = enrolmentOrder.indexOf(c);
    out[c] = CLASS_PALETTE[(i < 0 ? classes.indexOf(c) : i) % CLASS_PALETTE.length];
  }
  return out;
}

/** Seat label: the last four digits of the roll. */
export const shortRoll = (roll: string) => roll.slice(-4);
