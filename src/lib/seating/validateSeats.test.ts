import { describe, expect, it } from "vitest";
import { buildRows } from "./geometry";
import type { ClassRange, Room } from "./types";
import { seatMapProblem } from "./validateSeats";

const room: Room = { id: "r1", name: "Room 1", boardSide: "top", doorSide: null, layout: { mode: "rows", rows: [], tables: buildRows([{ tables: [{ seats: 2 }] }]) } };
const t = room.layout.tables[0];
const classes: ClassRange[] = [{ className: "6", from: "601", to: "605", excluded: [], extra: [] }];

describe("seatMapProblem", () => {
  it("accepts a valid map", () => expect(seatMapProblem({ r1: { [`${t.id}:0`]: "601", [`${t.id}:1`]: "602" } }, [room], classes)).toBeNull());
  it("rejects an unknown room", () => expect(seatMapProblem({ x: {} }, [room], classes)).toMatch(/not part of this seating plan/));
  it("rejects a seat that does not exist", () => {
    expect(seatMapProblem({ r1: { [`${t.id}:5`]: "601" } }, [room], classes)).toMatch(/no seat/);
    expect(seatMapProblem({ r1: { "t99:0": "601" } }, [room], classes)).toMatch(/no seat/);
  });
  it("rejects a blocked seat", () => {
    const blocked = { ...room, layout: { ...room.layout, tables: [{ ...t, blocked: [0] }] } };
    expect(seatMapProblem({ r1: { [`${t.id}:0`]: "601" } }, [blocked], classes)).toMatch(/no seat/);
  });
  it("rejects a roll that is not enrolled", () => expect(seatMapProblem({ r1: { [`${t.id}:0`]: "999" } }, [room], classes)).toMatch(/not enrolled/));
  it("rejects a roll seated twice", () => expect(seatMapProblem({ r1: { [`${t.id}:0`]: "601", [`${t.id}:1`]: "601" } }, [room], classes)).toMatch(/twice/));
});
