export type Roll = string;                       // digits only
export type ClassRange = { className: string; from: Roll; to: Roll; excluded: Roll[]; extra: Roll[] };
export type Table = { id: string; x: number; y: number; rot: 0 | 90; seats: number; examSeats: number; blocked: number[] };
export type RowSpec = { tables: { seats: number; examSeats?: number }[] };
export type RoomLayout = { mode: "rows" | "free"; rows: RowSpec[]; tables: Table[] };
export type Room = { id: string; name: string; boardSide: "top" | "bottom" | "left" | "right"; doorSide: string | null; layout: RoomLayout };
export type SeatRef = string;                    // `${tableId}:${seatIndex}`
export type Walk = "row" | "rowSnake" | "col" | "colSnake" | "table";
export type Corner = "frontLeft" | "frontRight" | "backLeft" | "backRight";
export type RollOrder = { walk: Walk; corner: Corner; descending: boolean };
export type ClassPlacement = { mode: "inOrder" | "spread" | "onlyRooms"; roomIds: string[] };
export type RoomRule = { allowedClasses: string[] | null; maxSeats: number | null; skip: boolean };
export type GenOptions = {
  lanes: 2 | 3 | 4;
  pairing: "auto" | string[][];                  // manual: one queue of classNames per lane
  order: RollOrder;
  classOrder: Record<string, Partial<RollOrder>>;
  placement: Record<string, ClassPlacement>;
  roomRules: Record<string, RoomRule>;
  roomOrder: string[];
  leftover: "onePerTable" | "gapSeat" | "allowSame";
  startClass: string | null;
  /** Seed for the cross-room shuffle: which room gets which run of each spread class's rolls. Absent = rooms in order. */
  mix?: number;
  /** With mix: deal a spread class's rolls one by one at random (gaps inside a room) instead of in unbroken runs. Absent = false (unbroken runs). */
  scatter?: boolean;
};
export type Pin = { roll: Roll; roomId: string; seat: SeatRef };
export type KeepApart = [Roll, Roll];
export type Assignment = Record<string, Record<SeatRef, Roll>>;   // roomId → seat → roll
export type GenResult = { seats: Assignment; unseated: Roll[]; relaxed: string[] };
export type Problem = { level: "error" | "warning"; code: string; message: string; rooms?: string[]; seats?: SeatRef[]; rolls?: Roll[] };
export type SeatingBlock = { id: string; title: string; timeText: string; dates: string[]; classes: string[] };
