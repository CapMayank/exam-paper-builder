export const KINDERGARTEN_QUESTION_TYPES = [
  "KDG_TRACE_WRITE",
  "KDG_NUMBER_GRID",
  "KDG_PICTURE_MATCH",
  "KDG_COUNT_ITEMS",
  "KDG_CIRCLE_TARGET",
  "KDG_SEQUENCE_CHAIN",
  "KDG_MISSING_LETTERS",
  "KDG_FIRST_LETTER",
  "KDG_PATTERN",
  "KDG_PICTURE_SUM",
  "KDG_COMPARE",
  "KDG_COLOUR",
  "KDG_JOIN_DOTS",
  "KDG_TICK_PICTURE",
  "KDG_PREWRITING",
  "KDG_HINDI_VARNAMALA",
  "KDG_HINDI_MISSING",
  "KDG_HINDI_FIRST_LETTER",
  "KDG_HINDI_LETTER_MATCH",
  "KDG_EVS_SORT",
  "KDG_EVS_NAME",
  "KDG_EVS_ODD_ONE",
  "KDG_EVS_HOME",
  "KDG_TEXT_MATCH",
  "KDG_NUMBER_NAME_MATCH",
  "KDG_HINDI_TEXT_MATCH",
  "KDG_HINDI_MATRA_MATCH",
  "KDG_MARK_LETTERS",
  "KDG_JOIN_LETTERS",
  "KDG_ARRANGE_ORDER",
  "KDG_SENTENCE_BLANK",
  "KDG_ANSWER_LINES",
  "KDG_WORD_SEARCH",
  "KDG_COPY_WORD",
  "KDG_NUMBER_NEIGHBOURS",
  "KDG_NUMBER_COMPARE_SIGN",
  "KDG_VERTICAL_SUM",
  "KDG_NUMBER_ORDER",
  "KDG_NUMBER_NAMES",
  "KDG_DRAW_FOR_NUMBER",
  "KDG_SHAPE_SENTENCE",
  "KDG_COUNT_MATCH",
  "KDG_CIRCLE_NUMBER",
  "KDG_HINDI_BARAKHADI",
  "KDG_HINDI_JOIN_LETTERS",
  "KDG_HINDI_SENTENCE_BLANK",
  "KDG_HINDI_UNJUMBLE",
  "KDG_HINDI_ANSWER_LINES",
  "KDG_CUSTOM",
] as const;

export const STANDARD_QUESTION_TYPES = [
  "MCQ",
  "ASSERTION_REASON",
  "TRUE_FALSE",
  "FILL_BLANK",
  "MATCH_COLUMN",
  "VERY_SHORT",
  "SHORT",
  "LONG",
  "CASE_STUDY",
  "UNSEEN_PASSAGE",
  "REFERENCE_CONTEXT",
  "WRITING_SKILL",
  "GRAMMAR",
  "DRAW",
  "MAP_WORK",
] as const;

export const QUESTION_TYPES = [
  ...STANDARD_QUESTION_TYPES,
  ...KINDERGARTEN_QUESTION_TYPES,
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  MCQ: "Multiple choice",
  ASSERTION_REASON: "Assertion & Reason (अभिकथन एवं तर्क)",
  TRUE_FALSE: "True / False",
  FILL_BLANK: "Fill in the blank",
  MATCH_COLUMN: "Match the column (सही जोड़ी मिलाइए)",
  VERY_SHORT: "Very short / One word (अति लघु / एक वाक्य)",
  SHORT: "Short answer",
  LONG: "Long answer",
  CASE_STUDY: "Case study / Multi-part",
  UNSEEN_PASSAGE: "Unseen passage / अपठित गद्यांश-काव्यांश",
  REFERENCE_CONTEXT: "Reference to context / सन्दर्भ-प्रसंग व्याख्या",
  WRITING_SKILL: "Writing skill / रचनात्मक लेखन (पत्र, निबंध, सूचना)",
  GRAMMAR: "Grammar / व्याकरण (निर्देशानुसार)",
  DRAW: "Draw / diagram",
  MAP_WORK: "Map work / मानचित्र कार्य",
  KDG_TRACE_WRITE: "Letter & Word Tracing / 4-Line Writing",
  KDG_NUMBER_GRID: "Number Writing Grid (1 to 50 / 1 to 100)",
  KDG_PICTURE_MATCH: "Picture-to-Alphabet Match",
  KDG_COUNT_ITEMS: "Count Objects & Write/Match",
  KDG_CIRCLE_TARGET: "Circle Target / Odd One Out",
  KDG_SEQUENCE_CHAIN: "Missing Sequence Chain (Caterpillar/Train)",
  KDG_MISSING_LETTERS: "Fill the Missing Letter (with picture)",
  KDG_FIRST_LETTER: "Picture → First Letter",
  KDG_PATTERN: "Complete the Pattern",
  KDG_PICTURE_SUM: "Add / Subtract with Pictures",
  KDG_COMPARE: "Compare: Big / Small, Tall / Short, More / Less",
  KDG_COLOUR: "Colour the Picture",
  KDG_JOIN_DOTS: "Join the Dots (1, 2, 3 or A, B, C)",
  KDG_TICK_PICTURE: "Tick the Correct Picture",
  KDG_PREWRITING: "Pre-Writing Strokes (lines, curves, zig-zag)",
  KDG_HINDI_VARNAMALA: "Varnamala – Trace & Write Hindi Letters",
  KDG_HINDI_MISSING: "Missing Varna / Matra (Hindi)",
  KDG_HINDI_FIRST_LETTER: "Picture → First Letter (Hindi)",
  KDG_HINDI_LETTER_MATCH: "Match Hindi Letter to Picture",
  KDG_EVS_SORT: "Sort into Two Groups (Living / Non-living…)",
  KDG_EVS_NAME: "Name the Picture (GK)",
  KDG_EVS_ODD_ONE: "Odd One Out (GK)",
  KDG_EVS_HOME: "Where Does It Live? (match)",
  KDG_TEXT_MATCH: "Match the Columns (words, letters, opposites)",
  KDG_NUMBER_NAME_MATCH: "Match Numbers / Number Names",
  KDG_HINDI_TEXT_MATCH: "मिलान करो – Letter to Word (Hindi)",
  KDG_HINDI_MATRA_MATCH: "मात्रा मिलाओ – Match the Matra (Hindi)",
  KDG_MARK_LETTERS: "Underline / Circle Letters in Words",
  KDG_JOIN_LETTERS: "Join the Letters to Make a Word",
  KDG_ARRANGE_ORDER: "Write in Alphabetical Order",
  KDG_SENTENCE_BLANK: "Fill in the Blank (sentence)",
  KDG_ANSWER_LINES: "Write the Answer (question & answer line)",
  KDG_WORD_SEARCH: "Word Search",
  KDG_COPY_WORD: "Copy the spelling",
  KDG_NUMBER_NEIGHBOURS: "What Comes After / Before / Between",
  KDG_NUMBER_COMPARE_SIGN: "Put the Correct Sign ( > , < , = )",
  KDG_VERTICAL_SUM: "Sums One Below the Other (+ − ×)",
  KDG_NUMBER_ORDER: "Arrange Numbers in Order",
  KDG_NUMBER_NAMES: "Write the Number Names",
  KDG_DRAW_FOR_NUMBER: "Draw Lines / Objects for the Number",
  KDG_SHAPE_SENTENCE: "Name the Shape (sentence)",
  KDG_COUNT_MATCH: "Match pictures with their count",
  KDG_CIRCLE_NUMBER: "Circle the smallest / largest number",
  KDG_HINDI_BARAKHADI: "बारहखड़ी लिखो (Barakhadi)",
  KDG_HINDI_JOIN_LETTERS: "वर्णों को मिलाकर शब्द बनाइए (Hindi)",
  KDG_HINDI_SENTENCE_BLANK: "सही शब्द से रिक्त स्थान भरिए (Hindi)",
  KDG_HINDI_UNJUMBLE: "अक्षरों को क्रम में लगाकर शब्द (Hindi)",
  KDG_HINDI_ANSWER_LINES: "उत्तर लिखिए – Answer Lines (Hindi)",
  KDG_CUSTOM: "Custom Activity (built from blocks)",
};

