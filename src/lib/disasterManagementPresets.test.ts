import { describe, expect, it } from "vitest";
import { presetsForBook, suggestPreset } from "./blueprintSetupPlan";
import { STANDARD_CURRICULUM_PRESETS } from "./curriculumPresets";
import { builtInBlueprintPresets } from "./presets";

describe("Disaster Management topic books", () => {
  for (const className of ["Class 10", "Class 12"]) {
    it(`${className} has an importable topic book that the school's 50-mark pattern is offered for`, () => {
      const book = STANDARD_CURRICULUM_PRESETS.find((p) => p.className === className && p.subject === "Disaster Management");
      expect(book).toBeTruthy();
      expect(book!.chapters.length).toBeGreaterThanOrEqual(10);
      expect(book!.chapters.map((c) => c.number)).toEqual(book!.chapters.map((_, i) => i + 1));

      const setupBook = { className, subject: book!.subject };
      expect(presetsForBook(builtInBlueprintPresets(), setupBook).length).toBeGreaterThan(0);
      expect(suggestPreset(builtInBlueprintPresets(), setupBook)?.subjectName).toBe("Disaster Management");
    });
  }
});
