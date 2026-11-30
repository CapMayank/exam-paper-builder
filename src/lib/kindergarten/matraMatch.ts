/** मात्रा मिलाओ: the matras a teacher can pick, how one prints, and a starting word for each. */

/** The signs offered in the matra picker, in the order children learn them. */
export const MATRA_PICKER = ["ा", "ि", "ी", "ु", "ू", "ृ", "े", "ै", "ो", "ौ", "ं", "ँ", "ः"] as const;

const COMBINING = /^[ऀ-ःऺ-ॏ॑-ॗॢॣ]/u;

/** A combining sign on its own is drawn on a dotted circle ("ि" → "◌ि"); anything else prints as it is. */
export function matraGlyph(sign: string): string {
  return COMBINING.test(sign) ? `◌${sign}` : sign;
}

/** True when a word is written and does not use the row's matra. */
export function wordMissesMatra(sign: string, word: string): boolean {
  const w = word.trim();
  return !!w && !!sign && !w.includes(sign);
}

/** A KG word for each picker sign, filled in when the teacher picks a matra for an empty row. */
export const STARTER_WORDS: Record<string, string> = {
  "ा": "राजा",
  "ि": "किताब",
  "ी": "मछली",
  "ु": "गुलाब",
  "ू": "फूल",
  "ृ": "पृथ्वी",
  "े": "केला",
  "ै": "पैसा",
  "ो": "मोर",
  "ौ": "कौआ",
  "ं": "पतंग",
  "ँ": "चाँद",
  "ः": "दुःख",
};
