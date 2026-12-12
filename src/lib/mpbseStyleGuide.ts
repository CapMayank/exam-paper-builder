/**
 * Authentic MP Board (MPBSE) examination style guide, subject exemplars, and pre-import drift checks.
 *
 * Shared by both the copy-paste external prompt (`externalPaperPrompt.ts`) and the in-app Gemini
 * generator (`gemini.ts`) so "tougher than board" means tougher *within MPBSE's exam style* —
 * harder derivations, proofs, named reactions/conversions, structured distinctions, and NCERT
 * numericals — instead of drifting into CBSE competency / 4-subpart case-study papers.
 */
import type { PaperImportData } from "./paperImport";
import { classLevelOf } from "./schoolProfile";

export interface MpbseStyleContext {
  className: string;
  subject: string;
  language?: string;
  /** Distinct mark values present in the paper (e.g. [1, 2, 3, 4]). Omit to include all bands. */
  marksPresent?: number[];
}

export function isMpbseBoardClass(className?: string | null): boolean {
  const level = classLevelOf(className);
  return level !== null && level >= 9 && level <= 12;
}

/**
 * MPBSE-native phrasing, mark-budget, compactness, and syllabus-ceiling rules.
 * Kept concise so they steer the model strongly without bloating the prompt.
 */
export function mpbseBoardStyleRules(ctx: MpbseStyleContext): string[] {
  const level = classLevelOf(ctx.className);
  const boardClass = level === null || level >= 9;
  const marks = new Set(
    (ctx.marksPresent && ctx.marksPresent.length > 0 ? ctx.marksPresent : [1, 2, 3, 4]).map((m) =>
      Math.round(m),
    ),
  );
  const normSubj = (ctx.subject || "").toLowerCase();
  const isMath = /math|गणित/.test(normSubj);
  const isChem = /chem|रसायन/.test(normSubj);
  const isSci = /science|विज्ञान/.test(normSubj) && !/social|सामाजिक|political/.test(normSubj);

  const rules: string[] = [
    "This is an MP Board (MPBSE — Madhya Pradesh Board of Secondary Education) examination, NOT CBSE. Write in direct, concise MP Board style. Do NOT wrap regular VERY_SHORT, SHORT, or LONG questions in CBSE competency/case-study stories (e.g. 'In a forensic laboratory...', 'A decorative water jet...', 'A car starter battery...'); use scenario/extract wrapping ONLY for CASE_STUDY or UNSEEN_PASSAGE sections.",
    "Keep stems direct and concise so the printed paper fits a standard MP Board booklet (~4–6 pages) and a prepared student can finish within the allotted time.",
  ];

  if (marks.has(1)) {
    rules.push(
      "1-mark objectives (MCQ, Fill-in-the-blank, True/False, Match, One-word): crisp 1–2 line stem and short, parallel options (avoid 4 long prose sentences). Test one sharp concept, formula, SI unit/dimension, law, exception, or clean 1-step calculation — never hide a multi-step calculation (e.g. grouped-data median) inside a 1-mark blank or MCQ.",
    );
  }

  if (marks.has(2)) {
    rules.push(
      boardClass
        ? "2-mark Very Short (~30 words): ONE focused task only (a law/definition with condition, 2-point distinction, brief 'why', single chemical test/equation, or a clean 1-step textbook numerical). Keep \"subparts\": []. Never squeeze 3–4 mark problems (two-angle heights & distances, missing-frequency mean tables, multi-step stoichiometry, or 6-decimal nuclear Q-value + justification) into 2 marks."
        : "2-mark questions (~20 words): ONE focused, direct textbook task only. Keep \"subparts\": [].",
    );
  }

  if (marks.has(3)) {
    rules.push(
      boardClass
        ? "3-mark Short (~75 words): write ONE cohesive MP Board question (keep \"subparts\": [] unless listing 3 named reactions/conversions or a genuinely 2-part task). Prefer classic MPBSE 3-mark forms: standard derivations/proofs, 3-point distinctions, named reactions/conversions, neat labelled diagram + brief function, or direct NCERT numericals — NOT 3-subpart (i)(ii)(iii) CBSE mini-cases."
        : "3-mark questions (~35–45 words): write ONE cohesive question; avoid splitting into 3 unrelated subparts.",
    );
  }

  if (marks.has(4) || marks.has(5)) {
    rules.push(
      boardClass
        ? "4-mark / 5-mark Long (~120–150 words): write ONE unified MP Board heavyweight question (keep \"subparts\": [] or at most 2 linked parts, e.g. derivation/law + a concise numerical or limit check — NEVER split every 4-mark question into 4 mini-case subparts (i)–(iv)). Prefer authentic MPBSE long forms: major derivations, theorems/proofs, devices/apparatus under standard headings (Principle, Labelled Diagram, Working, Formula/Energy Losses), 4 named reactions/conversions, or full textbook word/statistics/mensuration problems."
        : "4-mark / 5-mark questions (~70–90 words): write ONE unified question matching the class level; do not turn every long question into a 4-part case chain.",
    );
  }

  // Class-level syllabus ceiling (prevents higher-class bleed-in when difficulty is raised)
  if (isMath && level !== null && level <= 10) {
    rules.push(
      "Class 9–10 Mathematics syllabus ceiling: stay strictly within NCERT/MPBSE Class 9–10 topics. NEVER ask conditional probability ('given that...', 'if it is known that...', 'if it is observed that...') — conditional probability belongs to Class 12.",
    );
  } else if (isSci && level !== null && level <= 10) {
    rules.push(
      "Class 9–10 Science syllabus ceiling: stay strictly within NCERT/MPBSE Class 9–10 topics — do not pull Class 11–12 orbital theory, thermodynamics, or organic reaction mechanisms.",
    );
  } else if (boardClass) {
    rules.push(
      `Syllabus ceiling: stay strictly within the prescribed NCERT/MPBSE ${ctx.className} syllabus (respecting 2026–27 rationalized/deleted topics); never raise difficulty by borrowing higher-class or competitive-exam topics.`,
    );
  }

  if (isChem) {
    rules.push(
      "Chemistry notation: NEVER use Markdown asterisks (*...*) for italic prefixes/locants — write o-nitrophenol, p-bromophenol, tert-butyl, sec-butyl, cis-, trans- as plain text or LaTeX ($o$-nitrophenol), NEVER *o*-nitrophenol or *tert*-butyl.",
    );
  } else {
    rules.push(
      "Plain formatting: NEVER use Markdown emphasis (*italic* or **bold**) inside question text, subparts, or options.",
    );
  }

  return rules;
}