import { optionTextOnly, splitOptionFigure } from "./optionFigure";
import {
  detectPaperLanguage as detectPaperLangModule,
  getPaperLocale,
  LOCALES,
  localizeSectionTitle,
  resolveSubjectHeadingLanguage,
  type HeadingLanguage,
  type PaperLanguage,
} from "./localization";

export {
  detectPaperLangModule,
  getPaperLocale,
  LOCALES,
  localizeSectionTitle,
  resolveSubjectHeadingLanguage,
  type HeadingLanguage,
  type PaperLanguage,
};

export const QUESTION_TYPE_LABEL_HINDI: Record<string, string> = {
  MCQ: "सही विकल्प चुनिए",
  ASSERTION_REASON: "अभिकथन एवं तर्क",
  TRUE_FALSE: "सत्य / असत्य",
  FILL_BLANK: "रिक्त स्थानों की पूर्ति",
  MATCH_COLUMN: "सही जोड़ी मिलाइए",
  VERY_SHORT: "अति लघु उत्तरीय प्रश्न (एक शब्द / एक वाक्य)",
  SHORT: "लघु उत्तरीय प्रश्न",
  LONG: "दीर्घ उत्तरीय प्रश्न",
  CASE_STUDY: "केस आधारित / बहु-भागीय प्रश्न",
  UNSEEN_PASSAGE: "अपठित गद्यांश-काव्यांश",
  REFERENCE_CONTEXT: "सन्दर्भ-प्रसंग व्याख्या",
  WRITING_SKILL: "रचनात्मक लेखन (पत्र, निबंध, सूचना)",
  GRAMMAR: "व्याकरण (निर्देशानुसार)",
  DRAW: "चित्रांकन / आरेख",
  MAP_WORK: "मानचित्र कार्य",
};

export const QUESTION_TYPE_LABEL_BILINGUAL: Record<string, string> = {
  MCQ: "Multiple Choice / सही विकल्प चुनिए",
  ASSERTION_REASON: "Assertion & Reason (अभिकथन एवं तर्क)",
  TRUE_FALSE: "True / False (सत्य / असत्य)",
  FILL_BLANK: "Fill in the blank (रिक्त स्थान पूर्ति)",
  MATCH_COLUMN: "Match the column (सही जोड़ी मिलाइए)",
  VERY_SHORT: "Very short / One word (अति लघु / एक वाक्य)",
  SHORT: "Short Answer (लघु उत्तरीय प्रश्न)",
  LONG: "Long Answer (दीर्घ उत्तरीय प्रश्न)",
  CASE_STUDY: "Case Study / केस आधारित प्रश्न",
  UNSEEN_PASSAGE: "Unseen passage / अपठित गद्यांश-काव्यांश",
  REFERENCE_CONTEXT: "Reference to context / सन्दर्भ-प्रसंग व्याख्या",
  WRITING_SKILL: "Writing skill / रचनात्मक लेखन",
  GRAMMAR: "Grammar / व्याकरण",
  DRAW: "Draw / diagram",
  MAP_WORK: "Map work / मानचित्र कार्य",
};

export function getQuestionTypeLabel(
  type?: string | null,
  lang: PaperLanguage = "en"
): string {
  if (!type) return "";
  const locale = getPaperLocale(lang);
  return locale.questionTypes[type] || QUESTION_TYPE_LABEL[type as QuestionType] || type;
}

export const detectPaperLanguage = detectPaperLangModule;

export function getSharedInstruction(
  type?: string | null,
  lang: PaperLanguage = "en"
): string {
  if (!type) return "";
  const locale = getPaperLocale(lang);
  return locale.sharedInstructions[type] || "";
}

