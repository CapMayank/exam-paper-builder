import { describe, expect, it } from "vitest";
import { blankLine, flatten, lineCount, repeatedRooms, toRooms, type DraftRoom } from "./manualDraft";

const line = (className: string, from: string, to: string, leaveOut = "") => ({ className, from, to, leaveOut });

describe("manual sheet room cards", () => {
  it("groups saved rows by room, in first-appearance order", () => {
    const rooms = toRooms([
      { room: "Room 5", className: "9A", from: "901", to: "920", leaveOut: ["907"] },
      { room: "Hall A", className: "9A", from: "921", to: "945", leaveOut: [] },
      { room: "Room 5", className: "10B", from: "1015", to: "1030", leaveOut: [] },
    ]);
    expect(rooms).toEqual([
      { name: "Room 5", lines: [line("9A", "901", "920", "907"), line("10B", "1015", "1030")] },
      { name: "Hall A", lines: [line("9A", "921", "945")] },
    ]);
  });

  it("flattens cards back to rows, skipping empty lines, and remembers where each row came from", () => {
    const rooms: DraftRoom[] = [
      { name: " Room 5 ", lines: [line("9A", "901", "920", "907, 910"), blankLine(), line("10B", "1015", "1030")] },
      { name: "Hall A", lines: [blankLine()] },
    ];
    const { rows, at } = flatten(rooms);
    expect(rows).toEqual([
      { room: "Room 5", className: "9A", from: "901", to: "920", leaveOut: ["907", "910"] },
      { room: "Room 5", className: "10B", from: "1015", to: "1030", leaveOut: [] },
    ]);
    expect(at).toEqual([{ room: 0, line: 0 }, { room: 0, line: 2 }]);
  });

  it("counts students on a line once the range is complete", () => {
    expect(lineCount(line("9A", "901", "920", "907"))).toBe(19);
    expect(lineCount(line("9A", "901", ""))).toBeNull();
    expect(lineCount(line("9A", "920", "901"))).toBeNull();
  });

  it("spots a room typed on two cards", () => {
    expect([...repeatedRooms([{ name: "Room 5", lines: [] }, { name: "Hall", lines: [] }, { name: " room  5", lines: [] }])]).toEqual([2]);
  });
});
