/**
 * Difficulty manager for AI paper generation.
 *
 * A profile is a whole-paper difficulty policy: the share of easy / medium / hard questions, how much of the
 * paper must test application and higher-order thinking, and what "hard" means for a question of a given size.
 * Every slot gets a concrete target (EASY | MEDIUM | HARD) so the model is told exactly how hard each question
 * must be, instead of being handed one vague word for the whole section.
 *
 * School exams are usually set a notch above the board's model paper so students are over-prepared for the
 * board, which is why SCHOOL is the default profile.
 */

export type DifficultyLevel = "EASY" | "MEDIUM" | "HARD";
export type DifficultyProfileId = "FOUNDATION" | "BOARD" | "SCHOOL" | "CHALLENGE";
/** What a request may carry: a profile id, or one of the older values (BALANCED / EASY / MEDIUM / HARD). */
export type DifficultyInput = DifficultyProfileId | "BALANCED" | "EASY" | "MEDIUM" | "HARD" | string | null | undefined;

export interface DifficultyProfile {
  id: DifficultyProfileId;
  label: string;
  short: string;
  description: string;
  /** Percent of questions at each level (adds up to 100). */
  mix: Record<DifficultyLevel, number>;
  /** Minimum percent of marks that must test application / analysis rather than recall. */
  applicationShare: number;
  /** Extra hard share (percentage points) given to 3+ mark questions, taken from easy. */
  longQuestionHardBoost: number;
  /** Lines added to the model's instructions. */
  directives: string[];
}

export const DIFFICULTY_PROFILES: Record<DifficultyProfileId, DifficultyProfile> = {
  FOUNDATION: {
    id: "FOUNDATION",
    label: "Foundation / remedial (easier than MP Board)",
    short: "Foundation",
    description: "50% easy, 40% medium, 10% hard. Direct textbook recall and simple one-step problems.",
    mix: { EASY: 50, MEDIUM: 40, HARD: 10 },
    applicationShare: 20,
    longQuestionHardBoost: 0,
    directives: [
      "Keep language simple and questions direct in MP Board (MPBSE) style; test core definitions, standard facts and one-step textbook applications.",
      "Numericals use clean numbers and a standard textbook formula the student will recognise immediately.",
    ],
  },
  BOARD: {
    id: "BOARD",
    label: "Board model paper (MPBSE standard)",
    short: "Board standard",
    description: "30% easy, 50% medium, 20% hard — authentic MPBSE board examination level and phrasing.",
    mix: { EASY: 30, MEDIUM: 50, HARD: 20 },
    applicationShare: 25,
    longQuestionHardBoost: 10,
    directives: [
      "Match the authentic level, conciseness, and question style of the MPBSE board examination and its official model papers (NOT CBSE competency/case-study papers).",
      "3- and 4-mark questions use classic MP Board forms (derivations, proofs, named reactions/conversions, structured distinctions, labelled diagrams, or standard NCERT numericals) — not one-step recall and not 4-subpart CBSE case chains.",
    ],
  },
  SCHOOL: {
    id: "SCHOOL",
    label: "School exam — tougher than MP Board (recommended)",
    short: "School exam (rigorous MPBSE)",
    description: "15% easy, 50% medium, 35% hard — harder MPBSE derivations, proofs, named reactions and numericals (without CBSE case-study bloat).",
    mix: { EASY: 15, MEDIUM: 50, HARD: 35 },
    applicationShare: 35,
    longQuestionHardBoost: 15,
    directives: [
      "This is an MPBSE school examination deliberately set ABOVE board level so students are over-prepared for the MP Board exam. Stay strictly inside the prescribed MPBSE/NCERT syllabus AND authentic MP Board question style — do NOT turn the paper into a CBSE competency or case-study paper.",
      "Achieve higher rigor the MP Board way: choose the tougher standard derivations, theorem proofs, named organic reactions/conversions, structured distinctions, sharp conceptual 'why' questions, and solid NCERT-level numericals rather than easy rote definitions — while keeping stems concise and finishable in exam time.",
      "Objective items (1 mark) must stay crisp (1–2 lines) while testing real understanding: conceptual traps, exact SI units/dimensions, exceptions, sign conventions, formulas, True/False hinging on a real concept, and clean 1-step calculations — avoid long 4-sentence CBSE MCQs or multi-step calculations inside a 1-mark blank.",
      "2-mark questions stay single-focus (~30 words, no subparts). 3- and 4-mark questions stay cohesive MP Board questions (major derivations, proofs, devices under headings, named reactions/conversions, tabular comparisons, or direct textbook numericals) with at most 1 concise conceptual/numerical twist — NOT 3–4 subpart CBSE scenario chains.",
    ],
  },
  CHALLENGE: {
    id: "CHALLENGE",
    label: "Challenge / pre-board (tough MPBSE)",
    short: "Challenge (MPBSE)",
    description: "10% easy, 40% medium, 50% hard. Top-tier MPBSE pre-board rigor for toppers and final prep.",
    mix: { EASY: 10, MEDIUM: 40, HARD: 50 },
    applicationShare: 45,
    longQuestionHardBoost: 15,
    directives: [
      "Top-tier MPBSE pre-board rigor: demanding board derivations, theorem proofs, tricky NCERT/exemplar numericals, multi-step organic conversions, and sharp conceptual reasoning — still written directly in concise MP Board exam style (NOT CBSE story/case-study chains).",
      "Every question must remain strictly within the prescribed syllabus for this class (no higher-class topics) and finishable in the time its marks allow.",
    ],
  },
};