export function cleanQuestionStatement(text?: string | null, type?: string | null): string {
  if (!text) return "";
  let cleaned = text.trim();

  // Strip leading question number prefixes like (a), a., 1., (1), i., (i), (क), क.
  cleaned = cleaned.replace(/^[\s\u200B]*(\([A-Za-z0-9ivxIVX\u0900-\u097F]{1,6}\)|(?:[A-Za-z]|\d{1,2}|[ivxIVX]{1,4}|[\u0900-\u097F]{1,2})\s*[.)\]:-])\s*/, "");

  // Strip trailing marks annotations like [1 Mark], [2 Marks], [1 अंक], [1 अङ्कः], [2 अङ्कौ], [3 अङ्काः], (1 Mark), [१ अङ्कः]
  cleaned = cleaned.replace(/\s*[\[(]\s*[\d\u0966-\u096F]+\s*(?:marks?|mark|अङ्क[ःौा]*|अंक|m)\s*[\])]\s*[।.]?\s*$/i, "");

  if (type === "TRUE_FALSE") {
    // English True/False prefixes
    cleaned = cleaned
      .replace(/^(?:state\s+whether\s+(?:the\s+following\s+)?statement\s+is\s+true\s+or\s+false\s*[:.-]?\s*)/i, "")
      .replace(/^(?:state\s+whether\s+(?:the\s+given\s+)?statement\s+is\s+true\s+or\s+false\s*[:.-]?\s*)/i, "")
      .replace(/^(?:state\s+whether\s+true\s+or\s+false\s*[:.-]?\s*)/i, "")
      .replace(/^(?:true\s+or\s+false\s*[:.-]?\s*)/i, "")
      .replace(/^(?:is\s+the\s+following\s+statement\s+true\s+or\s+false\s*\??\s*[:.-]?\s*)/i, "")
      // Hindi True/False prefixes
      .replace(/^(?:बताइए\s+कि\s+निम्नलिखित\s+कथन\s+सत्य\s+है\s+या\s+असत्य\s*[:.-]?\s*)/i, "")
      .replace(/^(?:कथन\s+सत्य\s+है\s+या\s+असत्य\s*(?:लिखिए|बताइए)?\s*[:.-]?\s*)/i, "")
      .replace(/^(?:निम्नलिखित\s+कथनों\s+में\s+से\s+सत्य\s+या\s+असत्य\s*[:.-]?\s*)/i, "")
      .replace(/^(?:सत्य\s*\/\s*असत्य\s*[:.-]?\s*)/i, "")
      .replace(/^(?:सही\s*\/\s*गलत\s*[:.-]?\s*)/i, "")
      // Sanskrit True/False prefixes
      .replace(/^(?:शुद्धवाक्यानां\s+समक्ष(?:म्|ं)\s+['"‘“]?आम्['"’”]?\s+(?:च\s+)?अशुद्धवाक्यानां\s+समक्ष(?:म्|ं)\s+['"‘“]?न['"’”]?\s*(?:इति\s+लिखत)?\s*[:.-]?\s*)/i, "")
      .replace(/^(?:सत्यासत्यं\s+लिखत\s*[:.-]?\s*)/i, "")
      .replace(/^(?:सत्यम्\s*\/\s*असत्यम्\s*[:.-]?\s*)/i, "")
      .replace(/^(?:आम्\s*(?:वा|अथवा|या|\/)\s*न\s*[:.-]?\s*)/i, "");

    // Strip trailing meta-questions/prompts in True/False
    cleaned = cleaned
      .replace(/[\s,;–-]*(?:अयम्\s+आशयः\s+)?सत्यः?\s+अस्ति\s+वा\s*\??\s*[।.]?\s*$/i, "")
      .replace(/[\s,;–-]*सत्य(?:म्|ं)?\s*(?:वा|अथवा|या|\/)\s*असत्य(?:म्|ं)?(?:\s*इति\s+लिखत|\s*लिखत|\s*बताइए)?\s*\??\s*[।.]?\s*$/i, "")
      .replace(/[\s,;–-]*आम्\s*(?:वा|अथवा|या|\/)\s*न(?:\s*इति\s+लिखत)?\s*\??\s*[।.]?\s*$/i, "")
      .replace(/[\s,;–-]*(?:state\s+whether\s+true\s+or\s+false|true\s+or\s+false|is\s+this\s+true\s+or\s+false)\s*\??\s*[.]?\s*$/i, "");
  } else if (type === "FILL_BLANK") {
    // English Fill in the Blanks prefixes
    cleaned = cleaned
      .replace(/^(?:fill\s+in\s+the\s+blanks?(?:\s+with\s+appropriate\s+words?)?\s*[:.-]?\s*)/i, "")
      .replace(/^(?:fill\s+the\s+blanks?\s*[:.-]?\s*)/i, "")
      // Hindi Fill in the Blanks prefixes
      .replace(/^(?:रिक्त\s+स्थान(?:ों)?\s+की\s+पूर्ति\s+कीजिए\s*[:.-]?\s*)/i, "")
      .replace(/^(?:उचित\s+शब्द\s+द्वारा\s+रिक्त\s+स्थान\s+भरिए\s*[:.-]?\s*)/i, "")
      // Sanskrit Fill in the Blanks prefixes
      .replace(/^(?:कोष्ठकेषु\s+प्रदत्तशब्दैः\s+रिक्तस्थानानि\s+पूरयत\s*[:.-]?\s*)/i, "")
      .replace(/^(?:उचितपदैः\s+रिक्तस्थानानि\s+पूरयत\s*[:.-]?\s*)/i, "")
      .replace(/^(?:रिक्तस्थानानि\s+पूरयत\s*[:.-]?\s*)/i, "");

    // Strip trailing meta-prompts in Fill in the Blanks
    cleaned = cleaned
      .replace(/[\s,;–-]*(?:इति\s+)?(?:उचितपदैः\s+|कोष्ठकेषु\s+प्रदत्तशब्दैः\s+)?रिक्तस्थान(?:ं|म्|ानि)?\s*(?:पूरयत|भरिए)\s*[।.]?\s*$/i, "")
      .replace(/[\s,;–-]*(?:fill\s+in\s+the\s+blanks?|fill\s+the\s+blanks?)\s*[.]?\s*$/i, "");

    // Normalize blank lines: 3 or more underscores into standard 8 underscores
    cleaned = cleaned.replace(/_{3,}/g, "________");
  } else if (type === "MCQ") {
    cleaned = cleaned
      .replace(/^(?:choose\s+the\s+correct\s+option\s*[:.-]?\s*)/i, "")
      .replace(/^(?:select\s+the\s+correct\s+answer\s*[:.-]?\s*)/i, "")
      .replace(/^(?:सही\s+विकल्प\s+चुनिए\s*[:.-]?\s*)/i, "")
      .replace(/^(?:सही\s+विकल्प\s+चुनकर\s+लिखिए\s*[:.-]?\s*)/i, "")
      // Sanskrit MCQ prefixes
      .replace(/^(?:उचितविकल्पं\s+चित्वा\s+लिखत\s*[:.-]?\s*)/i, "")
      .replace(/^(?:उचितं\s+विकल्पं\s+चिनुत\s*[:.-]?\s*)/i, "");

    // Strip trailing MCQ instructions
    cleaned = cleaned
      .replace(/[\s,;–-]*(?:इति\s+)?उचित(?:ं|म्)?\s*विकल्प(?:ं|म्)?\s*(?:चित्वा|चिनुत|लिखत)\s*[।.]?\s*$/i, "")
      .replace(/[\s,;–-]*(?:choose|select)\s+(?:the\s+)?correct\s+option\s*[.]?\s*$/i, "");
  }

  return cleaned.trim();
}

export function formatMarksLabel(marks: number, lang: PaperLanguage = "en"): string {
  const locale = getPaperLocale(lang);
  return locale.marksLabel(marks);
}

export function formatExerciseFormula(count: number, marksEach: number, lang: PaperLanguage = "en"): string {
  const locale = getPaperLocale(lang);
  return locale.formulaLabel(count, marksEach);
}

export function getColumnLabels(lang: PaperLanguage = "en"): { colA: string; colB: string } {
  const locale = getPaperLocale(lang);
  return locale.columnLabels;
}

/** How a match question names its two columns: "Column I / II", "Column A / B" or "List I / II". */
export type MatchColumnScheme = "roman" | "letter" | "list";

/** The column names a match question's instruction uses, or null when it names none ("Match the following:"). */
export function matchColumnScheme(text?: string | null): MatchColumnScheme | null {
  const instruction = getMatchColumnInstruction(text);
  if (/\blist[\s-]*(?:i{1,2}|[12])\b/i.test(instruction)) return "list";
  if (/\bcolumn[\s-]*(?:i{1,2}|[12])\b/i.test(instruction)) return "roman";
  if (/\bcolumn[\s-]*[ab]\b/i.test(instruction)) return "letter";
  return null;
}

const SCHEME_NAMES: Record<MatchColumnScheme, [string, string]> = {
  roman: ["Column I", "Column II"],
  letter: ["Column A", "Column B"],
  list: ["List I", "List II"],
};

/**
 * Headings for a match table, in the words the question uses: "Match Column I with Column II" gets a table headed
 * Column I / Column II, not Column A / Column B. A question naming no columns keeps the language's own headings;
 * Hindi and Sanskrit papers always keep theirs.
 */
export function matchColumnLabels(text: string | null | undefined, lang: PaperLanguage = "en"): { colA: string; colB: string } {
  const base = getColumnLabels(lang);
  const scheme = matchColumnScheme(text);
  if (!scheme || lang === "hi" || lang === "sa") return base;
  const [a, b] = SCHEME_NAMES[scheme];
  if (lang === "bilingual") return { colA: `स्तम्भ 'अ' (${a})`, colB: `स्तम्भ 'ब' (${b})` };
  return { colA: a, colB: b };
}

/** Rewrites the column names in a line ("Match the items in Column A with Column B") to the given scheme. */
export function alignColumnNames(text: string, scheme: MatchColumnScheme | null): string {
  if (!scheme) return text;
  const [first, second] = SCHEME_NAMES[scheme];
  return text.replace(/\b(column|list)([\s-]*)(ii|i|a|b|1|2)\b/gi, (_m, _word, _sep, token: string) =>
    /^(ii|b|2)$/i.test(token) ? second : first,
  );
}

export function isKindergartenType(type?: string | null): boolean {
  if (!type) return false;
  return (
    type === "KDG_TRACE_WRITE" ||
    type === "KDG_NUMBER_GRID" ||
    type === "KDG_PICTURE_MATCH" ||
    type === "KDG_COUNT_ITEMS" ||
    type === "KDG_CIRCLE_TARGET" ||
    type === "KDG_SEQUENCE_CHAIN" ||
    type.startsWith("KDG_")
  );
}

export function isPrePrimaryClass(className?: string | null): boolean {
  if (!className) return false;
  const order = inferClassOrder(className);
  return order <= 0;
}

export function isMcqLikeType(type?: string | null): boolean {
  return type === "MCQ" || type === "ASSERTION_REASON";
}

export function isSubpartQuestionType(type?: string | null): boolean {
  return type === "CASE_STUDY" || type === "UNSEEN_PASSAGE" || type === "REFERENCE_CONTEXT";
}

export function canHaveSubparts(type?: string | null): boolean {
  if (!type) return true;
  return type !== "MCQ" && type !== "TRUE_FALSE" && type !== "ASSERTION_REASON";
}

export interface MatchColumnPair {
  left: string;
  right: string;
}

export function cleanMatchItem(text: string): string {
  if (!text) return "";
  return text
    .replace(/^[\s\u200B]*(\([A-Za-z0-9ivxIVX\u0900-\u097F]{1,6}\)|(?:[A-Za-z]|\d{1,2}|[ivxIVX]{1,4}|[\u0900-\u097F]{1,2})\s*[.)\]:-])\s*/, "")
    .trim();
}

