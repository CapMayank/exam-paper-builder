import {
  BILINGUAL_DICTIONARY,
  ENGLISH_DICTIONARY,
  HINDI_DICTIONARY,
  LOCALES,
  localizeSectionTitle,
  SANSKRIT_DICTIONARY,
  toDevanagariLetter,
} from "./dictionaries";
import type { PaperLanguage, PaperLocaleDictionary } from "./types";

export * from "./types";
export * from "./dictionaries";

export function getPaperLocale(lang?: string | null): PaperLocaleDictionary {
  if (lang === "sa") return SANSKRIT_DICTIONARY;
  if (lang === "hi") return HINDI_DICTIONARY;
  if (lang === "bilingual") return BILINGUAL_DICTIONARY;
  return ENGLISH_DICTIONARY;
}

const SANSKRIT_KEYWORDS: RegExp[] = [
  /इति(?=[^\u0900-\u097F]|$)/,
  /अस्ति(?=[^\u0900-\u097F]|$)/,
  /भवति(?=[^\u0900-\u097F]|$)/,
  /कुरुत(?=[^\u0900-\u097F]|$)/,
  /लिखत(?=[^\u0900-\u097F]|$)/,
  /सन्ति(?=[^\u0900-\u097F]|$)/,
  /पठति(?=[^\u0900-\u097F]|$)/,
  /गच्छति(?=[^\u0900-\u097F]|$)/,
  /पिबति(?=[^\u0900-\u097F]|$)/,
  /आसीत्(?=[^\u0900-\u097F]|$)/,
  /चित्वा(?=[^\u0900-\u097F]|$)/,
  /पूरयत(?=[^\u0900-\u097F]|$)/,
  /चिनुत(?=[^\u0900-\u097F]|$)/,
  /किम्(?=[^\u0900-\u097F]|$)/,
  /कस्य(?=[^\u0900-\u097F]|$)/,
  /कस्याः(?=[^\u0900-\u097F]|$)/,
  /केन(?=[^\u0900-\u097F]|$)/,
  /कस्मै(?=[^\u0900-\u097F]|$)/,
  /कुतः(?=[^\u0900-\u097F]|$)/,
  /कीदृश/,
  /कति(?=[^\u0900-\u097F]|$)/,
  /अधोलिखित/,
  /पाठे(?=[^\u0900-\u097F]|$)/,
  /पाठस्य(?=[^\u0900-\u097F]|$)/,
  /संस्कृत/,
  /शेमुषी/,
  /रुचिरा/,
  /मञ्जूषा/,
  /अधोदत्त/,
  /उचितपद/,
  /उचितविकल्प/,
  /रिक्तस्थान/,
  /समुचित/,
  /प्रश्नानाम्/,
  /उत्तराणि/,
  /उत्तरम्/,
  /शुद्धवाक्य/,
  /सत्यासत्य/,
  /श्लोक/,
  /नाट्यांश/,
  /गद्यांश/,
  /पद्यांश/,
  /अन्वय/,
  /सुभाषित/,
  /अङ्काः|अङ्कौ|अङ्कः/,
  /आम्(?=[^\u0900-\u097F]|$)/,
];

// Highly characteristic Sanskrit tokens that strongly indicate Sanskrit over Hindi
const STRONG_SANSKRIT_PATTERNS = [
  /चित्वा/,
  /पूरयत/,
  /संस्कृत/,
  /शेमुषी/,
  /रुचिरा/,
  /प्रश्नानाम्/,
  /उत्तराणि/,
  /अधोलिखित/,
  /आसीत्/,
  /पिबति/,
  /लिखत/,
  /कुरुत/,
  /सत्यासत्य/,
  /मञ्जूषा/,
  /अन्वय/,
  /नाट्यांश/,
  /उचितविकल्प/,
  /अङ्काः|अङ्कौ/,
  /आम्\b|आम्(?=[^\u0900-\u097F]|$)/,
];

export function isTextPredominantlySanskrit(text?: string | null): boolean {
  if (!text) return false;
  
  for (const strong of STRONG_SANSKRIT_PATTERNS) {
    if (strong.test(text)) return true;
  }

  let matches = 0;
  for (const kw of SANSKRIT_KEYWORDS) {
    if (kw.test(text)) matches++;
  }
  return matches >= 2;
}

export type HeadingLanguage = "sa" | "hi" | "en";

/**
 * Resolves the heading language strictly according to the official MP Board policy:
 * - Sanskrit -> "sa"
 * - Hindi -> "hi"
 * - All other subjects (English, Mathematics, Science, Social Science, Physics, Chemistry, Biology, Commerce, Urdu, etc.) -> "en"
 */