interface ExemplarSet {
  1?: string;
  2?: string;
  3?: string;
  4?: string;
}

function exemplarsForSubject(subject: string, classLevel: number | null, language: string): ExemplarSet | null {
  const norm = (subject || "").toLowerCase();

  // Never inject English exemplars into pure Hindi or Sanskrit papers
  if (language === "hi") {
    if (/hindi|हिन्दी|हिंदी/.test(norm)) {
      return {
        1: "1m: 'प्रयोगवाद के प्रवर्तक कवि ________ माने जाते हैं।' (सीधा 1-पंक्ति पाठ्यपुस्तक/व्याकरण प्रश्न)",
        2: "2m: 'छायावाद की कोई दो प्रमुख विशेषताएँ एवं दो कवियों के नाम लिखिए।' (सीधा 1 कार्य, ~30 शब्द)",
        3: "3m: 'महाकाव्य एवं खण्डकाव्य में कोई तीन अंतर स्पष्ट कीजिए।' (स्पष्ट बिंदुवार MPBSE शैली, ~75 शब्द)",
        4: "4m: 'निम्नलिखित बिंदुओं के आधार पर कवि का साहित्यिक परिचय लिखिए: (अ) दो रचनाएँ (ब) भावपक्ष-कलापक्ष (स) साहित्य में स्थान।' (मानक MPBSE शीर्षक शैली)",
      };
    }
    return null;
  }
  if (language === "sa") {
    return null;
  }

  if (/physic|भौतिक/.test(norm)) {
    return {
      1: "1m: 'The SI unit of magnetic flux is ________.' or 'A biconvex glass lens ($\\mu = 1.5$) is immersed in a liquid of refractive index $1.65$. It behaves as: (a) converging lens (b) diverging lens (c) plane glass plate (d) concave mirror.'",
      2: "2m: 'State Gauss's theorem in electrostatics and write its mathematical expression.' or 'Write any two differences between step-up and step-down transformers.' (single focused task, no subparts)",
      3: "3m: 'Establish the relation between drift velocity of free electrons and electric current in a metallic conductor.' or 'Derive the expression for the magnetic field at the centre of a current-carrying circular coil using Biot-Savart law.'",
      4: "4m: 'Derive an expression for the impedance, phase angle, and resonant frequency of a series $LCR$ AC circuit using a phasor diagram.' or 'Explain a transformer under the headings: (a) Principle (b) Labelled diagram (c) Transformation ratio formula (d) Any two energy losses.'",
    };
  }

  if (/chem|रसायन/.test(norm)) {
    return {
      1: "1m: 'The coordination number of iron in $[\\text{Fe}(\\text{C}_2\\text{O}_4)_3]^{3-}$ is ________.' or 'Which of the following is the strongest base in aqueous solution?' (4 short formula options)",
      2: "2m: 'State Henry's law and write any two of its applications.' or 'Why do transition elements form coloured ions? Explain briefly.' (single focused task, no subparts)",
      3: "3m: 'Write any three differences between order of reaction and molecularity of reaction.' or 'Derive the integrated rate equation for a first-order reaction and show that its half-life is independent of initial concentration.' or 'Write balanced chemical equations for: (a) Aldol condensation (b) Cannizzaro reaction (c) Rosenmund reduction.'",
      4: "4m: 'State Kohlrausch's law of independent migration of ions and explain its two applications. Calculate $\\Lambda_m^\\circ$ for $\\text{CH}_3\\text{COOH}$ from given $\\Lambda_m^\\circ$ values of $\\text{HCl}$, $\\text{NaCl}$ and $\\text{CH}_3\\text{COONa}$.' or 'Write any four differences between $S_N1$ and $S_N2$ nucleophilic substitution reactions.'",
    };
  }

  if (/math|गणित/.test(norm)) {
    if (classLevel !== null && classLevel >= 11) {
      return {
        1: "1m: 'The principal value of $\\sin^{-1}(-1/2)$ is: (a) $-\\pi/6$ (b) $\\pi/6$ (c) $-\\pi/3$ (d) $5\\pi/6$.' (short, direct options)",
        2: "2m: 'Find $\\frac{dy}{dx}$ if $x^2 + xy + y^2 = 100$.' or 'Find the projection of vector $\\hat{i} + 3\\hat{j} + 7\\hat{k}$ on vector $7\\hat{i} - \\hat{j} + 8\\hat{k}$.'",
        3: "3m: 'Verify Rolle's theorem / Show that the relation $R$ on $\\mathbb{Z}$ given by $R = \\{(a,b) : 2 \\text{ divides } a - b\\}$ is an equivalence relation.' or 'Solve the differential equation $\\frac{dy}{dx} + y\\sec x = \\tan x$.'",
        4: "4m: 'Solve the following system of linear equations by matrix method: $2x + 3y + 3z = 5$, $x - 2y + z = -4$, $3x - y - 2z = 3$.' or 'Find the shortest distance between the two given skew lines.' (direct MPBSE 4-mark heavyweight)",
      };
    }
    return {
      1: "1m: 'If the quadratic equation $2x^2 + kx + 3 = 0$ has two equal real roots, then the value of $k$ is: (a) $\\pm 2\\sqrt{6}$ (b) $\\pm 6$ (c) $\\pm \\sqrt{6}$ (d) $\\pm 4$.'",
      2: "2m: 'Find the zeroes of the quadratic polynomial $6x^2 - 7x - 3$ and verify the relationship between the zeroes and the coefficients.' or 'Find the coordinates of the point dividing the join of $(4, -3)$ and $(8, 5)$ internally in the ratio $3:1$.'",
      3: "3m: 'Prove that $\\sqrt{5}$ is an irrational number.' or 'Prove that the lengths of tangents drawn from an external point to a circle are equal.' or 'Prove that $\\sqrt{\\frac{1 + \\sin A}{1 - \\sin A}} = \\sec A + \\tan A$.'",
      4: "4m: 'State and prove Basic Proportionality Theorem (Thales' Theorem).' or 'From the top of a $7\\text{ m}$ high building, the angle of elevation of the top of a cable tower is $60^\\circ$ and the angle of depression of its foot is $45^\\circ$. Determine the height of the tower.' or 'Find the median of the following grouped frequency distribution table.'",
    };
  }

  if (/bio|जीव/.test(norm)) {
    return {
      1: "1m: 'The site of fertilisation in the human female reproductive system is ________.' (1-line direct NCERT fact/concept)",
      2: "2m: 'Write any two differences between self-pollination and cross-pollination.' or 'What is test cross? Explain with a suitable cross.'",
      3: "3m: 'Write any three differences between DNA and RNA.' or 'Draw a neat, well-labelled diagram of a mature embryo sac of an angiosperm.'",
      4: "4m: 'Explain the Watson and Crick double-helix model of DNA with a neat, well-labelled diagram.' or 'Explain the Lac operon model of gene regulation in bacteria with a labelled diagram.'",
    };
  }

  if (/science|विज्ञान/.test(norm) && !/social|सामाजिक|political/.test(norm)) {
    return {
      1: "1m: 'The SI unit of electrical resistivity is: (a) $\\Omega$ (b) $\\Omega\\text{ m}$ (c) $\\Omega\\text{ m}^{-1}$ (d) $\\text{A m}^{-1}$.'",
      2: "2m: 'Why is respiration considered an exothermic reaction? Write its balanced chemical equation.' or 'State Snell's law of refraction of light.'",
      3: "3m: 'Write any three differences between aerobic and anaerobic respiration.' or 'An object $4\\text{ cm}$ high is placed $15\\text{ cm}$ in front of a concave mirror of focal length $10\\text{ cm}$. Find the position, nature and size of the image.'",
      4: "4m: 'Draw a neat, well-labelled diagram of a human nephron and explain the mechanism of urine formation.' or 'What is myopia? State its two causes and explain its correction with a neat ray diagram.'",
    };
  }

  if (/social|सामाजिक|history|इतिहास|geograph|भूगोल|political|राजनीति|econom|अर्थशास्त्र|civics/.test(norm)) {
    return {
      1: "1m: 'Which soil is most suitable for cotton cultivation in India?' (crisp 1-line factual/conceptual item)",
      2: "2m: 'Write any two main features of the Rowlatt Act of 1919.' or 'Distinguish between renewable and non-renewable resources (any two points).'",
      3: "3m: 'Explain any three causes of the Non-Cooperation Movement.' or 'Write any three differences between organised and unorganised sectors of the economy.'",
      4: "4m: 'Explain any four key features of federalism in India.' or 'Describe any four major steps taken to conserve soil and forests in India.'",
    };
  }

  if (/english/.test(norm)) {
    return {
      2: "2m: Direct 30-word textbook short answer anchored to the prescribed chapter/poem (no multi-part scenario).",
      3: "3m: Concise 75-word character sketch, central idea of a poem, or direct analytical question from the prescribed lesson.",
      4: "4m: Direct MPBSE writing task (formal letter / application / report / essay with clear situation & word limit) or 120-word textbook long answer.",
    };
  }

  return null;
}