/**
 * Strips redundant leading choice labels ((a), (A), a., 1., iv.) and unescaped LaTeX formatting macros
 * from multiple choice and objective question options without stripping legitimate English words
 * like Observation:, Definition:, Assertion:, Reason:, etc.
 */
export function cleanOptionText(text?: string | null): string {
  if (!text) return "";
  let s = text
    .replace(/^[\s\u200B]*(\([A-Za-z0-9ivxIVX\u0900-\u097F]{1,6}\)|(?:[A-Za-z]|\d{1,2}|[ivxIVX]{1,4}|[\u0900-\u097F]{1,2})\s*[.)\]:-])\s*/, "")
    .trim();
  // Strip raw unescaped LaTeX formatting macros that leaked outside $...$ only if string has no math delimiters
  if (!s.includes("$")) {
    s = s
      .replace(/\\text\{([^}]+)\}/g, "$1")
      .replace(/\\mathrm\{([^}]+)\}/g, "$1")
      .replace(/\\textit\{([^}]+)\}/g, "$1")
      .replace(/\\textbf\{([^}]+)\}/g, "$1")
      .replace(/\\operatorname\{([^}]+)\}/g, "$1");
  }
  return s;
}

/**
 * Splits a string by the first occurrence of one of the delimiters,
 * but ONLY if the delimiter is strictly outside LaTeX math mode ($...$ or $$...$$).
 */
export function splitOutsideMath(str: string, delimiters: string[]): [string, string] | null {
  if (!str) return null;
  let inInline = false;
  let inDisplay = false;
  let i = 0;

  while (i < str.length) {
    if (str.slice(i, i + 2) === "$$") {
      inDisplay = !inDisplay;
      i += 2;
      continue;
    }
    if (str[i] === "$" && !inDisplay && (i === 0 || str[i - 1] !== "\\")) {
      inInline = !inInline;
      i += 1;
      continue;
    }
    if (!inInline && !inDisplay) {
      for (const delim of delimiters) {
        if (str.slice(i, i + delim.length) === delim) {
          return [str.slice(0, i), str.slice(i + delim.length)];
        }
      }
    }
    i++;
  }
  return null;
}