export function resolveSubjectHeadingLanguage(
  subject?: string | null,
  subjectCode?: string | null,
  bookTitle?: string | null
): HeadingLanguage {
  const rawSubject = (subject || "").trim();
  const subjectLower = rawSubject.toLowerCase();
  const subjectPrimary = subjectLower.split("/")[0].trim();
  const code = (subjectCode || "").trim();
  const titleLower = (bookTitle || "").toLowerCase();

  // The subject's name and book come first. A subject code is a school's own numbering and only a hint:
  // a Class 4 English paper may use 401, the MP Board Class 9–10 Hindi code, so the code decides only when
  // no subject name says otherwise.

  // 1. Sanskrit, by name or book
  if (
    subjectPrimary.includes("sanskrit") ||
    subjectPrimary.includes("संस्कृत") ||
    rawSubject.includes("संस्कृतम्") ||
    titleLower.includes("shemushi") ||
    titleLower.includes("शेमुषी") ||
    titleLower.includes("ruchira") ||
    titleLower.includes("रुचिरा") ||
    titleLower.includes("deepakam") ||
    titleLower.includes("दीपकम्")
  ) {
    return "sa";
  }

  // 2. Hindi, by name or book
  if (
    subjectPrimary.includes("hindi") ||
    subjectPrimary.includes("हिंदी") ||
    subjectPrimary.includes("हिन्दी") ||
    titleLower.includes("kshitij") ||
    titleLower.includes("क्षितिज") ||
    titleLower.includes("kritika") ||
    titleLower.includes("कृतिका") ||
    titleLower.includes("sparsh") ||
    titleLower.includes("स्पर्श") ||
    titleLower.includes("sanchayan") ||
    titleLower.includes("संचयन") ||
    titleLower.includes("aroh") ||
    titleLower.includes("आरोह") ||
    titleLower.includes("vitan") ||
    titleLower.includes("वितान") ||
    titleLower.includes("antaral") ||
    titleLower.includes("अंतराल") ||
    titleLower.includes("antara") ||
    titleLower.includes("अंतरा")
  ) {
    return "hi";
  }

  // 3. A named subject that is neither Hindi nor Sanskrit is English; its code is not consulted
  if (subjectPrimary && !subjectPrimary.includes("language") && !subjectPrimary.includes("general")) {
    return "en";
  }

  // 4. No subject name to go on: the MP Board subject codes
  if (code === "512" || code === "122" || code === "022") return "sa"; // Sanskrit
  if (code === "401" || code === "051") return "hi"; // Class 9–10 Hindi, Class 11–12 Hindi

  // 5. All other subjects (English, Mathematics, Science, Social Science, Physics, Chemistry, Biology, Commerce, Urdu, etc.)
  return "en";
}

export function detectPaperLanguage(
  paper?: {
    title?: string | null;
    language?: string | null;
    subjectCode?: string | null;
    generalInstructions?: string | null;
    blueprint?: {
      language?: string | null;
      subjectCode?: string | null;
      name?: string | null;
      book?: { subject?: string | null; title?: string | null } | null;
      sections?: Array<{ title?: string | null; instructions?: string | null }> | null;
    } | null;
  } | null,
  items?: Array<{ question?: { text?: string | null; options?: string[] } | null }> | null
): PaperLanguage {
  // 1. The teacher's choice. A stored Hindi, Sanskrit or bilingual is always a choice and wins over the
  // subject and the content. A stored "en" is not: it is the column and create-schema default, so it cannot
  // be told apart from "never chosen", and detection below decides.
  if (paper?.language === "hi" || paper?.language === "sa" || paper?.language === "bilingual") {
    return paper.language;
  }
  if (paper?.blueprint?.language === "bilingual") {
    return "bilingual";
  }

  const rawSubject = (paper?.blueprint?.book?.subject || "").trim();
  const subjectCode = (paper?.subjectCode || paper?.blueprint?.subjectCode || "").trim();
  const bookTitle = (paper?.blueprint?.book?.title || "").trim();

  // 2. Dynamic subject-based language resolution per MP Board rule
  // (Sanskrit -> "sa", Hindi -> "hi", All others -> "en")
  // The subject code is left out here: a title that names the subject (step 3) outranks it.
  if (rawSubject || bookTitle) {
    const headingLang = resolveSubjectHeadingLanguage(rawSubject, null, bookTitle);
    if (headingLang === "sa") return "sa";
    if (headingLang === "hi") return "hi";

    const subjectLower = rawSubject.toLowerCase().split("/")[0].trim();
    // If it's a known non-language/non-general subject, it's definitively English
    if (
      subjectLower &&
      !subjectLower.includes("language") &&
      !subjectLower.includes("general")
    ) {
      return "en";
    }
  }

  // 3. Title inspection for subject keywords
  const title = (paper?.title || paper?.blueprint?.name || "").toLowerCase();
  if (title.includes("sanskrit") || title.includes("संस्कृत")) return "sa";
  if (title.includes("hindi") || title.includes("हिंदी") || title.includes("हिन्दी")) return "hi";
  if (
    title.includes("science") ||
    title.includes("math") ||
    title.includes("गणित") ||
    title.includes("physics") ||
    title.includes("chemistry") ||
    title.includes("biology") ||
    title.includes("social") ||
    title.includes("english")
  ) {
    return "en";
  }

  // 3b. Nothing names the subject: fall back to the MP Board subject code
  if (subjectCode) {
    const codeLang = resolveSubjectHeadingLanguage(null, subjectCode, null);
    if (codeLang === "sa" || codeLang === "hi") return codeLang;
  }

  // 4. Content inspection if items are present (for generic "Language" subjects)
  const devanagariRegex = /[\u0900-\u097F]/;
  if (items && items.length > 0) {
    let devanagariCount = 0;
    let sanskritScore = 0;

    for (const it of items) {
      const qText = it?.question?.text || "";
      if (devanagariRegex.test(qText)) {
        devanagariCount++;
        if (isTextPredominantlySanskrit(qText)) {
          sanskritScore++;
        }
      }
    }

    if (devanagariCount > items.length * 0.35) {
      if (sanskritScore >= Math.max(2, Math.floor(devanagariCount * 0.25))) {
        return "sa";
      }
      return "hi";
    }
  }

  // 5. Fallback: the blueprint's language, or default (a stored paper "hi"/"sa" already returned in step 1)
  if (paper?.blueprint?.language === "sa") return "sa";
  if (paper?.blueprint?.language === "hi") return "hi";

  return "en";
}
