import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  LEGACY_STARTER_TEMPLATES,
  MPBSE_BLUEPRINT_TEMPLATES,
  validateCircular465Blueprint,
} from "./curriculumTemplates";
import { templateSectionsToSectionsJson } from "./curriculumInit";
import {
  detectBoardRuleConflict,
  evaluatePaperInternalChoiceCompliance,
  getBoardDefaultChoiceRequirement,
  resolveInternalChoiceRequirement,
} from "./internalChoiceRules";
import { evaluateMPBoardStandardCompliance } from "./mpbseStandardEngine";
import { resolveChoicePolicyForSlot } from "./curriculumContract";
import { presetSections } from "./blueprintSetupPlan";
import { builtInBlueprintPresets } from "./presets";
import { generatePaperSectionWithGemini } from "./gemini";
import { resetPoolState } from "./geminiPool";

describe("Class 10 & 12 2-mark internal choice (OR / अथवा) restoration", () => {
  describe("1. Blueprint presets & template generators", () => {
    it("sets mandatory OR on 2-mark questions for every Class 10 and Class 12 preset (except Music)", () => {
      const board10And12 = MPBSE_BLUEPRINT_TEMPLATES.filter(
        (t) => (t.classLevel === 10 || t.classLevel === 12) && !t.archetype.endsWith("MUSIC"),
      );
      expect(board10And12.length).toBeGreaterThanOrEqual(15);

      let twoMarkRows = 0;
      for (const t of board10And12) {
        for (const grp of t.sections) {
          for (const qt of grp.questionTypes) {
            if (qt.marksEach === 2) {
              twoMarkRows++;
              expect(qt.orChoiceMode, `${t.id} / ${grp.title}`).toBe("REQUIRED");
              expect(qt.orAlternativeCount, `${t.id} / ${grp.title}`).toBe(1);
              expect(qt.choicePolicy?.policyType, `${t.id} / ${grp.title}`).toBe("FULL_OR_ALTERNATIVE");
              expect(grp.instructions, `${t.id} / ${grp.title}`).toMatch(/internal choice|आंतरिक विकल्प|आन्तरिकविकल्प/i);
            }
          }
        }
      }
      expect(twoMarkRows).toBeGreaterThan(20);
    });

    it("keeps Class 9 and Class 11 presets WITHOUT OR on 2-mark questions", () => {
      const board9And11 = MPBSE_BLUEPRINT_TEMPLATES.filter(
        (t) => (t.classLevel === 9 || t.classLevel === 11) && !t.archetype.endsWith("MUSIC"),
      );
      expect(board9And11.length).toBeGreaterThanOrEqual(14);

      let twoMarkRows = 0;
      for (const t of board9And11) {
        for (const grp of t.sections) {
          for (const qt of grp.questionTypes) {
            if (qt.marksEach === 2) {
              twoMarkRows++;
              expect(qt.orChoiceMode, `${t.id} / ${grp.title}`).toBe("NOT_REQUIRED");
              expect(qt.orAlternativeCount ?? 0, `${t.id} / ${grp.title}`).toBe(0);
              expect(qt.choicePolicy?.policyType, `${t.id} / ${grp.title}`).toBe("NO_CHOICE");
            }
          }
        }
      }
      expect(twoMarkRows).toBeGreaterThan(20);
    });

    it("enables OR on 2-mark sections of Class 10 English, Class 12 English, Disaster Management, and legacy Class 10 Sanskrit", () => {
      const ids = [
        "mpbse-10th-english-411-75m",
        "mpbse-12th-english-052-80m",
        "school-10th-disaster-management-50m",
        "school-12th-disaster-management-50m",
      ];
      for (const id of ids) {
        const t = MPBSE_BLUEPRINT_TEMPLATES.find((x) => x.id === id);
        expect(t, id).toBeDefined();
        const twoMarkQts = t!.sections.flatMap((g) => g.questionTypes).filter((qt) => qt.marksEach === 2);
        expect(twoMarkQts.length, id).toBeGreaterThan(0);
        for (const qt of twoMarkQts) {
          expect(qt.orChoiceMode, id).toBe("REQUIRED");
          expect(qt.orAlternativeCount, id).toBe(1);
        }
      }

      const legacySanskrit = LEGACY_STARTER_TEMPLATES.find((x) => x.id === "mpbse-sanskrit-10th-75m")!;
      const legacyTwoMark = legacySanskrit.sections.flatMap((g) => g.questionTypes).filter((qt) => qt.marksEach === 2);
      expect(legacyTwoMark.length).toBeGreaterThan(0);
      for (const qt of legacyTwoMark) {
        expect(qt.orChoiceMode).toBe("REQUIRED");
        expect(qt.orAlternativeCount).toBe(1);
      }
    });

    it("maps presetSections to REQUIRED for Class 10/12 and NOT_REQUIRED for Class 9/11", () => {
      const presets = builtInBlueprintPresets();
      const c10 = presets.find((p) => p.id === "mpbse-10th-science-200-75m")!;
      const c12 = presets.find((p) => p.id === "mpbse-12th-physics-210-70m")!;
      const c9 = presets.find((p) => p.id === "mpbse-9th-science-200-75m")!;
      const c11 = presets.find((p) => p.id === "mpbse-11th-physics-210-70m")!;

      for (const p of [c10, c12]) {
        const secs = presetSections(p, p.subjectName ?? "Science").filter((s) => s.marksEach === 2);
        expect(secs.length).toBeGreaterThan(0);
        for (const s of secs) {
          expect(s.orChoiceMode).toBe("REQUIRED");
          expect(s.orAlternativeCount).toBe(1);
        }
      }
      for (const p of [c9, c11]) {
        const secs = presetSections(p, p.subjectName ?? "Science").filter((s) => s.marksEach === 2);
        expect(secs.length).toBeGreaterThan(0);
        for (const s of secs) {
          expect(s.orChoiceMode).toBe("NOT_REQUIRED");
          expect(s.orAlternativeCount).toBe(0);
        }
      }
    });

    it("preserves FULL_OR_ALTERNATIVE in templateSectionsToSectionsJson for Class 10/12 and NO_CHOICE for Class 9/11", () => {
      const c10 = MPBSE_BLUEPRINT_TEMPLATES.find((t) => t.id === "mpbse-10th-mathematics-standard-100-75m")!;
      const c12 = MPBSE_BLUEPRINT_TEMPLATES.find((t) => t.id === "mpbse-12th-mathematics-150-80m")!;
      const c9 = MPBSE_BLUEPRINT_TEMPLATES.find((t) => t.id === "mpbse-9th-mathematics-standard-100-75m")!;
      const c11 = MPBSE_BLUEPRINT_TEMPLATES.find((t) => t.id === "mpbse-11th-mathematics-150-80m")!;

      for (const t of [c10, c12]) {
        const rows = templateSectionsToSectionsJson(t).filter((s) => s.marksEach === 2);
        expect(rows.length).toBeGreaterThan(0);
        for (const r of rows) {
          expect(r.orChoiceMode).toBe("FULL_OR_ALTERNATIVE");
          expect(r.orAlternativeCount).toBe(1);
          expect(r.choicePolicy?.policyType).toBe("FULL_OR_ALTERNATIVE");
        }
      }
      for (const t of [c9, c11]) {
        const rows = templateSectionsToSectionsJson(t).filter((s) => s.marksEach === 2);
        expect(rows.length).toBeGreaterThan(0);
        for (const r of rows) {
          expect(r.orChoiceMode).toBe("NO_CHOICE");
          expect(r.orAlternativeCount).toBe(0);
          expect(r.choicePolicy?.policyType).toBe("NO_CHOICE");
        }
      }
    });
  });

  describe("2. Internal choice rule engine & conflict detection", () => {
    it("requires OR on 2-mark questions by board default for Class 10 and Class 12", () => {
      for (const className of ["Class 10", "Class 12", "10th", "Class XII"]) {
        const req = getBoardDefaultChoiceRequirement({
          board: "MPBSE",
          academicSession: "2026-27",
          className,
          subject: "Science",
          questionType: "VERY_SHORT",
          marksEach: 2,
        });
        expect(req.required, className).toBe(true);
        expect(req.forbidden, className).toBe(false);
        expect(req.policy, className).toBe("MANDATORY_EVERY_SLOT");
      }
    });

    it("keeps 2-mark OR forbidden by board default for Class 9 and Class 11", () => {
      for (const className of ["Class 9", "Class 11", "9th", "Class XI"]) {
        const req = getBoardDefaultChoiceRequirement({
          board: "MPBSE",
          academicSession: "2026-27",
          className,
          subject: "Science",
          questionType: "VERY_SHORT",
          marksEach: 2,
        });
        expect(req.required, className).toBe(false);
        expect(req.forbidden, className).toBe(true);
        expect(req.policy, className).toBe("FORBIDDEN");
      }
    });

    it("reports no conflict for REQUIRED on Class 10/12 2-mark and soft conflict for NOT_REQUIRED", () => {
      const ok = detectBoardRuleConflict({
        board: "MPBSE",
        academicSession: "2026-27",
        className: "Class 10",
        subject: "Mathematics",
        questionType: "VERY_SHORT",
        marksEach: 2,
        orChoiceMode: "REQUIRED",
      });
      expect(ok.hasConflict).toBe(false);

      const disabled = detectBoardRuleConflict({
        board: "MPBSE",
        academicSession: "2026-27",
        className: "Class 12",
        subject: "Physics",
        questionType: "VERY_SHORT",
        marksEach: 2,
        orChoiceMode: "NOT_REQUIRED",
      });
      expect(disabled.hasConflict).toBe(true);

      // Explicit NOT_REQUIRED on Class 10/12 2-mark overrides to OPTIONAL (not FORBIDDEN)
      const overridden = resolveInternalChoiceRequirement({
        board: "MPBSE",
        academicSession: "2026-27",
        className: "Class 10",
        subject: "Science",
        questionType: "VERY_SHORT",
        marksEach: 2,
        orChoiceMode: "NOT_REQUIRED",
      });
      expect(overridden.required).toBe(false);
      expect(overridden.forbidden).toBe(false);
      expect(overridden.policy).toBe("OPTIONAL");
    });

    it("passes paper compliance when Class 10/12 2-mark slots have valid OR alternatives and fails when missing", () => {
      const base = {
        board: "MPBSE" as const,
        academicSession: "2026–27",
        className: "Class 12",
        subject: "Mathematics",
        sections: [
          { id: "sec-2m", title: "Very Short Answer", type: "VERY_SHORT", count: 1, marksEach: 2, orChoiceMode: "REQUIRED" },
        ],
      };

      const pass = evaluatePaperInternalChoiceCompliance({
        ...base,
        items: [
          {
            id: "i1",
            sectionId: "sec-2m",
            question: { id: "q1", chapterId: "ch1", type: "VERY_SHORT", text: "Find the principal value of sin^-1(1/2)." },
            orQuestion: { id: "q2", chapterId: "ch1", type: "VERY_SHORT", text: "Prove that tan^-1(1/2) + tan^-1(1/3) = pi/4." },
          },
        ],
      });
      expect(pass.compliant).toBe(true);
      expect(pass.forbiddenChoiceSlots).toHaveLength(0);
      expect(pass.missingChoiceSlots).toHaveLength(0);

      const missing = evaluatePaperInternalChoiceCompliance({
        ...base,
        items: [
          {
            id: "i1",
            sectionId: "sec-2m",
            question: { id: "q1", chapterId: "ch1", type: "VERY_SHORT", text: "Find the principal value of sin^-1(1/2)." },
          },
        ],
      });
      expect(missing.compliant).toBe(false);
      expect(missing.missingChoiceSlots).toHaveLength(1);
    });
  });

  describe("3. Compliance validation & curriculum slot policy", () => {
    it("accepts REQUIRED 2-mark sections for Class 10 & 12 and flags NOT_REQUIRED, while preserving Class 9 & 11 NO_CHOICE_2M", () => {
      const with2mOr = [
        { title: "2m", type: "VERY_SHORT", count: 12, marksEach: 2, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
        { title: "3m", type: "SHORT", count: 3, marksEach: 3, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
        { title: "4m", type: "LONG", count: 3, marksEach: 4, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
      ];
      expect(validateCircular465Blueprint(with2mOr, { classLevel: 10 }).isCompliant).toBe(true);
      expect(validateCircular465Blueprint(with2mOr, { classLevel: 12 }).isCompliant).toBe(true);
      expect(validateCircular465Blueprint(with2mOr, { classLevel: 9 }).isCompliant).toBe(false);
      expect(validateCircular465Blueprint(with2mOr, { classLevel: 11 }).isCompliant).toBe(false);

      const without2mOr = [
        { title: "2m", type: "VERY_SHORT", count: 12, marksEach: 2, orChoiceMode: "NOT_REQUIRED", orAlternativeCount: 0 },
        { title: "3m", type: "SHORT", count: 3, marksEach: 3, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
        { title: "4m", type: "LONG", count: 3, marksEach: 4, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
      ];
      const audit10 = validateCircular465Blueprint(without2mOr, { classLevel: 10 });
      expect(audit10.isCompliant).toBe(false);
      expect(audit10.violations.some((v) => v.ruleType === "MANDATORY_OR_2M")).toBe(true);
      expect(validateCircular465Blueprint(without2mOr, { classLevel: 9 }).isCompliant).toBe(true);
    });

    it("passes evaluateMPBoardStandardCompliance for a Class 10 paper with 2-mark OR enabled", () => {
      const report = evaluateMPBoardStandardCompliance({
        title: "Class 10 Science Annual 2026-27",
        className: "Class 10",
        subject: "Science",
        subjectCode: "200",
        board: "MPBSE",
        totalMarks: 75,
        sections: [
          { title: "Q1 MCQ", type: "MCQ", count: 6, marksEach: 1, orChoiceMode: "NOT_REQUIRED" },
          { title: "Q2 Blanks", type: "FILL_BLANK", count: 6, marksEach: 1, orChoiceMode: "NOT_REQUIRED" },
          { title: "Q3 TF", type: "TRUE_FALSE", count: 6, marksEach: 1, orChoiceMode: "NOT_REQUIRED" },
          { title: "Q4 Match", type: "MATCH_COLUMN", count: 6, marksEach: 1, orChoiceMode: "NOT_REQUIRED" },
          { title: "Q5 One Word", type: "VERY_SHORT", count: 6, marksEach: 1, orChoiceMode: "NOT_REQUIRED" },
          { title: "Q6-17 VSA", type: "VERY_SHORT", count: 12, marksEach: 2, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
          { title: "Q18-20 SA", type: "SHORT", count: 3, marksEach: 3, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
          { title: "Q21-23 LA", type: "LONG", count: 3, marksEach: 4, orChoiceMode: "REQUIRED", orAlternativeCount: 1 },
        ],
      });
      expect(report.circular465Compliant).toBe(true);
      expect(report.status).toBe("PASS");
    });

    it("returns FULL_OR_ALTERNATIVE from resolveChoicePolicyForSlot for Class 10/12 2-mark slots", () => {
      expect(
        resolveChoicePolicyForSlot({ marks: 2, className: "Class 10", requiresChoice: true, forbiddenChoice: false }).policyType,
      ).toBe("FULL_OR_ALTERNATIVE");
      expect(
        resolveChoicePolicyForSlot({ marks: 2, className: "Class 12" }).policyType,
      ).toBe("FULL_OR_ALTERNATIVE");
      expect(
        resolveChoicePolicyForSlot({ marks: 2, className: "Class 9" }).policyType,
      ).toBe("NO_CHOICE");
    });
  });

  describe("4. AI prompt alignment", () => {
    let prompts: string[] = [];

    beforeEach(() => {
      resetPoolState();
      prompts = [];
      vi.stubEnv("GEMINI_API_KEYS", "AQ.keyTwoMarkOr_0000000");
      vi.stubEnv("GEMINI_API_KEY", "");
      vi.stubEnv("GEMINI_MODEL", "");
      vi.stubGlobal(
        "fetch",
        vi.fn(async (_url: string, init: { body: string }) => {
          const body = JSON.parse(init.body);
          prompts.push(
            [
              body.systemInstruction?.parts?.[0]?.text ?? "",
              ...body.contents[0].parts.map((p: { text?: string }) => p.text ?? ""),
            ].join("\n"),
          );
          const q = {
            slotIndex: 0,
            chapterNumber: 1,
            chapterTitle: "Chemical Reactions and Equations",
            type: "VERY_SHORT",
            text: "Why is respiration considered an exothermic reaction? Write the chemical equation.",
            options: [],
            subparts: [],
            answer: "",
            difficulty: "MEDIUM",
            orQuestion: {
              type: "VERY_SHORT",
              text: "What happens when zinc granules are added to dilute sulphuric acid? Write the balanced equation.",
              options: [],
              subparts: [],
              answer: "",
              difficulty: "MEDIUM",
            },
          };
          return new Response(
            JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify([q]) }] }, finishReason: "STOP" }] }),
            { status: 200 },
          );
        }),
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    });

    it("tells the model 2-mark questions have mandatory internal choice for Class 10 and no choice for Class 9", async () => {
      await generatePaperSectionWithGemini({
        className: "Class 10",
        subject: "Science",
        sectionTitle: "Questions 6 to 17: Very Short Answer Questions",
        sectionType: "VERY_SHORT",
        marksEach: 2,
        language: "en",
        difficulty: "BOARD",
        generateDiagrams: false,
        slots: [{ slotIndex: 0, chapterId: "c1", chapterNumber: 1, chapterTitle: "Chemical Reactions and Equations", marks: 2 }],
      });
      expect(prompts[0]).toMatch(/2-mark questions: 100% mandatory internal choice/);
      expect(prompts[0]).not.toMatch(/1-mark & 2-mark questions: Strictly NO internal choice/);

      await generatePaperSectionWithGemini({
        className: "Class 9",
        subject: "Science",
        sectionTitle: "Questions 6 to 17: Very Short Answer Questions",
        sectionType: "VERY_SHORT",
        marksEach: 2,
        language: "en",
        difficulty: "BOARD",
        generateDiagrams: false,
        slots: [{ slotIndex: 0, chapterId: "c1", chapterNumber: 1, chapterTitle: "Matter in Our Surroundings", marks: 2 }],
      });
      expect(prompts[1]).toMatch(/1-mark & 2-mark questions: Strictly NO internal choice/);
    });
  });
});