const COLUMN_I_HEADER = /\bcolumn\s*(?:i\b|a\b|1\b)|स्तम्भ\s*['"]?(?:अ|1)['"]?|खण्ड\s*['"]?(?:क|1)['"]?/i;
const COLUMN_II_HEADER = /\bcolumn\s*(?:ii\b|b\b|2\b)|स्तम्भ\s*['"]?(?:ब|2)['"]?|खण्ड\s*['"]?(?:ख|2)['"]?/i;

/**
 * Which column a header line opens: "II", "I", or null when the line is not a header. A line naming both columns
 * ("Match the items in Column A with ... Column B:") is the instruction, not a header.
 */
export function isColumnHeaderLine(line: string): "I" | "II" | null {
  const ii = COLUMN_II_HEADER.test(line);
  // strip Column II mentions before testing Column I, so "Column II" is never read as "Column I"
  const i = COLUMN_I_HEADER.test(line.replace(new RegExp(COLUMN_II_HEADER.source, "gi"), " "));
  if (ii && i) return null;
  if (ii) return "II";
  if (i) return "I";
  return null;
}

export function extractColumnIItems(text?: string | null): string[] {
  if (!text) return [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items: string[] = [];
  let inColumnI = false;
  let hasExplicitColumnI = false;


  for (const line of lines) {
    // Check col2 first so 'Column II' is never matched as 'Column I'
    if (isColumnHeaderLine(line) === "II") {
      inColumnI = false;
      if (hasExplicitColumnI) {
        break; // Stop collecting Column I items once Column II is reached
      }
      continue;
    }
    if (isColumnHeaderLine(line) === "I") {
      inColumnI = true;
      hasExplicitColumnI = true;
      continue;
    }

    const isItemLine = /^(\([A-Za-z0-9ivxIVX\u0900-\u097F]+\)|[A-Za-z0-9ivxIVX\u0900-\u097F]+[.)\]:-])\s+/.test(line);
    if (hasExplicitColumnI) {
      if (inColumnI) {
        items.push(cleanMatchItem(line));
      }
    } else if (isItemLine) {
      items.push(cleanMatchItem(line));
    }
  }
  return items;
}

export function extractColumnIIItems(text?: string | null): string[] {
  if (!text) return [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items: string[] = [];
  let inColumnII = false;


  for (const line of lines) {
    if (isColumnHeaderLine(line) === "II") {
      inColumnII = true;
      continue;
    }
    // If another column header or new section appears, stop
    if (inColumnII && isColumnHeaderLine(line) === "I") {
      break;
    }

    if (inColumnII) {
      const isItemLine = /^(\([A-Za-z0-9ivxIVX\u0900-\u097F]+\)|[A-Za-z0-9ivxIVX\u0900-\u097F]+[.)\]:-])\s+/.test(line);
      if (isItemLine) {
        items.push(cleanMatchItem(line));
      } else if (!line.toLowerCase().startsWith("options") && !line.toLowerCase().startsWith("उत्तर") && !line.toLowerCase().startsWith("answer")) {
        items.push(cleanMatchItem(line));
      }
    }
  }
  return items;
}

export function getMatchColumnInstruction(text?: string | null): string {
  if (!text) return "Match the items in Column I with Column II:";
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return "Match the items in Column I with Column II:";

  const instructionLines: string[] = [];
  for (const line of lines) {
    if (
      isColumnHeaderLine(line) !== null ||
      /^(\([A-Za-z0-9ivxIVX\u0900-\u097F]+\)|[A-Za-z0-9ivxIVX\u0900-\u097F]+[.)\]:-])\s+/.test(line)
    ) {
      break;
    }
    instructionLines.push(line);
  }
  const result = instructionLines.join(" ").trim();
  return result || lines[0];
}

export function serializeMatchColumnPair(left: string, right: string): string {
  return `${left.trim()} ||| ${right.trim()}`;
}

export function parseMatchColumnPairs(
  options: string[] = [],
  questionText?: string | null,
  explanation?: string | null,
): MatchColumnPair[] {
  const opts = Array.isArray(options) ? options : [];

  // Dedicated pair delimiters including equals, colons, and arrows
  const PAIR_DELIMITERS = [" ||| ", "|||", " :: ", "::", " : ", ": ", " → ", "→", " -> ", "->", " = ", "=", " - "];

  // 1. Explicit serialized pairs with triple pipes (e.g. from QuestionForm)
  const hasTriplePipe = opts.some((opt) => typeof opt === "string" && opt.includes("|||"));
  if (hasTriplePipe) {
    return opts
      .map((opt) => {
        const parts = splitOutsideMath(String(opt), [" ||| ", "|||"]);
        if (parts) {
          return { left: cleanMatchItem(parts[0]), right: cleanMatchItem(parts[1]) };
        }
        return { left: cleanMatchItem(String(opt)), right: "" };
      })
      .filter((p) => p.left || p.right);
  }

  // 2. Check if options themselves are paired strings with other standard delimiters
  const hasDelimitedOptions = opts.some((opt) => {
    if (typeof opt !== "string") return false;
    // Don't treat MCQ combination strings like "(a) A-ii, B-i" as pairs
    if (/^[A-D]\s*[-=]\s*|\([a-d]\)\s*[A-Z]-/i.test(opt.trim())) return false;
    return splitOutsideMath(opt, PAIR_DELIMITERS) !== null;
  });

  if (hasDelimitedOptions) {
    return opts
      .map((opt) => {
        const str = String(opt);
        const parts = splitOutsideMath(str, PAIR_DELIMITERS);
        if (parts) {
          return { left: cleanMatchItem(parts[0]), right: cleanMatchItem(parts[1]) };
        }
        return { left: cleanMatchItem(str), right: "" };
      })
      .filter((p) => p.left || p.right);
  }

  // 3. Check if question text defines Column I and/or Column II items
  const colIItems = questionText ? extractColumnIItems(questionText) : [];
  const colIIItems = questionText ? extractColumnIIItems(questionText) : [];

  // 3a. Both Column I and Column II extracted directly from text
  if (colIItems.length > 0 && colIIItems.length > 0) {
    const maxLen = Math.max(colIItems.length, colIIItems.length);
    const pairs: MatchColumnPair[] = [];
    for (let i = 0; i < maxLen; i++) {
      pairs.push({
        left: colIItems[i] ?? "",
        right: colIIItems[i] ?? "",
      });
    }
    return pairs;
  }

  // 3b. Column I in text, Column II provided in options
  if (colIItems.length > 0 && opts.length > 0) {
    // Check if options are MCQ match combination strings like "(a) A-ii, B-i"
    const isMcqOptions = opts.every((opt) => /^[A-D]\s*[-=]\s*|\([a-d]\)\s*[A-Z]-/i.test(String(opt).trim()));
    if (!isMcqOptions) {
      const maxLen = Math.max(colIItems.length, opts.length);
      const pairs: MatchColumnPair[] = [];
      for (let i = 0; i < maxLen; i++) {
        pairs.push({
          left: colIItems[i] ?? `Item ${i + 1}`,
          right: opts[i] !== undefined ? cleanMatchItem(String(opts[i])) : "",
        });
      }
      return pairs;
    }
  }

  // 4. Fallback if options was empty but text had Column I
  if (colIItems.length > 0) {
    return colIItems.map((item) => ({
      left: item,
      right: "",
    }));
  }

  // 5. Intelligent Fallback: Check if explanation contains matching pairs
  // e.g. "(A) \int ... = sin^-1(x/a) + C, which matches (iv). (B) \int ... = ..."
  if (explanation) {
    const recovered = extractMatchPairsFromExplanation(explanation);
    if (recovered.length > 0) {
      return recovered;
    }
  }

  // 6. Intelligent Fallback: Check if questionText has embedded pairing statements
  if (questionText) {
    const recoveredFromText = extractMatchPairsFromExplanation(questionText);
    if (recoveredFromText.length > 0) {
      return recoveredFromText;
    }
  }

  return [];
}

