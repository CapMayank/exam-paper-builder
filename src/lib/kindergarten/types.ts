import type { ReactNode } from "react";

export type KindergartenCategory = "english" | "math" | "hindi" | "gk" | "general";

/** Worksheet row width override stored optionally on an activity config; absent means Auto. */
export type ActivityWidth = "AUTO" | "HALF" | "FULL";

export interface ClipartItem {
  id: string;
  name: string;
  category:
    | "toys"
    | "animals"
    | "fruits"
    | "phonics"
    | "shapes"
    | "objects"
    | "vehicles"
    | "body"
    | "weather";
  tags: string[];
  svgViewBox?: string;
  svgPath?: string;
  renderSvg: (size?: number, className?: string) => ReactNode;
}

export interface KindergartenEditorProps<TConfig = unknown> {
  config: TConfig;
  onChange: (newConfig: TConfig) => void;
  instructionText: string;
  onInstructionChange: (text: string) => void;
}

export interface KindergartenPrintProps<TConfig = unknown> {
  config: TConfig;
  instructionText: string;
  marks?: number;
  number?: number;
  numberLabel?: string;
}

export interface KindergartenActivityPlugin<TConfig = unknown> {
  type: string;
  label: string;
  shortLabel: string;
  category: KindergartenCategory;
  description: string;
  iconName: string; // Lucide icon identifier
  defaultConfig: (subject?: string) => TConfig;
  /** Values for settings added later, used for saved configs that predate them (instead of defaultConfig's). */
  legacyDefaults?: Partial<TConfig>;
  validateConfig: (config: unknown) => { valid: boolean; error?: string };
  renderEditor: React.ComponentType<KindergartenEditorProps<TConfig>>;
  renderPrint: React.ComponentType<KindergartenPrintProps<TConfig>>;
  /**
   * The short side panel of the worksheet studio, for activities edited on the page (its presence means the
   * activity has been converted). The Question Bank form keeps using renderEditor.
   */
  renderPanel?: React.ComponentType<KindergartenEditorProps<TConfig>>;
  getSummary?: (config: TConfig, text: string) => string;
  /**
   * True when, with these settings, the activity prints well in half the page width (nothing shrinks or crowds),
   * so it can share a row with the next half-width one. Left out: always full width.
   */
  halfWidth?: (config: TConfig) => boolean;
  /**
   * Smallest print scale this activity can shrink to on a worksheet before text or writing space becomes
   * unusable. Left out: falls back to DEFAULT_MIN_SCALE (0.65).
   */
  minScale?: (config: TConfig) => number;
}

/**
 * Any registered activity, whatever its config. The registry holds plugins with different config
 * types side by side, and an editor's props are contravariant in their config, so no single
 * concrete type (not even `unknown`) can hold them all; each plugin checks its own config.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyActivityPlugin = KindergartenActivityPlugin<any>;

// ---------------- 1. KDG_TRACE_WRITE Config ----------------
export type RulingType = "FOUR_LINE" | "TWO_LINE" | "SINGLE_LINE" | "BOXES";

export interface TraceWriteLineItem {
  promptText: string; // e.g. "A B C D" or "Apple" or "क ख ग घ"
  traceDotted: boolean; // whether to show dotted tracing font or leave guide empty
  repeatCount: number; // how many lines / boxes to provide for student to write
  clipartId?: string; // optional picture printed beside the model word (clipart id or upload URL)
}

export interface TraceWriteConfig {
  rulingType: RulingType;
  fontSizePt: number;
  lines: TraceWriteLineItem[];
  instruction: string;
}

// ---------------- 2. KDG_NUMBER_GRID Config ----------------
export interface NumberGridCell {
  value: number | string;
  isBlank: boolean; // if true, student fills this in
}

export interface NumberGridConfig {
  startNumber: number;
  endNumber: number;
  columns: number; // typically 5 or 10 columns
  /** COLUMN counts down each column (1–10 in the first one); ROW counts across. Saved grids without it are ROW. */
  fillDirection?: "COLUMN" | "ROW";
  /** Counts from high to low (100 → 1). Saved grids without it count up. */
  descending?: boolean;
  step: number;
  cells: NumberGridCell[];
  instruction: string;
}

