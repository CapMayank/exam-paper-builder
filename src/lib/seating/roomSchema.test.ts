import { describe, expect, it } from "vitest";
import { seatingRoomPatchSchema } from "../schemas";

const table = (id: string, blocked: number[] = []) => ({ id, x: 0, y: 0, rot: 0, seats: 2, examSeats: 2, blocked });
const layout = (tables: ReturnType<typeof table>[]) => ({ layout: { mode: "free", rows: [], tables } });

describe("seating room layout schema", () => {
  it("accepts tables with their own ids and blocked seats on the table", () => {
    expect(seatingRoomPatchSchema.safeParse(layout([table("a", [1]), table("b")])).success).toBe(true);
  });
  it("refuses two tables with the same id", () => {
    expect(seatingRoomPatchSchema.safeParse(layout([table("a"), table("a")])).success).toBe(false);
  });
  it("refuses a blocked seat the table does not have", () => {
    expect(seatingRoomPatchSchema.safeParse(layout([table("a", [2])])).success).toBe(false);
  });
});