export const DEFAULT_DIFFICULTY_PROFILE: DifficultyProfileId = "SCHOOL";

export function resolveDifficultyProfile(input: DifficultyInput): DifficultyProfile {
  const v = String(input ?? "").trim().toUpperCase();
  if (v in DIFFICULTY_PROFILES) return DIFFICULTY_PROFILES[v as DifficultyProfileId];
  if (v === "BALANCED" || v === "MEDIUM") return DIFFICULTY_PROFILES.BOARD;
  if (v === "EASY") return DIFFICULTY_PROFILES.FOUNDATION;
  if (v === "HARD") return DIFFICULTY_PROFILES.CHALLENGE;
  return DIFFICULTY_PROFILES[DEFAULT_DIFFICULTY_PROFILE];
}

/** The legacy single value older code paths (offline templates) understand. */
export function legacyDifficulty(input: DifficultyInput): "EASY" | "MEDIUM" | "HARD" | "BALANCED" {
  const p = resolveDifficultyProfile(input);
  return p.id === "FOUNDATION" ? "EASY" : p.id === "CHALLENGE" ? "HARD" : "BALANCED";
}

/** The level mix for a question of this many marks: longer questions lean harder. */
export function mixForMarks(profile: DifficultyProfile, marks: number): Record<DifficultyLevel, number> {
  const boost = marks >= 3 ? profile.longQuestionHardBoost : marks <= 1 ? -Math.round(profile.longQuestionHardBoost / 2) : 0;
  let hard = Math.max(0, profile.mix.HARD + boost);
  let easy = Math.max(0, profile.mix.EASY - boost);
  // 3+ mark questions are never pure recall in board-or-harder profiles
  if (marks >= 3 && profile.id !== "FOUNDATION") easy = Math.min(easy, 10);
  hard = Math.min(hard, 100);
  const medium = Math.max(0, 100 - hard - easy);
  return { EASY: easy, MEDIUM: medium, HARD: hard };
}

/**
 * A target level for each of `count` slots, by largest remainder so the section's mix matches the profile as
 * closely as whole questions allow. `offset` rotates the remainders between sections so small sections do not
 * all round the same way (e.g. every 3-question section losing its hard question).
 */