// ---------------- 3. KDG_PICTURE_MATCH Config ----------------
export interface PictureMatchPair {
  id: string;
  clipartId: string;
  customImageUrl?: string;
  label: string; // e.g. "A" or "Apple"
  matchLabel: string; // right column text e.g. "A"
}

export interface PictureMatchConfig {
  pairs: PictureMatchPair[];
  shuffleRight: boolean;
  leftTitle?: string;
  rightTitle?: string;
  instruction: string;
}

// ---------------- 4. KDG_COUNT_ITEMS Config ----------------
export interface CountItemsConfig {
  clipartId: string;
  customImageUrl?: string;
  count: number; // 1 to 20
  layout: "GRID" | "SCATTERED" | "ROW";
  answerStyle: "SQUARE_BOX" | "CIRCLE" | "CHOICE_OPTIONS";
  choiceOptions?: number[]; // if CHOICE_OPTIONS e.g. [3, 5, 8]
  objectName: string; // e.g. "balloons", "apples"
  instruction: string;
  /** Extra rows printed after the main picture, each with its own count and answer box (SQUARE_BOX only). */
  groups?: { clipartId: string; count: number }[];
}

// ---------------- 5. KDG_CIRCLE_TARGET Config ----------------
export interface CircleTargetRowItem {
  id: string;
  type: "CLIPART" | "TEXT";
  clipartId?: string;
  text?: string;
  isTarget: boolean; // whether this is the answer / odd one
}

export interface CircleTargetRow {
  rowLabel?: string;
  items: CircleTargetRowItem[];
}

export interface CircleTargetConfig {
  mode: "ODD_ONE_OUT" | "FIND_TARGET";
  targetDescription?: string; // e.g. "Circle the letter B" or "Circle the fruits"
  rows: CircleTargetRow[];
  instruction: string;
}

// ---------------- 6. KDG_SEQUENCE_CHAIN Config ----------------
export interface SequenceChainItem {
  value: string;
  isBlank: boolean; // student fills this bubble
}

export interface SequenceChainConfig {
  theme: "CATERPILLAR" | "TRAIN" | "BUBBLES" | "APPLES" | "ICE_CREAM" | "WORM" | "FLOWER" | "BALLOONS" | "STAIRS";
  items: SequenceChainItem[];
  rowBreak?: "TENS"; // start a new row after each ten (…41 | 40…, or …10 | 11…)
  /** Number of figures to split items across for figure themes (ICE_CREAM, FLOWER, BALLOONS, STAIRS); 1–4. */
  figures?: number;
  instruction: string;
}

// ---------------- 7. KDG_MISSING_LETTERS Config ----------------
export interface MissingLettersItem {
  word: string; // e.g. "cat"
  blanks: number[]; // indexes of letters the child must fill in
  clipartId?: string; // picture clue
}
export interface MissingLettersConfig {
  items: MissingLettersItem[];
  hints?: string[]; // letters printed in a "Use these letters" box above the words (a, e, i, o, u)
  instruction: string;
}

// ---------------- 8. KDG_PATTERN Config ----------------
export interface PatternRow {
  unit: string[]; // repeating unit: shape ids (circle, star...) or clipart ids
  repeats: number; // how many times the unit repeats
  blanksAtEnd: number; // how many trailing items the child must draw / complete
}
export interface PatternConfig {
  rows: PatternRow[];
  instruction: string;
}

// ---------------- 9. KDG_PICTURE_SUM Config ----------------
export interface PictureSumRow {
  a: number;
  b: number;
  clipartId: string;
}
export interface PictureSumConfig {
  op: "ADD" | "SUBTRACT";
  rows: PictureSumRow[];
  showPictures: boolean; // picture support under the numbers
  instruction: string;
}

// ---------------- 10. KDG_COMPARE Config ----------------
export type CompareMode = "BIGGER" | "SMALLER" | "TALLER" | "SHORTER" | "MORE" | "FEWER" | "TALLEST_SHORTEST";
export interface CompareRow {
  clipartId: string;
  left: number; // size step (1-5) for size modes, or number of pictures (1-10) for MORE / FEWER
  right: number;
  /** TALLEST_SHORTEST only: 3-5 height steps (1-5), one per picture; falls back to [left, right]. */
  sizes?: number[];
}
export interface CompareConfig {
  mode: CompareMode;
  rows: CompareRow[];
  instruction: string;
}