/**
 * Extracts matching pairs from unstructured explanation or free-text solution breakdowns.
 * Supports patterns like:
 *   "(A) Left concept = Right definition, which matches (iv)"
 *   "(A) Formula -> Evaluated expression"
 *   "(1) Item A :: Definition A"
 */
export function extractMatchPairsFromExplanation(explanation?: string | null): MatchColumnPair[] {
  if (!explanation) return [];
  const text = String(explanation).trim();
  if (!text) return [];

  // Match items starting with (A), (B), (C), (D) or A., B., C., D. or (1), (2), (3), (4)
  const regex = /(?:^|\s|\n)(?:\(([A-Da-d1-6])\)|([A-Da-d1-6])[.)\]:])\s+([^\n\r]+?)(?=(?:(?:\s|\n)(?:\([A-Da-d1-6]\)|[A-Da-d1-6][.)\]:])\s+)|$)/g;
  const matches = [...text.matchAll(regex)];

  if (matches.length >= 2) {
    const pairs: MatchColumnPair[] = [];
    for (const m of matches) {
      const full = m[3].trim();
      // Try to split on '=' or 'which matches' or 'matches' or '->' or '::' or 'corresponds to'
      const splitPoint = full.match(/\s*(?:which matches|matches|corresponds to|=|->|→|::)\s*/i);
      if (splitPoint && splitPoint.index !== undefined && splitPoint.index > 0) {
        const left = full.substring(0, splitPoint.index).trim();
        let right = full.substring(splitPoint.index + splitPoint[0].length).trim();
        // Strip trailing match indicators like ", which matches (iv)" or " (iv)" or trailing periods
        right = right.replace(/,?\s*(?:which matches|matches|corresponds to)\s*\(?[ivx0-9]+\)?[\s.]*$/i, "").trim();
        right = right.replace(/\.\s*$/, "").trim();
        if (left && right) {
          pairs.push({ left: cleanMatchItem(left), right: cleanMatchItem(right) });
        }
      }
    }
    if (pairs.length >= 2) {
      return pairs;
    }
  }

  return [];
}

/**
 * Permutes Column B items across matching pairs so that no answer is displayed
 * directly adjacent to its corresponding Column A item, eliminating answer leakage.
 * Generates the strictly mapped answer key string.
 */
export type DerangedMatchColumnResult = MatchColumnPair[] & {
  pairs: MatchColumnPair[];
  answerKey: string;
};

export function derangeMatchColumnPairs(pairs: MatchColumnPair[]): DerangedMatchColumnResult {
  if (!pairs || pairs.length <= 1) {
    const list = pairs || [];
    const res = [...list] as DerangedMatchColumnResult;
    res.pairs = list;
    res.answerKey = list && list.length === 1 ? "(A) → (i)" : "";
    return res;
  }

  const n = pairs.length;
  const letters = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  const romans = ["(i)", "(ii)", "(iii)", "(iv)", "(v)", "(vi)", "(vii)", "(viii)", "(ix)", "(x)"];

  // Derangement mapping: target column B index for left[i] is (i + 1) % n
  // Therefore column B at position j contains the answer for item (j - 1 + n) % n
  const derangedPairs: MatchColumnPair[] = pairs.map((pair, j) => {
    const origSourceIdx = (j - 1 + n) % n;
    return {
      left: pair.left,
      right: pairs[origSourceIdx].right,
    };
  });

  const keyParts = pairs.map((_, i) => {
    const targetColBIdx = (i + 1) % n;
    const colALabel = `(${letters[i] ?? i + 1})`;
    const colBLabel = romans[targetColBIdx] ?? `(${targetColBIdx + 1})`;
    return `${colALabel} → ${colBLabel}`;
  });

  const result = [...derangedPairs] as DerangedMatchColumnResult;
  result.pairs = derangedPairs;
  result.answerKey = keyParts.join(", ");
  return result;
}

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const EXAM_TYPES = ["UNIT_TEST", "QUARTERLY", "HALF_YEARLY", "PRE_BOARD", "ANNUAL"] as const;
export type ExamType = (typeof EXAM_TYPES)[number];
export const EXAM_TYPE_LABEL: Record<ExamType, string> = {
  UNIT_TEST: "Unit Test",
  QUARTERLY: "Quarterly",
  HALF_YEARLY: "Half Yearly",
  PRE_BOARD: "Pre-Board",
  ANNUAL: "Annual",
};

export function inferExamTypeFromText(text?: string | null): ExamType | null {
  if (!text) return null;
  const lower = text.toLowerCase();
  if (/pre[-_\s]?board/.test(lower)) return "PRE_BOARD";
  if (lower.includes("half-yearly") || lower.includes("half yearly") || lower.includes("half_yearly") || lower.includes("mid-term") || lower.includes("mid term") || lower.includes("term 1") || lower.includes("term-1")) {
    return "HALF_YEARLY";
  }
  if (lower.includes("quarterly") || lower.includes("periodic")) {
    return "QUARTERLY";
  }
  // After "quarterly" so that "Quarterly Unit Test 1" stays a Quarterly paper.
  if (lower.includes("unit test") || lower.includes("unit-test") || lower.includes("unit_test") || /cycle test/.test(lower)) {
    return "UNIT_TEST";
  }
  if (lower.includes("annual") || lower.includes("final exam") || lower.includes("board exam") || lower.includes("term 2") || lower.includes("term-2")) {
    return "ANNUAL";
  }
  return null;
}

export function resolvePaperExamType(paper: {
  examType?: string | null;
  title?: string | null;
  blueprint?: { examType?: string | null } | null;
}): ExamType {
  // 1. Primary Source of Truth: Blueprint
  if (paper.blueprint?.examType && (EXAM_TYPES as readonly string[]).includes(paper.blueprint.examType)) {
    return paper.blueprint.examType as ExamType;
  }
  // 2. Direct paper field (for standalone papers or during initial paper import)
  if (paper.examType && (EXAM_TYPES as readonly string[]).includes(paper.examType)) {
    return paper.examType as ExamType;
  }
  // 3. Fallback inference from title only if neither blueprint nor paper record has an exam type
  const inferred = inferExamTypeFromText(paper.title);
  if (inferred) return inferred;

  return "ANNUAL";
}

const MCQ_LETTERS = "ABCDEF";

