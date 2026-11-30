import { describe, expect, it } from "vitest";
import { libraryGroups, subjectCategory } from "./library";

const cats = (subject: string, showAll = false, query = "") => libraryGroups({ subject, showAll, query }).map((g) => g.category);

describe("subjectCategory", () => {
  it("maps each KG subject to its activity group", () => {
    expect(subjectCategory("English")).toBe("english");
    expect(subjectCategory("Mathematics")).toBe("math");
    expect(subjectCategory("Hindi")).toBe("hindi");
    expect(subjectCategory("General Knowledge")).toBe("gk");
    expect(subjectCategory("General Awareness (EVS)")).toBe("gk");
    expect(subjectCategory("Rhymes & Activities")).toBe("general");
  });

  it("falls back to the fun group for anything else", () => {
    expect(subjectCategory("Sanskrit")).toBe("general");
    expect(subjectCategory(undefined)).toBe("general");
  });
});

describe("libraryGroups", () => {
  it("shows the subject's own group, then fun & drawing", () => {
    expect(cats("English")).toEqual(["english", "general"]);
    expect(cats("Mathematics")).toEqual(["math", "general"]);
  });

  it("shows Hindi activities first for a Hindi worksheet", () => {
    const r = libraryGroups({ subject: "Hindi", showAll: false, query: "" });
    expect(r.map((g) => g.category)).toEqual(["hindi", "general"]);
    expect(r[0].plugins.map((p) => p.type)).toEqual(["KDG_HINDI_VARNAMALA",
      "KDG_HINDI_MISSING",
      "KDG_HINDI_FIRST_LETTER",
      "KDG_HINDI_LETTER_MATCH",
      "KDG_HINDI_BARAKHADI",
      "KDG_HINDI_TEXT_MATCH",
      "KDG_HINDI_MATRA_MATCH",
      "KDG_HINDI_JOIN_LETTERS",
      "KDG_HINDI_SENTENCE_BLANK",
      "KDG_HINDI_UNJUMBLE",
      "KDG_HINDI_ANSWER_LINES",
    ]);
  });

  it("shows GK activities first for a GK worksheet", () => {
    const r = libraryGroups({ subject: "General Knowledge", showAll: false, query: "" });
    expect(r.map((g) => g.category)).toEqual(["gk", "general"]);
    expect(r[0].plugins.map((p) => p.type)).toEqual(["KDG_EVS_SORT", "KDG_EVS_NAME", "KDG_EVS_ODD_ONE", "KDG_EVS_HOME"]);
  });

  it("lists fun & drawing only once for Rhymes & Activities", () => {
    expect(cats("Rhymes & Activities")).toEqual(["general"]);
  });

  it("shows every non-empty group with the subject's first when showing all", () => {
    expect(cats("Mathematics", true)).toEqual(["math", "english", "general", "hindi", "gk"]);
    expect(cats("English", true)).toEqual(["english", "math", "general", "hindi", "gk"]);
  });

  it("searches every group by name or description", () => {
    const r = libraryGroups({ subject: "English", showAll: false, query: "COUNT" });
    const types = r.flatMap((g) => g.plugins.map((p) => p.type));
    expect(types).toContain("KDG_COUNT_ITEMS");
    for (const g of r) {
      for (const p of g.plugins) expect(`${p.label} ${p.shortLabel} ${p.description}`.toLowerCase()).toContain("count");
    }
  });

  it("returns no groups when nothing matches", () => {
    expect(libraryGroups({ subject: "English", showAll: false, query: "zzzz" })).toEqual([]);
  });

  it("gives every subject activities of its own", () => {
    for (const subject of ["English", "Mathematics", "Hindi", "General Knowledge", "Rhymes & Activities"]) {
      expect(libraryGroups({ subject, showAll: false, query: "" })[0].plugins.length, subject).toBeGreaterThanOrEqual(3);
    }
  });
});