/**
 * Returns 1 concise MPBSE exemplar line per mark band actually used in this paper (Classes 9–12 only).
 * Used as few-shot style anchors so external chat AIs imitate MP Board brevity and phrasing instead of CBSE.
 */
export function mpbseSubjectExemplars(ctx: MpbseStyleContext): string[] {
  const level = classLevelOf(ctx.className);
  if (level !== null && level < 9) return [];
  const set = exemplarsForSubject(ctx.subject, level, ctx.language ?? "en");
  if (!set) return [];

  const present =
    ctx.marksPresent && ctx.marksPresent.length > 0
      ? new Set(ctx.marksPresent.map((m) => (m >= 4 ? 4 : Math.round(m))))
      : new Set([1, 2, 3, 4]);

  const lines: string[] = [];
  for (const band of [1, 2, 3, 4] as const) {
    if (present.has(band) && set[band]) lines.push(set[band]!);
  }
  return lines;
}

// -----------------------------------------------------------------------------
// Pre-Import MPBSE Style & Length Verification (non-blocking warnings)
// -----------------------------------------------------------------------------

const MARKDOWN_EMPHASIS_RE =
  /(?<![\\*\w])(?:\*\*[^\s*](?:[^*\n]{0,60}[^\s*])?\*\*|\*[^\s*](?:[^*\n]{0,40}[^\s*])?\*)(?!\*|\w)/;

