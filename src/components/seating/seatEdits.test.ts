import { describe, expect, it } from "vitest";
import { buildRows } from "@/lib/seating/geometry";
import type { Assignment, Pin, Room } from "@/lib/seating/types";
import { clearSeat, lanePaths, moveOrSwap, pinHere, pinsAfterClear, pinsAfterMove, unpin } from "./seatEdits";

const room = (id: string, blocked: number[] = []): Room => {
  const tables = buildRows([{ tables: [{ seats: 2 }, { seats: 2 }] }]).map((t, i) => ({ ...t, id: `${id}t${t.id}`, blocked: i === 0 ? blocked : [] }));
  return { id, name: id, boardSide: "top", doorSide: null, layout: { mode: "rows", rows: [], tables } };
};
const r1 = room("r1", [1]);
const r2 = room("r2");
const [a, b] = r1.layout.tables;
const seats: Assignment = { r1: { [`${a.id}:0`]: "1001", [`${b.id}:0`]: "1002" }, r2: { [`${r2.layout.tables[0].id}:0`]: "2001" } };

describe("seat edits", () => {
  it("swaps within a room", () => {
    const out = moveOrSwap([r1, r2], seats, { roomId: "r1", seat: `${a.id}:0` }, { roomId: "r1", seat: `${b.id}:0` })!;
    expect(out.r1[`${a.id}:0`]).toBe("1002");
    expect(out.r1[`${b.id}:0`]).toBe("1001");
    expect(seats.r1[`${a.id}:0`]).toBe("1001");
  });
  it("swaps across rooms", () => {
    const s2 = `${r2.layout.tables[0].id}:0`;
    const out = moveOrSwap([r1, r2], seats, { roomId: "r1", seat: `${a.id}:0` }, { roomId: "r2", seat: s2 })!;
    expect(out.r1[`${a.id}:0`]).toBe("2001");
    expect(out.r2[s2]).toBe("1001");
  });
  it("moves to an empty seat", () => {
    const out = moveOrSwap([r1, r2], seats, { roomId: "r1", seat: `${a.id}:0` }, { roomId: "r2", seat: `${r2.layout.tables[1].id}:1` })!;
    expect(out.r1[`${a.id}:0`]).toBeUndefined();
    expect(out.r2[`${r2.layout.tables[1].id}:1`]).toBe("1001");
  });
  it("refuses a blocked seat, a missing seat and an empty origin", () => {
    expect(moveOrSwap([r1, r2], seats, { roomId: "r1", seat: `${a.id}:0` }, { roomId: "r1", seat: `${a.id}:1` })).toBeNull();
    expect(moveOrSwap([r1, r2], seats, { roomId: "r1", seat: `${a.id}:0` }, { roomId: "r1", seat: "nope:0" })).toBeNull();
    expect(moveOrSwap([r1, r2], seats, { roomId: "r1", seat: `${b.id}:1` }, { roomId: "r1", seat: `${a.id}:0` })).toBeNull();
    expect(moveOrSwap([r1, r2], seats, { roomId: "r1", seat: `${a.id}:0` }, { roomId: "r1", seat: `${a.id}:0` })).toBeNull();
  });
  it("clears a seat", () => {
    expect(clearSeat(seats, { roomId: "r1", seat: `${a.id}:0` }).r1[`${a.id}:0`]).toBeUndefined();
  });
  it("pins, replacing the roll's earlier pin, and unpins", () => {
    const p1: Pin[] = [{ roll: "1001", roomId: "r1", seat: "x:0" }, { roll: "1002", roomId: "r1", seat: "y:0" }];
    const out = pinHere(p1, "1001", { roomId: "r2", seat: "z:1" });
    expect(out).toEqual([{ roll: "1002", roomId: "r1", seat: "y:0" }, { roll: "1001", roomId: "r2", seat: "z:1" }]);
    expect(unpin(out, "1001")).toEqual([{ roll: "1002", roomId: "r1", seat: "y:0" }]);
  });
  it("makes one walk path per lane", () => {
    const full: Record<string, string> = {};
    r2.layout.tables.forEach((t) => [0, 1].forEach((i) => (full[`${t.id}:${i}`] = `${t.id}${i}`)));
    const paths = lanePaths(r2, full, { lanes: 2, order: { walk: "row", corner: "frontLeft", descending: false }, classOrder: {} }, () => "A");
    expect(paths).toHaveLength(2);
    expect(paths.flat()).toHaveLength(4);
    const row = (o: object) => lanePaths(r2, full, { lanes: 2, order: { walk: "row", corner: "frontLeft", descending: false }, classOrder: { A: o } }, () => "A");
    expect(paths[0]).toEqual(["r2tt1:0", "r2tt2:0"]);
    expect(row({ corner: "frontRight" })[0]).toEqual(["r2tt2:0", "r2tt1:0"]);
  });

  describe("pins follow their roll", () => {
    const A = { roomId: "r1", seat: `${a.id}:0` };
    const B = { roomId: "r1", seat: `${b.id}:0` };
    const C = { roomId: "r2", seat: `${r2.layout.tables[1].id}:1` };
    it("moves a pinned roll's pin", () => {
      expect(pinsAfterMove([{ roll: "1001", ...A }], seats, A, C)).toEqual([{ roll: "1001", ...C }]);
    });
    it("swaps two pinned rolls with their pins", () => {
      const out = pinsAfterMove([{ roll: "1001", ...A }, { roll: "1002", ...B }], seats, A, B);
      expect(out).toEqual([{ roll: "1001", ...B }, { roll: "1002", ...A }]);
    });
    it("swaps a pinned with an unpinned roll", () => {
      expect(pinsAfterMove([{ roll: "1002", ...B }], seats, A, B)).toEqual([{ roll: "1002", ...A }]);
    });
    it("leaves unrelated pins alone (same array)", () => {
      const pins = [{ roll: "2001", roomId: "r2", seat: `${r2.layout.tables[0].id}:0` }];
      expect(pinsAfterMove(pins, seats, A, B)).toBe(pins);
    });
    it("removes the pin when its seat is cleared", () => {
      expect(pinsAfterClear([{ roll: "1001", ...A }, { roll: "1002", ...B }], seats, A)).toEqual([{ roll: "1002", ...B }]);
      const pins = [{ roll: "1002", ...B }];
      expect(pinsAfterClear(pins, seats, A)).toBe(pins);
    });
  });
});
