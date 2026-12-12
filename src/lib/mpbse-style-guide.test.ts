import { describe, expect, it } from "vitest";
import { buildExternalPaperPrompt } from "./externalPaperPrompt";
import { planPaperWithComponents, type PaperAutogenInput } from "./paperAutogen";
import { typeFormat } from "./externalTypeFormats";
import { difficultyPromptBlock, levelMeaning } from "./difficultyProfiles";
import { slotQuestionForm } from "./subjectPrompts";
import { checkMpbseImportStyle, mpbseBoardStyleRules, mpbseSubjectExemplars } from "./mpbseStyleGuide";
import { parseInlineMarkdownRuns } from "./math";
import { formatMathTextRuns } from "./docxMath";
import type { PaperImportData } from "./paperImport";

function makePaper(subject: string, className: string, language?: string): PaperAutogenInput {
  return {
    id: "p-mpbse",
    title: `${className} ${subject} Half-Yearly`,
    academicSession: "2026-27",
    examType: "HALF_YEARLY",
    blueprint: {
      name: `${className} ${subject}`,
      sections: [
        { id: "s1", title: "Section A — MCQ", type: "MCQ", count: 6, marksEach: 1 },
        { id: "s2", title: "Section B — Very Short", type: "VERY_SHORT", count: 4, marksEach: 2 },
        { id: "s3", title: "Section C — Short", type: "SHORT", count: 2, marksEach: 3 },
        { id: "s4", title: "Section D — Long", type: "LONG", count: 2, marksEach: 4 },
      ],
      chapters: [
        { chapterId: "c1", marks: 14, chapter: { id: "c1", number: 1, title: "Chapter One" } },
        { chapterId: "c2", marks: 14, chapter: { id: "c2", number: 2, title: "Chapter Two" } },
      ],
      book: { className, subject, title: `NCERT ${subject}` },
    },
    items: [],
    ...(language ? { language } : {}),
  } as PaperAutogenInput;
}