const CBSE_SCENARIO_OPENER_RE =
  /\b(?:in a|during a|at a)\s+[\w\s-]{2,30}\s+(?:laboratory|exhibition|demonstration|investigation|radio communication link|pharmaceutical|forensic)\b|\b(?:decorative water jet|arch profile of a garden bridge|car starter battery|a chemist attempts to prepare|a laboratory technician intends|a technician uses a)\b/i;

const CONDITIONAL_PROB_CUE_RE = /\b(?:given that|if it is known that|if it is observed that)\b/i;
const PROBABILITY_DOMAIN_RE =
  /\b(?:probabilit\w*|die|dice|coins?|cards?|deck|spades?|hearts?|diamonds?|clubs?|queens?|kings?|aces?|doublets?)\b/i;

function wordCount(text: string): number {
  const clean = (text || "")
    .replace(/\|[^|\n]*\|/g, " ") // ignore markdown table markup
    .replace(/\$[^$]*\$/g, " expr ")
    .trim();
  return clean ? clean.split(/\s+/).length : 0;
}

/**
 * Inspects a parsed import paper for CBSE style drift, mark-band bloat, out-of-class topics,
 * and leaked Markdown formatting before the teacher saves/prints it.
 */
export function checkMpbseImportStyle(
  paper: PaperImportData,
  blueprint: {
    book?: { className?: string; subject?: string };
    sections?: Array<{ title: string; type: string; marksEach: number; count: number }>;
  },
): string[] {
  const warnings: string[] = [];
  const className = blueprint.book?.className ?? "";
  const subject = blueprint.book?.subject ?? "";
  const level = classLevelOf(className);
  const isMath = /math|गणित/i.test(subject);
  const isLang = /english|hindi|sanskrit|हिन्दी|हिंदी|संस्कृत/i.test(subject);

  // Skip kindergarten / primary worksheets
  if (level !== null && level < 6) return warnings;

  let twoMarkSubparts = 0;
  let twoMarkOverlong = 0;
  let longTotal = 0;
  let longHeavySubparts = 0;
  let cbseStoryWrapped = 0;
  let verboseMcqCount = 0;
  let markdownAsteriskCount = 0;
  let class10CondProbCount = 0;

  const inspectQuestion = (q: {
    text: string;
    type?: string;
    marks?: number;
    options?: string[];
    subparts?: Array<{ text: string; options?: string[] }>;
  }) => {
    const type = (q.type || "").toUpperCase();
    const marks = Number(q.marks) || 0;
    const text = q.text || "";
    const subparts = Array.isArray(q.subparts) ? q.subparts : [];
    const options = Array.isArray(q.options) ? q.options : [];
    const allTexts = [
      text,
      ...options,
      ...subparts.flatMap((sp) => [sp.text || "", ...(sp.options || [])]),
    ];

    if (allTexts.some((t) => MARKDOWN_EMPHASIS_RE.test(t))) {
      markdownAsteriskCount++;
    }

    if (isMath && level !== null && level <= 10) {
      const combined = allTexts.join(" ");
      if (CONDITIONAL_PROB_CUE_RE.test(combined) && PROBABILITY_DOMAIN_RE.test(combined)) {
        class10CondProbCount++;
      }
    }

    if (type === "MCQ" && options.length >= 2) {
      const lengths = options.map(wordCount);
      const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
      if (avg > 15 || lengths.some((n) => n > 22)) {
        verboseMcqCount++;
      }
    }

    const isRegularSubjective = ["VERY_SHORT", "SHORT", "LONG", "NUMERICAL"].includes(type);
    if (!isRegularSubjective) return;

    if (marks === 2) {
      if (subparts.length >= 2) twoMarkSubparts++;
      const totalWords = wordCount(text) + subparts.reduce((acc, sp) => acc + wordCount(sp.text), 0);
      if (totalWords > 60) twoMarkOverlong++;
    }

    if (marks >= 3) {
      longTotal++;
      if (subparts.length >= 3) longHeavySubparts++;
    }

    if (!isLang) {
      const stemWords = wordCount(text);
      if (CBSE_SCENARIO_OPENER_RE.test(text) || (subparts.length >= 3 && stemWords > 50)) {
        cbseStoryWrapped++;
      }
    }
  };

  for (const sec of paper.sections) {
    for (const q of sec.questions) {
      inspectQuestion(q);
      if (q.orQuestion) {
        inspectQuestion({
          text: q.orQuestion.text,
          type: q.orQuestion.type || q.type,
          marks: q.orQuestion.marks || q.marks,
          options: q.orQuestion.options,
          subparts: q.orQuestion.subparts,
        });
      }
    }
  }

  if (twoMarkSubparts > 0) {
    warnings.push(
      `${twoMarkSubparts} two-mark question(s) are split into multiple subparts — MP Board 2-mark questions (~30 words) are normally a single focused task.`,
    );
  }
  if (twoMarkOverlong > 0) {
    warnings.push(
      `${twoMarkOverlong} two-mark question(s) are unusually long (>60 words) and may be overloaded for 2 marks.`,
    );
  }
  if (longTotal >= 3 && longHeavySubparts >= 3 && longHeavySubparts / longTotal >= 0.5) {
    warnings.push(
      `${longHeavySubparts} of ${longTotal} three/four-mark questions (including ORs) have 3–4 subparts — this matches CBSE case-study style and can inflate the paper to 9–11 pages.`,
    );
  }
  if (cbseStoryWrapped > 0) {
    warnings.push(
      `${cbseStoryWrapped} standard question(s) use CBSE-style scenario/story framing outside a Case Study section.`,
    );
  }
  if (verboseMcqCount >= 2) {
    warnings.push(
      `${verboseMcqCount} MCQ(s) have long prose options — MP Board objective options are usually short and direct.`,
    );
  }
  if (class10CondProbCount > 0) {
    warnings.push(
      `${class10CondProbCount} question(s) appear to test conditional probability ("given that..." / "if it is known that..."), which is Class 12 syllabus, not Class 10 MP Board.`,
    );
  }
  if (markdownAsteriskCount > 0) {
    warnings.push(
      `${markdownAsteriskCount} question(s) contain Markdown emphasis (*text*) — these will auto-render as italics in preview and Word export.`,
    );
  }

  return warnings;
}
