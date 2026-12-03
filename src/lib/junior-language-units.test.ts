import { describe, expect, it } from "vitest";
import { chapterRole, chapterRoles } from "./paperAutogen";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ensureLanguageNonChapterUnits,
  getLanguageNonChapterUnits,
  hasDomainCovered,
  JUNIOR_ENGLISH_GRAMMAR,
  JUNIOR_ENGLISH_WRITING,
  JUNIOR_HINDI_GRAMMAR,
  JUNIOR_HINDI_WRITING,
} from "./syllabusImport";

const ROLE = { reading: "PASSAGE", writing: "WRITING", grammar: "GRAMMAR" } as const;

describe("language units for Classes 1-8", () => {
  for (const subject of ["English", "Hindi", "Sanskrit"]) {
    it(`${subject}: each unit is recognised as its kind, so its marks never go to a lesson`, () => {
      const units = getLanguageNonChapterUnits(subject, "Class 7");
      expect(units.map((u) => u.domain)).toEqual(["reading", "writing", "grammar"]);
      for (const u of units) {
        expect(chapterRole(u.title, subject), u.title).toBe(ROLE[u.domain]);
        expect(hasDomainCovered(u.title, u.domain), u.title).toBe(true);
      }
    });

    it(`${subject}: titles name junior topics, not board-level ones`, () => {
      const all = getLanguageNonChapterUnits(subject, "Class 6").map((u) => u.title).join(" ");
      expect(all).not.toMatch(/note making|narration|clauses|रस|छंद/i);
    });
  }

  it("names only the grammar each class studies", () => {
    const grammar = (subject: string, cls: number) =>
      getLanguageNonChapterUnits(subject, `Class ${cls}`).find((u) => u.domain === "grammar")!.title;
    for (let cls = 1; cls <= 8; cls++) {
      for (const subject of ["English", "Hindi"]) {
        const title = grammar(subject, cls);
        expect(chapterRole(title, subject), title).toBe("GRAMMAR");
        expect(hasDomainCovered(title, "grammar"), title).toBe(true);
      }
    }
    // the primary classes never see upper-primary topics
    for (const cls of [1, 2, 3, 4]) {
      expect(grammar("English", cls)).not.toMatch(/modals|voice|tenses|homophones|conjunction/i);
      expect(grammar("Hindi", cls)).not.toMatch(/संधि|समास|अलंकार|उपसर्ग|प्रत्यय|अनेकार्थी/);
    }
    expect(grammar("Hindi", 5)).not.toMatch(/संधि|समास|अलंकार/);
    expect(grammar("Hindi", 6)).not.toMatch(/समास|अलंकार/);
    expect(grammar("English", 6)).not.toMatch(/modals|voice/i);
    expect(grammar("Hindi", 8)).toMatch(/अलंकार/);
    expect(grammar("English", 8)).toMatch(/Voice/);
    // every class has its own list
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((c) => grammar("Hindi", c))).size).toBe(8);
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((c) => grammar("English", c))).size).toBe(8);
  });

  it("names only the writing each class does, and a plain unseen passage", () => {
    const unit = (subject: string, cls: number, domain: "reading" | "writing") =>
      getLanguageNonChapterUnits(subject, `Class ${cls}`).find((u) => u.domain === domain)!.title;
    for (const subject of ["English", "Hindi"]) {
      const titles = new Set<string>();
      for (let cls = 1; cls <= 8; cls++) {
        for (const domain of ["reading", "writing"] as const) {
          const title = unit(subject, cls, domain);
          expect(chapterRoles(title, subject), title).toEqual([ROLE[domain]]);
          expect(hasDomainCovered(title, domain), title).toBe(true);
          expect(title).not.toMatch(/note making|poster|advertisement|report|article|विज्ञापन|संदेश|खंड/i);
        }
        titles.add(unit(subject, cls, "writing"));
      }
      expect(titles.size, subject).toBe(8);
    }
    for (const cls of [1, 2, 3]) {
      expect(unit("English", cls, "writing")).not.toMatch(/letter|application|notice|story/i);
      expect(unit("Hindi", cls, "writing")).not.toMatch(/पत्र|निबंध/);
    }
    expect(unit("Hindi", 5, "writing")).not.toMatch(/निबंध|संवाद/);
  });

  it("a lesson about grammar is a lesson, so the book still gets its grammar unit", () => {
    const lessons = [
      { number: 4, title: "अपना हिन्दुस्तान कहाँ है? (Where Is Our India?)" },
      { number: 5, title: "व्याकरण परिवार (The Grammar Family)" },
    ];
    expect(chapterRole(lessons[1].title, "Hindi")).toBe("LESSON");
    expect(hasDomainCovered(lessons[1].title, "grammar")).toBe(false);
    const { chapters, addedUnits } = ensureLanguageNonChapterUnits(lessons, "Hindi", "Class 6");
    expect(addedUnits).toContain("grammar");
    expect(chapters.at(-1)!.title).toMatch(/^व्याकरण: संज्ञा के भेद/);
  });

  it("the one-off rename script uses the same class lists", () => {
    const script = readFileSync(join(__dirname, "../../scripts/fix-junior-grammar-units.mjs"), "utf8");
    for (const list of [JUNIOR_ENGLISH_GRAMMAR, JUNIOR_HINDI_GRAMMAR, JUNIOR_ENGLISH_WRITING, JUNIOR_HINDI_WRITING]) {
      for (const [cls, topics] of Object.entries(list)) expect(script, `Class ${cls}`).toContain(`${cls}: "${topics}"`);
    }
  });

  it("keeps the senior titles for Classes 9-12", () => {
    expect(getLanguageNonChapterUnits("English", "Class 10")[0].title).toMatch(/Note Making/);
  });

  it("adds the three units once to a Class 8 English book made by hand", () => {
    const lessons = [{ number: 1, title: "The Wise Yaksha" }, { number: 2, title: "Azad's Heroism" }];
    const { chapters, addedUnits } = ensureLanguageNonChapterUnits(lessons, "English", "Class 8");
    expect(addedUnits).toEqual(["reading", "writing", "grammar"]);
    expect(ensureLanguageNonChapterUnits(chapters, "English", "Class 8").addedUnits).toEqual([]);
  });
});