/** An option's text (no figure marker) and figure, for an answer that points at it. */
function optionAt(options: string[], idx: number): { optionText?: string; optionFigure?: string } {
  const raw = options[idx];
  if (!raw) return { optionText: undefined };
  const { figure, text } = splitOptionFigure(raw);
  const t = cleanOptionText(text);
  return { optionText: t || undefined, ...(figure ? { optionFigure: figure } : {}) };
}

export function normalizeMcqAnswer(
  rawAnswer: string | null | undefined,
  options: string[] = [],
): { letter: string; optionText?: string; optionFigure?: string; display: string } {
  const trimmed = (rawAnswer ?? "").trim();
  if (!trimmed) return { letter: "", optionText: undefined, display: "—" };

  // Strip surrounding parentheses, trailing dot/paren, or "Option " prefix
  const cleaned = trimmed
    .replace(/^option\s+/i, "")
    .replace(/^\(([a-zA-Z0-9])\)$/, "$1")
    .replace(/^([a-zA-Z0-9])[.)]$/, "$1")
    .trim();

  if (cleaned.length === 1) {
    const upper = cleaned.toUpperCase();
    const idx = MCQ_LETTERS.indexOf(upper);
    if (idx >= 0) {
      return {
        letter: upper,
        ...optionAt(options, idx),
        display: `(${upper})`,
      };
    }
    const num = parseInt(cleaned, 10);
    if (!isNaN(num) && num >= 1 && num <= MCQ_LETTERS.length) {
      const letter = MCQ_LETTERS[num - 1];
      return {
        letter,
        ...optionAt(options, num - 1),
        display: `(${letter})`,
      };
    }
  }

  // Check if answer starts with a choice prefix like "(b) \text{cry}1\text{Ab}" or "(b) cry1Ab" or "b) cry1Ab" or "Option C: cry1Ab"
  const prefixMatch =
    cleaned.match(/^[\s\u200B]*\(([a-zA-Z0-9])\)\s*(.*)$/) ||
    cleaned.match(/^[\s\u200B]*([a-zA-Z0-9])[.)\]:-]\s*(.*)$/);
  if (prefixMatch) {
    const candidateLetter = prefixMatch[1].toUpperCase();
    const idx = MCQ_LETTERS.indexOf(candidateLetter);
    if (idx >= 0) {
      return {
        letter: candidateLetter,
        ...(options[idx] ? optionAt(options, idx) : { optionText: cleanOptionText(prefixMatch[2]) }),
        display: `(${candidateLetter})`,
      };
    }
  }

  // Match against option text
  const cleanTrimmed = cleanOptionText(trimmed).toLowerCase();
  const matchIdx = cleanTrimmed
    ? options.findIndex((o) => cleanOptionText(optionTextOnly(o)).trim().toLowerCase() === cleanTrimmed)
    : -1;
  if (matchIdx >= 0 && matchIdx < MCQ_LETTERS.length) {
    const letter = MCQ_LETTERS[matchIdx];
    return {
      letter,
      ...optionAt(options, matchIdx),
      display: `(${letter})`,
    };
  }

  return {
    letter: cleaned.toUpperCase(),
    optionText: undefined,
    display: trimmed.startsWith("(") ? trimmed : `(${trimmed.toUpperCase()})`,
  };
}

/**
 * The letter (A-F) an MCQ answer points to, for storing one convention everywhere. AI models often answer with the
 * option text ("Cytokinin") instead of a letter; an exact option-text match wins over reading a short answer as a
 * number, so answer "3" with options ["10", "3", ...] means B, not C. Returns the answer unchanged when it matches nothing.
 */
export function canonicalMcqAnswer(answer: string | null | undefined, options: string[] = []): string {
  const raw = (answer ?? "").trim();
  if (!raw || options.length === 0) return answer ?? "";
  const target = cleanOptionText(raw).trim().toLowerCase();
  const byText = target ? options.findIndex((o) => cleanOptionText(optionTextOnly(o)).trim().toLowerCase() === target) : -1;
  if (byText >= 0 && byText < MCQ_LETTERS.length) return MCQ_LETTERS[byText];
  const idx = MCQ_LETTERS.indexOf(normalizeMcqAnswer(raw, options).letter);
  return idx >= 0 && idx < options.length ? MCQ_LETTERS[idx] : answer ?? "";
}

/** Blueprint.curriculumMode of the hidden blueprint behind a Nursery / LKG / UKG worksheet (no blueprint or book needed by the teacher). */
export const WORKSHEET_MODE = "KG_WORKSHEET";
export const KG_CLASSES = ["Nursery", "LKG", "UKG"] as const;
export const KG_SUBJECTS = ["English", "Mathematics", "Hindi", "General Knowledge", "Rhymes & Activities"] as const;

/** Nursery, LKG and UKG worksheets are printed as full A4 portrait pages; everything else defaults to the folded booklet. */
export function defaultLayoutForClass(className?: string | null): "PAGE" | "BOOKLET_A4" {
  return isPrePrimaryClass(className) ? "PAGE" : "BOOKLET_A4";
}

export const LAYOUTS = ["BOOKLET_A4", "BOOKLET", "PAGE"] as const;
export type Layout = (typeof LAYOUTS)[number];
export const LAYOUT_LABEL: Record<Layout, string> = {
  BOOKLET_A4: "Booklet (A4 sheets folded to A5, 4 sides per sheet)",
  BOOKLET: "Booklet (A3 sheets folded to A4, 4 sides per sheet)",
  PAGE: "Single pages (A4 portrait)",
};

export const isBookletLayout = (layout?: string | null): boolean =>
  layout === "BOOKLET" || layout === "BOOKLET_A4";

export const DEFAULT_SCHOOL_NAME = "Sarvodaya English Higher Secondary School, Lakhnadon";
export const SCHOOL_FULL_NAME = DEFAULT_SCHOOL_NAME;
export const SCHOOL_DISPLAY_NAME = "Sarvodaya Higher Secondary School, Lakhnadon";
export const SCHOOL_SHORT_NAME = "Sarvodaya H.S. School";
export const SCHOOL_LOCATION = "Lakhnadon";
export const SCHOOL_ESTABLISHED = "Established 2002 · Lakhnadon";
export const SCHOOL_MOTTO_HI = "तमसो माँ ज्योतिर्गमय";
export const SCHOOL_MOTTO_EN = "Lead us from darkness to light";
export const DEFAULT_SCHOOL_LOGO = "/school-logo.png";
/** Printed on the exam date sheet header and footer. */
export const SCHOOL_PRINT_NAME = "Sarvodaya English Higher Secondary School";
export const SCHOOL_ADDRESS = "Vinoba Bhave Ward No. 05, Lakhnadon, 480886, Seoni, MP, India";
export const SCHOOL_PHONES = "8989646850, 9425888317";
export const SCHOOL_WEBSITE = "www.sarvodayaschool.co.in";
export const SCHOOL_EMAIL = "sarvodaya816@gmail.com";
export const SCHOOL_DISE_CODE = "23440600816";
export const SCHOOL_CODE = "772070";
export const SCHOOL_AFFILIATION = "Affiliated to MPBSE";
export const SCHOOL_ESTABLISHED_YEAR = 2002;

