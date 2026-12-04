import { describe, expect, it } from "vitest";
import type { ExamView } from "@/lib/exams/types";
import { cardDataKey, cutStackPages, matchClass, subjectRows, timingFor } from "./layout";

function exam(): ExamView {
  const slot = (className: string, subject: string, examDate: string, blockId = "b1") => ({ className, subject, examDate, blockId });
  return {
    blocks: [{ id: "b1", title: "Morning", position: 0, timeText: "8:00 AM to 10:00 AM", dates: [], classes: ["Class 10"] }],
    slots: [
      slot("Class 10", "Hindi", "2026-12-10"),
      slot("Class 10", "GK", "2026-12-12"),
      slot("Class 9", "Maths", "2026-12-11"),
      slot("Class 10", "Drawing", "2026-12-12"),
      slot("Class 10", "", "2026-12-14"),
    ],
  } as unknown as ExamView;
}

describe("subjectRows", () => {
  it("merges same-day papers, sorts by date, upper-cases", () => {
    const rows = subjectRows(exam(), "Class 10");
    expect(rows).toHaveLength(2);
    expect(rows[0].subjects).toBe("HINDI");
    expect(rows[1]).toEqual({ date: "2026-12-12", dateText: "12-12-2026", day: "Saturday", subjects: "GK / DRAWING" });
  });
});

describe("timingFor", () => {
  it("returns block time or null", () => {
    expect(timingFor(exam(), "Class 10")).toBe("8:00 AM to 10:00 AM");
    expect(timingFor(exam(), "Class 9")).toBeNull();
  });
});

describe("matchClass", () => {
  it("matches", () => {
    expect(matchClass("10th", ["Class 9", "Class 10"])).toBe("Class 10");
    expect(matchClass("KGI", ["LKG", "UKG"])).toBe("LKG");
    expect(matchClass("KGII", ["LKG", "UKG"])).toBe("UKG");
    expect(matchClass("NURSERY", ["Nursery"])).toBe("Nursery");
    expect(matchClass("13th", ["Class 10"])).toBeNull();
  });
  it("is null when ambiguous", () => {
    expect(matchClass("LKG", ["LKG", "KG I"])).toBeNull();
  });
});

describe("cutStackPages", () => {
  const nums = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  it("orders for cutting", () => {
    const p = cutStackPages(nums(59));
    expect(p).toHaveLength(15);
    expect(p[0]).toEqual([1, 16, 31, 46]);
    expect(p[1]).toEqual([2, 17, 32, 47]);
    expect(p[14]).toEqual([15, 30, 45, null]);
    expect(cutStackPages(nums(8))).toEqual([[1, 3, 5, 7], [2, 4, 6, 8]]);
    expect(cutStackPages([])).toEqual([]);
    expect(cutStackPages([1])).toEqual([[1, null, null, null]]);
  });
});

describe("cardDataKey", () => {
  const base = () => ({ status: "CIRCULATED", signatureMode: "SIGNED", blocks: [{ id: "b1", title: "M", position: 0, timeText: "8 to 10", dates: [], classes: ["Class 10"] }], slots: [{ className: "Class 10", subject: "Hindi", examDate: "2026-12-10", blockId: "b1" }, { className: "Class 9", subject: "Maths", examDate: "2026-12-11", blockId: "b1" }] }) as unknown as ExamView;
  it("is stable for unrelated changes and differs for card data", () => {
    const k = cardDataKey(base(), "Class 10");
    const other = base(); other.slots[1].subject = "Art";
    expect(cardDataKey(other, "Class 10")).toBe(k);
    const subj = base(); subj.slots[0].subject = "English";
    const date = base(); date.slots[0].examDate = "2026-12-12";
    const time = base(); time.blocks[0].timeText = "9 to 11";
    const status = { ...base(), status: "DRAFT" } as unknown as ExamView;
    const sig = { ...base(), signatureMode: "BLANK" } as unknown as ExamView;
    for (const e of [subj, date, time, status, sig]) expect(cardDataKey(e, "Class 10")).not.toBe(k);
  });
});