// ---------------- 11. KDG_COLOUR Config ----------------
export interface ColourItem {
  clipartId: string;
  colour: string; // e.g. "red"
}
export interface ColourConfig {
  items: ColourItem[];
  instruction: string;
}

// ---------------- 12. KDG_JOIN_DOTS Config ----------------
export type JoinDotsShape = "TRIANGLE" | "SQUARE" | "STAR" | "HOUSE" | "STAIRS" | "ZIGZAG" | "CIRCLE";
export interface JoinDotsConfig {
  shape: JoinDotsShape;
  labels: "NUMBERS" | "LETTERS";
  count: number; // number of dots (4-26)
  instruction: string;
}

// ---------------- 13. KDG_TICK_PICTURE Config ----------------
export interface TickPictureRow {
  question: string; // e.g. "Which one starts with b?"
  options: string[]; // clipart ids
  correctIndex: number;
}
export interface TickPictureConfig {
  rows: TickPictureRow[];
  instruction: string;
}

// ---------------- 14. KDG_PREWRITING Config ----------------
export type PreWritingStroke =
  | "STANDING"
  | "SLEEPING"
  | "SLANTING_RIGHT"
  | "SLANTING_LEFT"
  | "ZIGZAG"
  | "CURVES"
  | "WAVES"
  | "LOOPS"
  | "CIRCLES"
  | "STEPS";
export interface PreWritingRow {
  stroke: PreWritingStroke;
}
export interface PreWritingConfig {
  rows: PreWritingRow[];
  instruction: string;
}

// ---------------- 15. KDG_HINDI_VARNAMALA Config ----------------
export interface HindiVarnamalaConfig {
  letters: string[]; // e.g. ["क", "ख", "ग"]
  boxesPerRow: number; // writing boxes after each letter (3–8)
  dotted: boolean; // first box shows a dotted letter to trace
  instruction: string;
}

// ---------------- 16. KDG_HINDI_MISSING Config ----------------
export interface HindiMissingRow {
  text: string; // "क ख ग घ" (a sequence) or "कमला" (a word)
  blanks: number[]; // which boxes the child fills
  clipartId?: string; // picture clue for a word
  answer?: string; // ADD_MATRA: the correct word ("सितार"); text is it without the matra ("सतार")
}
export interface HindiMissingConfig {
  mode: "VARNA" | "MATRA" | "ADD_MATRA"; // ADD_MATRA prints words without the matra for the child to write in
  rows: HindiMissingRow[];
  matra?: string; // ADD_MATRA: the sign being added, e.g. "ि"
  hints: string[]; // letters or matras printed as a help box ("ा ि ी"), may be empty
  instruction: string;
}

// ---------------- 17. KDG_HINDI_FIRST_LETTER Config ----------------
export interface HindiFirstLetterRow {
  clipartId: string;
  word: string; // the picture's name, e.g. "आम"
  choices: string[]; // letters to circle when answerStyle is CIRCLE
}
export interface HindiFirstLetterConfig {
  answerStyle: "WRITE" | "CIRCLE";
  rows: HindiFirstLetterRow[];
  instruction: string;
}

// ---------------- 18. KDG_EVS_SORT Config ----------------
export interface EvsSortItem {
  clipartId: string;
  group: "A" | "B";
}
export interface EvsSortConfig {
  groupA: string; // e.g. "Living"
  groupB: string; // e.g. "Non-living"
  items: EvsSortItem[];
  instruction: string;
}

// ---------------- 19. KDG_EVS_NAME Config ----------------
export interface EvsNameRow {
  clipartId: string;
  name: string; // the right name, e.g. "Elephant"
  choices: string[]; // names to tick when answer is TICK (the right one among them)
}
export interface EvsNameConfig {
  answer: "WRITE" | "TICK" | "CIRCLE"; // CIRCLE: choices print in one line, the child encircles the right one
  rows: EvsNameRow[];
  instruction: string;
}