export const PRINT_DENSITIES = ["COMPACT", "STANDARD", "COMFORTABLE"] as const;
export type PrintDensity = (typeof PRINT_DENSITIES)[number];
export const PRINT_DENSITY_LABEL: Record<PrintDensity, string> = {
  COMPACT: "Compact (tight spacing, min 9pt)",
  STANDARD: "Standard (default board layout)",
  COMFORTABLE: "Comfortable (generous spacing)",
};
export const DEFAULT_PRINT_DENSITY: PrintDensity = "STANDARD";

/** Board style: question numbers run through the whole paper, never restarting at a section. */
export const NUMBERING_STYLES = ["CONTINUOUS", "PREFIXED"] as const;
export type NumberingStyle = (typeof NUMBERING_STYLES)[number];
export const NUMBERING_STYLE_LABEL: Record<NumberingStyle, string> = {
  CONTINUOUS: "Continuous (1, 2, 3...)",
  PREFIXED: "Prefixed (Q.1, Q.2, Q.3...)",
};
export const DEFAULT_NUMBERING_STYLE: NumberingStyle = "CONTINUOUS";

/** An incoming numbering style with the retired section-relative style mapped to continuous; other values pass through. */
export function retiredNumberingStyle(value: unknown): unknown {
  return value === "SECTION_RELATIVE" ? DEFAULT_NUMBERING_STYLE : value;
}

/** A stored numbering style as print uses it: the retired section-relative style, or anything unknown, is continuous. */
export function normalizeNumberingStyle(value: unknown): NumberingStyle {
  return (NUMBERING_STYLES as readonly unknown[]).includes(value) ? (value as NumberingStyle) : DEFAULT_NUMBERING_STYLE;
}

export function formatQuestionNumber(
  arg0: number | string,
  arg1?: string | number | null,
  arg2?: string,
  arg3?: number,
): string {
  let num: number;
  let style: string;
  let secLetter: string | undefined;
  let secIdx: number | undefined;

  if (typeof arg0 === "string" && (typeof arg1 === "number" || arg1 === undefined)) {
    // layout.ts style signature: (style, globalIdx, sectionLetter, sectionIdx)
    style = arg0;
    num = (arg1 ?? 0) + 1;
    secLetter = arg2;
    secIdx = arg3 !== undefined ? arg3 + 1 : num;
  } else {
    // constants.ts style signature: (num, numberingStyle, sectionLetter, sectionIndex)
    num = typeof arg0 === "number" ? (arg0 === 0 ? 1 : arg0) : 1;
    style = (arg1 as string) || "CONTINUOUS";
    secLetter = arg2;
    secIdx = arg3 != null ? (arg3 === 0 ? 1 : arg3) : num;
  }

  void secLetter;
  void secIdx;
  if (style === "PREFIXED") return `Q.${num}`;
  return `${num}.`;
}

export const MARKS_STYLES = ["INLINE", "RIGHT_COLUMN", "SUPPRESSED"] as const;
export type MarksStyle = (typeof MARKS_STYLES)[number];
export const MARKS_STYLE_LABEL: Record<MarksStyle, string> = {
  INLINE: "Inline [3 Marks]",
  RIGHT_COLUMN: "Right margin column",
  SUPPRESSED: "Suppressed (in section header)",
};
export const DEFAULT_MARKS_STYLE: MarksStyle = "INLINE";

export const DEFAULT_ACADEMIC_SESSION = "2026–27";
export const ACADEMIC_SESSIONS = [
  "2023–24",
  "2024–25",
  "2025–26",
  "2026–27",
  "2027–28",
] as const;
export type AcademicSession = (typeof ACADEMIC_SESSIONS)[number];


export const MAX_OPTIONS = 6;
export const MIN_OPTIONS = 2;

export const USER_ROLES = ["SUPER_ADMIN", "ADMIN", "TEACHER", "EXAM_CELL"] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const USER_ROLE_LABEL: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Administrator",
  ADMIN: "Administrator",
  TEACHER: "Teacher",
  EXAM_CELL: "Exam Cell",
};

/** School exam time: 3 hours for Classes 9–12, 2½ hours for Nursery to Class 8. */
export function defaultExamDurationMin(className?: string | null): number {
  return className && inferClassOrder(className) >= 9 ? 180 : 150;
}

export function inferClassOrder(name: string): number {
  const lower = name.trim().toLowerCase();
  if (lower.includes("playgroup") || lower.includes("pre-nursery") || lower.includes("prenursery")) return -3;
  if (lower.includes("nursery")) return -2;
  if (
    lower.includes("lkg") ||
    lower.includes("l.k.g") ||
    lower.includes("kg 1") ||
    lower.includes("kg-1") ||
    lower.includes("kg1") ||
    lower.includes("kg i") ||
    lower.includes("lower kg") ||
    lower.includes("pp-1") ||
    lower.includes("pp1")
  ) {
    return -1;
  }
  if (
    lower.includes("ukg") ||
    lower.includes("u.k.g") ||
    lower.includes("kg 2") ||
    lower.includes("kg-2") ||
    lower.includes("kg2") ||
    lower.includes("kg ii") ||
    lower.includes("upper kg") ||
    lower.includes("pp-2") ||
    lower.includes("pp2")
  ) {
    return 0;
  }
  const numMatch = lower.match(/\b(1[0-2]|[1-9])\b/);
  if (numMatch) return Number(numMatch[1]);
  // Roman numeral fallback
  const romanMap: Array<[RegExp, number]> = [
    [/\bxii\b/, 12],
    [/\bxi\b/, 11],
    [/\bx\b/, 10],
    [/\bix\b/, 9],
    [/\bviii\b/, 8],
    [/\bvii\b/, 7],
    [/\bvi\b/, 6],
    [/\bv\b/, 5],
    [/\biv\b/, 4],
    [/\biii\b/, 3],
    [/\bii\b/, 2],
    [/\bi\b/, 1],
  ];
  for (const [re, val] of romanMap) {
    if (re.test(lower)) return val;
  }
  return 99;
}

export function sortClassNames(names: string[]): string[] {
  return [...names].sort((a, b) => {
    const orderA = inferClassOrder(a);
    const orderB = inferClassOrder(b);
    if (orderA !== orderB) return orderA - orderB;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  });
}