describe("MPBSE external prompt identity, style contract, and exemplars", () => {
  it("declares MPBSE identity, anti-CBSE guardrails, and Physics exemplars for English-medium Class 12 Physics", () => {
    const plan = planPaperWithComponents(makePaper("Physics", "Class 12"));
    const { prompt } = buildExternalPaperPrompt({ plan, difficulty: "SCHOOL", academicSession: "2026-27" });

    expect(prompt).toContain("MP Board (MPBSE)");
    expect(prompt).toContain("NOT CBSE");
    expect(prompt).toContain("## MP Board (MPBSE) Exam Style & Brevity Rules");
    expect(prompt).toContain("## Style Reference (Authentic MPBSE Exemplars — Do NOT Copy)");
    expect(prompt).toMatch(/Gauss's theorem|series \$LCR\$|transformer/i);
    expect(prompt).toContain("4–6 pages");
  });

  it("includes Class 10 Mathematics conditional-probability ceiling and Chemistry markdown-asterisk ban", () => {
    const mathPlan = planPaperWithComponents(makePaper("Mathematics", "Class 10"));
    const mathPrompt = buildExternalPaperPrompt({ plan: mathPlan, difficulty: "SCHOOL" }).prompt;
    expect(mathPrompt).toMatch(/NEVER ask conditional probability/i);
    expect(mathPrompt).toMatch(/Basic Proportionality Theorem/i);

    const chemPlan = planPaperWithComponents(makePaper("Chemistry", "Class 12"));
    const chemPrompt = buildExternalPaperPrompt({ plan: chemPlan, difficulty: "SCHOOL" }).prompt;
    expect(chemPrompt).toMatch(/NEVER \*o\*-nitrophenol/i);
    expect(chemPrompt).toMatch(/Kohlrausch's law|Aldol condensation/i);
  });

  it("never leaks English exemplars into Hindi or Sanskrit prompts", () => {
    const hiExemplars = mpbseSubjectExemplars({ subject: "Hindi", className: "Class 10", language: "hi" });
    expect(hiExemplars.length).toBeGreaterThan(0);
    for (const line of hiExemplars) expect(line).not.toMatch(/Gauss|Kohlrausch|Thales/i);

    const saExemplars = mpbseSubjectExemplars({ subject: "Sanskrit", className: "Class 10", language: "sa" });
    expect(saExemplars).toEqual([]);
  });

  it("skips board exemplars for primary/middle school classes (Class 5)", () => {
    expect(mpbseSubjectExemplars({ subject: "Science", className: "Class 5", language: "en" })).toEqual([]);
    const rules = mpbseBoardStyleRules({ className: "Class 5", subject: "Science", marksPresent: [2] });
    expect(rules.some((r) => r.includes("~20 words"))).toBe(true);
  });
});

describe("MPBSE difficulty profiles, open-question format, and marks-aware forms", () => {
  it("frames SCHOOL difficulty as tougher MPBSE without CBSE case stories", () => {
    const block = difficultyPromptBlock("SCHOOL");
    expect(block).toMatch(/ABOVE board level/);
    expect(block).toMatch(/NOT turn the paper into a CBSE/i);
    expect(levelMeaning("HARD", 4)).toMatch(/MPBSE style/i);
    expect(levelMeaning("HARD", 2)).toMatch(/ONE focused task only.*~30 words/i);
    expect(levelMeaning("HARD", 1)).toMatch(/1–2 lines/);
  });

  it("defaults open-ended JSON examples to empty subparts so LLMs write cohesive questions", () => {
    for (const t of ["VERY_SHORT", "SHORT", "LONG"]) {
      const fmt = typeFormat(t, "en");
      expect(fmt.example.subparts).toEqual([]);
      expect(fmt.rule).toMatch(/"subparts" is \[\] by default/);
      expect(fmt.rule).toMatch(/Do NOT split regular 2-, 3- or 4-mark questions/);
    }
  });

  it("uses marks-aware MPBSE question forms for Physics, Chemistry, and Math", () => {
    const phy2 = [0, 1, 2, 3].map((i) => slotQuestionForm("Physics", "Current Electricity", "VERY_SHORT", 2, i));
    const phy4 = [0, 1, 2, 3].map((i) => slotQuestionForm("Physics", "Alternating Current", "LONG", 4, i));
    expect(phy2.some((f) => /single focused task/i.test(f))).toBe(true);
    expect(phy4.some((f) => /MPBSE derivation/i.test(f))).toBe(true);
    expect(phy4.some((f) => /Principle, Diagram, Working/i.test(f))).toBe(true);

    const chem3 = [0, 1, 2, 3].map((i) => slotQuestionForm("Chemistry", "Aldehydes", "SHORT", 3, i));
    expect(chem3.some((f) => /named organic reactions/i.test(f))).toBe(true);

    const math2 = [0, 1, 2, 3].map((i) => slotQuestionForm("Mathematics", "Polynomials", "VERY_SHORT", 2, i));
    expect(math2.some((f) => /no story wrapper/i.test(f))).toBe(true);
  });
});

describe("Inline Markdown italic/bold cleanup (preview & DOCX)", () => {
  it("parses chemistry italic prefixes and bold text cleanly without raw asterisks", () => {
    expect(parseInlineMarkdownRuns("Why is *o*-nitrophenol more steam volatile than *p*-nitrophenol?")).toEqual([
      { text: "Why is " },
      { text: "o", italic: true },
      { text: "-nitrophenol more steam volatile than " },
      { text: "p", italic: true },
      { text: "-nitrophenol?" },
    ]);

    expect(parseInlineMarkdownRuns("Prepare *tert*-butyl ethyl ether (**important**).")).toEqual([
      { text: "Prepare " },
      { text: "tert", italic: true },
      { text: "-butyl ethyl ether (" },
      { text: "important", bold: true },
      { text: ")." },
    ]);
  });

  it("leaves arithmetic multiplications and paper end-banners untouched", () => {
    for (const safe of ["2 * 3 * 4 = 24", "2*x + 3*y = 10", "(a + b)*c + (d + e)*f", "*** END OF QUESTION PAPER ***"]) {
      expect(parseInlineMarkdownRuns(safe)).toEqual([{ text: safe }]);
    }
  });

  it("converts *o*-nitrophenol into italicized Word runs without asterisks", () => {
    const runs = formatMathTextRuns("Why is *o*-nitrophenol more volatile?");
    const xml = runs.map((r) => JSON.stringify(r)).join("");
    expect(xml).not.toContain("*o*");
    expect(xml).toContain('"o"');
    expect(xml).toContain("-nitrophenol more volatile?");
  });
});

describe("Pre-import MPBSE style and syllabus drift detector", () => {
  it("flags CBSE-drifted Physics/Chemistry/Math patterns seen in real generated papers", () => {
    const driftedPaper: PaperImportData = {
      title: "Class 10 Math Half Yearly",
      sections: [
        {
          title: "Section A",
          questions: [
            {
              text: "If radius is doubled, why does area become four times?",
              type: "MCQ",
              marks: 1,
              options: [
                "Because the area of a sector is directly proportional to the central angle and inversely proportional to the radius of the circle in all geometric configurations",
                "Because the area of a sector is directly proportional to the radius and the square of the central angle for any given circular arc",
                "Because the area of a sector is directly proportional to the square of the radius for a fixed central angle in the circle",
                "Because doubling the radius doubles both the arc length and the central angle of the circular sector simultaneously",
              ],
            },
            {
              text: "Another verbose MCQ?",
              type: "MCQ",
              marks: 1,
              options: [
                "This is a very long CBSE prose option that keeps going on for more than twenty two words so students spend half the exam reading it",
                "Short option B",
                "Short option C",
                "Short option D",
              ],
            },
            {
              text: "Two unbiased coins are tossed. If it is known that at least one head has appeared, what is the probability of getting two heads?",
              type: "VERY_SHORT",
              marks: 1,
            },
          ],
        },
        {
          title: "Section B",
          questions: [
            {
              text: "Explain conduction state and calculate current in both cases:",
              type: "VERY_SHORT",
              marks: 2,
              subparts: [
                { label: "(i)", text: "Forward bias", marks: 1 },
                { label: "(ii)", text: "Reverse bias", marks: 1 },
              ],
            },
          ],
        },
        {
          title: "Section C",
          questions: [
            {
              text: "In a forensic laboratory, two strands of *o*-nitrophenol sample are investigated:",
              type: "LONG",
              marks: 4,
              subparts: [
                { label: "(i)", text: "Part 1", marks: 1 },
                { label: "(ii)", text: "Part 2", marks: 1 },
                { label: "(iii)", text: "Part 3", marks: 1 },
                { label: "(iv)", text: "Part 4", marks: 1 },
              ],
              orQuestion: {
                text: "A car starter battery supplies current to a motor:",
                type: "LONG",
                marks: 4,
                subparts: [
                  { label: "(i)", text: "Part 1", marks: 1 },
                  { label: "(ii)", text: "Part 2", marks: 1 },
                  { label: "(iii)", text: "Part 3", marks: 1 },
                ],
              },
            },
            {
              text: "Another 3-subpart long question:",
              type: "SHORT",
              marks: 3,
              subparts: [
                { label: "(i)", text: "Part 1", marks: 1 },
                { label: "(ii)", text: "Part 2", marks: 1 },
                { label: "(iii)", text: "Part 3", marks: 1 },
              ],
            },
          ],
        },
      ],
    };

    const warnings = checkMpbseImportStyle(driftedPaper, {
      book: { className: "Class 10", subject: "Mathematics" },
    });

    expect(warnings.some((w) => /two-mark question\(s\) are split into multiple subparts/i.test(w))).toBe(true);
    expect(warnings.some((w) => /CBSE case-study style/i.test(w))).toBe(true);
    expect(warnings.some((w) => /CBSE-style scenario\/story framing/i.test(w))).toBe(true);
    expect(warnings.some((w) => /conditional probability/i.test(w))).toBe(true);
    expect(warnings.some((w) => /long prose options/i.test(w))).toBe(true);
    expect(warnings.some((w) => /Markdown emphasis/i.test(w))).toBe(true);
  });

  it("does NOT flag conditional probability in Class 12 Mathematics and returns zero warnings for a clean MPBSE paper", () => {
    const cleanClass12Math: PaperImportData = {
      title: "Class 12 Math Half Yearly",
      sections: [
        {
          title: "Section A",
          questions: [
            {
              text: "If $P(A) = 0.4$, $P(B) = 0.8$ and $P(B|A) = 0.6$, find $P(A \\cap B)$.",
              type: "MCQ",
              marks: 1,
              options: ["0.24", "0.32", "0.48", "0.18"],
            },
            {
              text: "A die is thrown. Given that the number is even, find the probability it is prime.",
              type: "VERY_SHORT",
              marks: 2,
            },
          ],
        },
        {
          title: "Section D",
          questions: [
            {
              text: "Solve the system of linear equations $2x + 3y + 3z = 5$, $x - 2y + z = -4$, $3x - y - 2z = 3$ using matrix method.",
              type: "LONG",
              marks: 4,
            },
          ],
        },
      ],
    };

    const warnings = checkMpbseImportStyle(cleanClass12Math, {
      book: { className: "Class 12", subject: "Mathematics" },
    });
    expect(warnings).toEqual([]);
  });
});