export function planSlotDifficulties(count: number, marks: number, input: DifficultyInput, offset = 0): DifficultyLevel[] {
  if (count <= 0) return [];
  const mix = mixForMarks(resolveDifficultyProfile(input), marks);
  const levels: DifficultyLevel[] = ["EASY", "MEDIUM", "HARD"];
  const exact = levels.map((l) => (mix[l] * count) / 100);
  const n = exact.map(Math.floor);
  let left = count - n.reduce((a, b) => a + b, 0);
  const order = levels
    .map((_, i) => i)
    .sort((a, b) => exact[b] - n[b] - (exact[a] - n[a]) || ((a + offset) % 3) - ((b + offset) % 3));
  for (let k = 0; left > 0; k++, left--) n[order[k % 3]]++;
  // interleave: easy questions first in a section, hard ones spread through the rest
  const out: DifficultyLevel[] = [];
  const pool = { EASY: n[0], MEDIUM: n[1], HARD: n[2] };
  const pattern: DifficultyLevel[] = ["EASY", "MEDIUM", "HARD", "MEDIUM"];
  for (let i = 0; out.length < count; i++) {
    const want = pattern[i % pattern.length];
    const pick = pool[want] > 0 ? want : (["MEDIUM", "HARD", "EASY"] as DifficultyLevel[]).find((l) => pool[l] > 0)!;
    pool[pick]--;
    out.push(pick);
  }
  return out;
}

/** What a target level means for a question of this size, in words the model can act on. */
export function levelMeaning(level: DifficultyLevel, marks: number): string {
  if (marks <= 1) {
    if (level === "EASY") return "direct textbook recall of a standard fact, formula, unit or term (1–2 lines)";
    if (level === "MEDIUM") return "concise conceptual check — common misconception trap, formula relation, or clean 1-step calculation";
    return "sharp conceptual trap, exception, sign-convention/limiting-case check, or tricky 1-step calculation in 1–2 lines";
  }
  if (marks === 2) {
    if (level === "EASY") return "straightforward MP Board definition, law, or direct textbook fact (~30 words)";
    if (level === "MEDIUM") return "concise 2-point distinction, law with formula/condition, brief 'why', or clean 1-step textbook numerical (~30 words)";
    return "sharp conceptual 'why', tricky textbook condition/exception, or crisp 1–2 step NCERT numerical — ONE focused task only (~30 words, no subparts, MPBSE style)";
  }
  if (level === "EASY") {
    return "straightforward MP Board law, structured point-wise explanation, or standard textbook problem";
  }
  if (level === "MEDIUM") {
    return "standard MP Board derivation, proof, named reaction/conversion, structured distinction, or standard NCERT numerical";
  }
  return "demanding MP Board question: harder derivation or theorem proof, tricky NCERT-level numerical, named reactions/conversions, or core principle with one concise conceptual/numerical twist — written directly in MPBSE style (not a CBSE story/case-study)";
}

/** The block of instructions describing the profile for the system prompt. */
export function difficultyPromptBlock(input: DifficultyInput): string {
  const p = resolveDifficultyProfile(input);
  return [
    `DIFFICULTY PROFILE: ${p.label}. Paper mix ≈ ${p.mix.EASY}% easy / ${p.mix.MEDIUM}% medium / ${p.mix.HARD}% hard; about ${p.applicationShare}% of marks test conceptual reasoning, derivations/proofs, or numerical problem-solving beyond rote recall (in direct MPBSE style, not CBSE case stories).`,
    ...p.directives.map((d) => `- ${d}`),
    `- Each slot below carries its own "Target difficulty". Write the question AT that level and set its "difficulty" field to that value. An OR alternative must be of the same difficulty as its main question.`,
  ].join("\n");
}

/** Share of each level among questions, for showing the teacher what the generated paper actually looks like. */
export function difficultyTally(items: Array<{ difficulty?: string | null; marks?: number }>): Record<DifficultyLevel, { count: number; marks: number }> {
  const t: Record<DifficultyLevel, { count: number; marks: number }> = { EASY: { count: 0, marks: 0 }, MEDIUM: { count: 0, marks: 0 }, HARD: { count: 0, marks: 0 } };
  for (const it of items) {
    const l = (["EASY", "MEDIUM", "HARD"].includes(String(it.difficulty)) ? it.difficulty : "MEDIUM") as DifficultyLevel;
    t[l].count++;
    t[l].marks += it.marks ?? 0;
  }
  return t;
}
