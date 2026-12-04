export const MIN_LABEL_DIGITS = 3;

/**
 * Short seat label for each roll: the shortest suffix of the roll (at least `min` characters)
 * that no other roll in the list shares at the same length. A roll that is itself the end of
 * another roll cannot be told apart by a suffix, so it keeps its full text.
 */
export function rollLabels(rolls: Iterable<string>, min = MIN_LABEL_DIGITS): Map<string, string> {
  const all = [...new Set(rolls)];
  const out = new Map<string, string>();
  let pending = all;
  const longest = Math.max(0, ...all.map((r) => r.length));
  for (let k = min; pending.length && k <= Math.max(min, longest); k++) {
    const count = new Map<string, number>();
    for (const r of all) {
      const s = r.slice(-k);
      count.set(s, (count.get(s) ?? 0) + 1);
    }
    const still: string[] = [];
    for (const r of pending) {
      const s = r.slice(-k);
      if (count.get(s) === 1 || k >= r.length) out.set(r, s);
      else still.push(r);
    }
    pending = still;
  }
  return out;
}
