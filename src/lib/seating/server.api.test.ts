import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import type { ExamView } from "@/lib/exams/types";
import { defaultOptions } from "./generate";
import type { SeatingView } from "./server";

let mockSessionUserId: string | null = null;
vi.mock("@/lib/session", () => ({
  sessionUserId: () => Promise.resolve(mockSessionUserId),
  startSession: () => Promise.resolve(),
  endSession: () => Promise.resolve(),
}));

import { POST as createExam } from "../../app/api/exams/route";
import { DELETE as deleteExam } from "../../app/api/exams/[id]/route";
import { POST as addBlock } from "../../app/api/exams/[id]/blocks/route";
import { PATCH as patchBlock } from "../../app/api/exams/[id]/blocks/[blockId]/route";
import { GET as getSeating } from "../../app/api/exams/[id]/seating/route";
import { POST as prefillEnrolment, PUT as putEnrolment } from "../../app/api/exams/[id]/seating/enrolment/route";
import { POST as postRoom } from "../../app/api/exams/[id]/seating/rooms/route";
import { DELETE as deleteRoom, PATCH as patchRoom, POST as copyRoom } from "../../app/api/exams/[id]/seating/rooms/[roomId]/route";
import { POST as postArrangement } from "../../app/api/exams/[id]/seating/arrangements/route";
import { DELETE as deleteArrangement, PATCH as patchArrangement } from "../../app/api/exams/[id]/seating/arrangements/[arrId]/route";
import { POST as postRevision } from "../../app/api/exams/[id]/seating/arrangements/[arrId]/revisions/route";
import { PATCH as patchRevision, POST as revisionAction } from "../../app/api/exams/[id]/seating/arrangements/[arrId]/revisions/[revId]/route";

const stamp = `${Date.now()}`;
function req(method: string, json?: unknown) {
  return new Request("http://localhost/api/exams/x/seating", {
    method,
    headers: { "Content-Type": "application/json" },
    body: json === undefined ? undefined : JSON.stringify(json),
  });
}
const p = (params: Record<string, string> = {}) => ({ params: Promise.resolve(params) });
async function as<T = unknown>(userId: string, run: () => Promise<Response>): Promise<{ status: number; json: T }> {
  mockSessionUserId = userId;
  const res = await run();
  return { status: res.status, json: (await res.json()) as T };
}
type Err = { error: string };

const table = (seats = 2, examSeats = seats) => ({ id: "t1", x: 0, y: 0, rot: 0 as const, seats, examSeats, blocked: [] as number[] });
const layout = (seats = 2, examSeats = seats) => ({ mode: "rows" as const, rows: [{ tables: [{ seats, examSeats }] }], tables: [table(seats, examSeats)] });
const range = (className: string, from: string, to: string) => ({ className, from, to, excluded: [], extra: [] });

describe("exam seating API", () => {
  let admin = "";
  let teacher = "";
  const examIds: string[] = [];
  let examId = "";
  let otherExamId = "";
  const blocks: string[] = [];

  const exam = async (name: string) => {
    const made = await as<ExamView>(admin, () => createExam(req("POST", { name: `${name} ${stamp}`, examType: "UNIT_TEST", academicSession: "2026–27" }), p()));
    examIds.push(made.json.id);
    return made.json.id;
  };
  const block = async (timeText: string, dates: string[]) => {
    const made = await as<ExamView>(admin, () => addBlock(req("POST", { title: "B", timeText }), p({ id: examId })));
    const id = made.json.blocks[made.json.blocks.length - 1].id;
    for (const d of dates) await as(admin, () => patchBlock(req("PATCH", { addDate: d }), p({ id: examId, blockId: id })));
    blocks.push(id);
    return id;
  };
  const view = async (id = examId) => (await as<SeatingView>(admin, () => getSeating(req("GET"), p({ id })))).json;
  const room = async (name: string, id = examId) => {
    const r = await as<{ id: string }>(admin, () => postRoom(req("POST", { name, layout: layout() }), p({ id })));
    expect(r.status).toBe(200);
    return r.json.id;
  };
  const arrangement = async (name: string, classes: string[], blockId?: string) => {
    const r = await as<{ id: string }>(admin, () => postArrangement(req("POST", { name, classes, blockId }), p({ id: examId })));
    expect(r.status).toBe(200);
    return r.json.id;
  };
  const saveRev = (arrId: string, roomId: string, roll = "1001") =>
    as<{ id: string; number: number }>(admin, () =>
      postRevision(req("POST", { options: defaultOptions(["Class 5"], [roomId]), seats: { [roomId]: { "t1:0": roll } } }), p({ id: examId, arrId })),
    );

  beforeAll(async () => {
    admin = (await prisma.user.create({ data: { name: `seat ${stamp}`, email: `seat-admin-${stamp}@test.internal`, passwordHash: "x", role: "ADMIN" } })).id;
    teacher = (await prisma.user.create({ data: { name: `seatT ${stamp}`, email: `seat-teacher-${stamp}@test.internal`, passwordHash: "x", role: "TEACHER" } })).id;
    examId = await exam("Seating");
    otherExamId = await exam("Seating other");
  });

  afterAll(async () => {
    await prisma.exam.deleteMany({ where: { id: { in: examIds } } });
    await prisma.auditLog.deleteMany({ where: { userId: { in: [admin, teacher] } } });
    await prisma.user.deleteMany({ where: { email: { contains: `-${stamp}@test.internal` } } });
  });

  it("rejects a Teacher with 403", async () => {
    expect((await as(teacher, () => getSeating(req("GET"), p({ id: examId })))).status).toBe(403);
    expect((await as(teacher, () => putEnrolment(req("PUT", { classes: [] }), p({ id: examId })))).status).toBe(403);
    expect((await as(teacher, () => postRoom(req("POST", { name: "x" }), p({ id: examId })))).status).toBe(403);
  });

  it("saves enrolment and reads it back", async () => {
    const put = await as(admin, () =>
      putEnrolment(
        req("PUT", { classes: [{ className: "Class 5", from: "1001", to: "1040", excluded: ["1005"], extra: ["1100"] }, range("Class 6", "2001", "2030")] }),
        p({ id: examId }),
      ),
    );
    expect(put.status).toBe(200);
    const v = await view();
    expect(v.classes).toEqual([
      { className: "Class 5", from: "1001", to: "1040", excluded: ["1005"], extra: ["1100"] },
      range("Class 6", "2001", "2030"),
    ]);
    expect(v.rooms).toEqual([]);
  });

  it("refuses overlapping rolls and leaves the saved list alone", async () => {
    const res = await as<Err>(admin, () => putEnrolment(req("PUT", { classes: [range("Class 5", "1001", "1040"), range("Class 6", "1030", "1060")] }), p({ id: examId })));
    expect(res.status).toBe(400);
    expect(res.json.error).toContain("Class 5");
    expect(res.json.error).toContain("Class 6");
    expect((await view()).classes.map((c) => c.className)).toEqual(["Class 5", "Class 6"]);
  });

  it("prefills enrolment from another exam, 404 when it does not exist", async () => {
    await as(admin, () => putEnrolment(req("PUT", { classes: [range("Class 9", "9001", "9010")] }), p({ id: otherExamId })));
    const bad = await as<Err>(admin, () => prefillEnrolment(req("POST", { fromExamId: "nope" }), p({ id: examId })));
    expect(bad.status).toBe(404);
    const ok = await as(admin, () => prefillEnrolment(req("POST", { fromExamId: otherExamId }), p({ id: examId })));
    expect(ok.status).toBe(200);
    expect((await view()).classes.map((c) => c.className)).toEqual(["Class 9"]);
    await as(admin, () => putEnrolment(req("PUT", { classes: [range("Class 5", "1001", "1040"), range("Class 6", "2001", "2030")] }), p({ id: examId })));
  });

  it("rejects examSeats > seats with 400", async () => {
    const res = await as<Err>(admin, () => postRoom(req("POST", { name: "Bad", layout: layout(2, 3) }), p({ id: examId })));
    expect(res.status).toBe(400);
    expect(res.json.error).toContain("examSeats");
    const seats7 = await as(admin, () => postRoom(req("POST", { name: "Bad", layout: layout(7, 7) }), p({ id: examId })));
    expect(seats7.status).toBe(400);
  });

  it("refuses a class that is already in another arrangement", async () => {
    await arrangement("Morning", ["Class 5"]);
    const res = await as<Err>(admin, () => postArrangement(req("POST", { name: "Noon", classes: ["Class 5"] }), p({ id: examId })));
    expect(res.status).toBe(409);
    expect(res.json.error).toContain("Class 5");
    expect(res.json.error).toContain("Morning");
    expect(res.json.error).toContain("Noon");
  });

  it("refuses a room shared by same-time arrangements, allows different-time ones", async () => {
    const same1 = await block("9 to 10", ["2026-12-10", "2026-12-11"]);
    const same2 = await block("9 to 10", ["2026-12-11", "2026-12-12"]);
    const later = await block("1 to 2", ["2026-12-11"]);
    const roomA = await room("Hall A");
    const a = await arrangement("Seniors", ["Class 6"], same1);
    const b = await arrangement("Juniors", [], same2);
    const c = await arrangement("Afternoon", [], later);
    expect((await as(admin, () => patchArrangement(req("PATCH", { roomIds: [roomA] }), p({ id: examId, arrId: a })))).status).toBe(200);

    const clash = await as<Err>(admin, () => patchArrangement(req("PATCH", { roomIds: [roomA] }), p({ id: examId, arrId: b })));
    expect(clash.status).toBe(409);
    expect(clash.json.error).toContain("Hall A");
    expect(clash.json.error).toContain("Seniors");

    const fine = await as(admin, () => patchArrangement(req("PATCH", { roomIds: [roomA] }), p({ id: examId, arrId: c })));
    expect(fine.status).toBe(200);

    // an explicit link counts as same time, and is kept on both sides
    const link = await as(admin, () => patchArrangement(req("PATCH", { sameTimeAs: [a] }), p({ id: examId, arrId: c })));
    expect(link.status).toBe(409);
    const v = await view();
    expect(v.arrangements.find((x) => x.id === a)!.sameTimeAs).toEqual([]);
  });

  it("lets only one of two simultaneous same-time plans take a room", async () => {
    const roomB = await room("Race hall");
    const x = await arrangement("Race X", []);
    const y = await arrangement("Race Y", []);
    expect((await as(admin, () => patchArrangement(req("PATCH", { sameTimeAs: [y] }), p({ id: examId, arrId: x })))).status).toBe(200);
    await Promise.all([
      as(admin, () => patchArrangement(req("PATCH", { roomIds: [roomB] }), p({ id: examId, arrId: x }))),
      as(admin, () => patchArrangement(req("PATCH", { roomIds: [roomB] }), p({ id: examId, arrId: y }))),
    ]).catch(() => null);
    const v = await view();
    const holders = v.arrangements.filter((a) => (a.id === x || a.id === y) && a.roomIds.includes(roomB));
    expect(holders.length).toBeLessThanOrEqual(1);
  });

  it("keeps sameTimeAs symmetric", async () => {
    const x = await arrangement("Link X", []);
    const y = await arrangement("Link Y", []);
    expect((await as(admin, () => patchArrangement(req("PATCH", { sameTimeAs: [y] }), p({ id: examId, arrId: x })))).status).toBe(200);
    let v = await view();
    expect(v.arrangements.find((a) => a.id === y)!.sameTimeAs).toEqual([x]);
    await as(admin, () => patchArrangement(req("PATCH", { sameTimeAs: [] }), p({ id: examId, arrId: x })));
    v = await view();
    expect(v.arrangements.find((a) => a.id === y)!.sameTimeAs).toEqual([]);
  });

  it("returns blocks live from the date sheet", async () => {
    const v = await view();
    const b = v.blocks.find((x) => x.id === blocks[0])!;
    expect(b.timeText).toBe("9 to 10");
    expect(b.dates).toEqual(["2026-12-10", "2026-12-11"]);
  });

  describe("revisions", () => {
    let roomId = "";
    let arrId = "";
    let rev1 = "";
    let rev2 = "";

    beforeAll(async () => {
      // saved seat maps must hold enrolled rolls of the plan's classes
      await as(admin, () => putEnrolment(req("PUT", { classes: [range("Class 5", "1001", "1040"), range("Class 6", "2001", "2030"), range("Rev A", "3001", "3020"), range("Rev B", "4001", "4020"), range("Rev C", "5001", "5020")] }), p({ id: examId })));
      roomId = await room("Revision hall");
      arrId = await arrangement("Revisions", ["Rev A"]);
      await as(admin, () => patchArrangement(req("PATCH", { roomIds: [roomId] }), p({ id: examId, arrId })));
    });

    it("keeps a snapshot of the room layout at save time", async () => {
      const saved = await saveRev(arrId, roomId, "3001");
      expect(saved.status).toBe(200);
      expect(saved.json.number).toBe(1);
      rev1 = saved.json.id;
      const edit = await as(admin, () => patchRoom(req("PATCH", { name: "Renamed hall", layout: layout(4) }), p({ id: examId, roomId })));
      expect(edit.status).toBe(200);
      const v = await view();
      const arr = v.arrangements.find((a) => a.id === arrId)!;
      expect(arr.revisions[0].rooms[0].name).toBe("Revision hall");
      expect(arr.revisions[0].rooms[0].layout.tables[0].seats).toBe(2);
      expect(v.rooms.find((r) => r.id === roomId)!.layout.tables[0].seats).toBe(4);
    });

    it("refuses a seat map with unknown seats or rolls outside the plan's classes", async () => {
      const bad = (seats: Record<string, Record<string, string>>) =>
        as<Err>(admin, () => postRevision(req("POST", { options: defaultOptions(["Rev A"], [roomId]), seats }), p({ id: examId, arrId })));
      expect((await bad({ [roomId]: { "t1:0": "1001" } })).json.error).toContain("not enrolled");
      expect((await bad({ [roomId]: { "t9:0": "3001" } })).status).toBe(400);
      expect((await bad({ nope: { "t1:0": "3001" } })).status).toBe(400);
    });

    it("numbers revisions and refuses edits to an older one", async () => {
      const saved = await saveRev(arrId, roomId, "3002");
      expect(saved.json.number).toBe(2);
      rev2 = saved.json.id;
      const old = await as<Err>(admin, () => patchRevision(req("PATCH", { seats: { [roomId]: { "t1:0": "3009" } } }), p({ id: examId, arrId, revId: rev1 })));
      expect(old.status).toBe(409);
      expect(old.json.error).toContain("Older versions cannot be changed");
      const ok = await as(admin, () => patchRevision(req("PATCH", { seats: { [roomId]: { "t1:0": "3003" } } }), p({ id: examId, arrId, revId: rev2 })));
      expect(ok.status).toBe(200);
      const arr = (await view()).arrangements.find((a) => a.id === arrId)!;
      expect(arr.revisions.find((r) => r.id === rev2)!.seats[roomId]["t1:0"]).toBe("3003");
    });

    it("makes a revision current, which then stays editable", async () => {
      expect((await as(admin, () => revisionAction(req("POST", { makeCurrent: true }), p({ id: examId, arrId, revId: rev1 })))).status).toBe(200);
      let arr = (await view()).arrangements.find((a) => a.id === arrId)!;
      expect(arr.currentRevisionId).toBe(rev1);
      const edit = await as(admin, () => patchRevision(req("PATCH", { seats: { [roomId]: { "t1:0": "3010" } } }), p({ id: examId, arrId, revId: rev1 })));
      expect(edit.status).toBe(200);
      const saved = await saveRev(arrId, roomId, "3004");
      expect(saved.json.number).toBe(3);
      arr = (await view()).arrangements.find((a) => a.id === arrId)!;
      expect(arr.revisions.map((r) => r.number)).toEqual([1, 2, 3]);
      const rev3 = saved.json.id;
      expect((await as(admin, () => patchRevision(req("PATCH", { seats: {} }), p({ id: examId, arrId, revId: rev2 })))).status).toBe(409);
      expect((await as(admin, () => patchRevision(req("PATCH", { seats: {} }), p({ id: examId, arrId, revId: rev3 })))).status).toBe(200);
    });

    it("refuses deleting a room a revision uses", async () => {
      const res = await as<Err>(admin, () => deleteRoom(req("DELETE"), p({ id: examId, roomId })));
      expect(res.status).toBe(409);
      expect(res.json.error).toContain("saved version of the seating plan");
    });

    it("refuses deleting a room that a current revision uses even after it left roomIds", async () => {
      const r = await room("Left behind");
      const a = await arrangement("Left behind arr", ["Rev B"]);
      await as(admin, () => patchArrangement(req("PATCH", { roomIds: [r] }), p({ id: examId, arrId: a })));
      const saved = await saveRev(a, r, "4001");
      await as(admin, () => revisionAction(req("POST", { makeCurrent: true }), p({ id: examId, arrId: a, revId: saved.json.id })));
      await as(admin, () => patchArrangement(req("PATCH", { roomIds: [] }), p({ id: examId, arrId: a })));
      const res = await as<Err>(admin, () => deleteRoom(req("DELETE"), p({ id: examId, roomId: r })));
      expect(res.status).toBe(409);
      expect(res.json.error).toContain("Left behind arr");
    });

    it("drops pins for a deleted room", async () => {
      const r = await room("Pinned");
      const a = await arrangement("Pin arr", []);
      await as(admin, () => patchArrangement(req("PATCH", { roomIds: [r], pins: [{ roll: "1001", roomId: r, seat: "t1:0" }] }), p({ id: examId, arrId: a })));
      expect((await as(admin, () => deleteRoom(req("DELETE"), p({ id: examId, roomId: r })))).status).toBe(200);
      expect((await view()).arrangements.find((x) => x.id === a)!.pins).toEqual([]);
    });

    it("deletes a room nothing uses, and removes it from arrangements", async () => {
      const spare = await room("Spare");
      await as(admin, () => patchArrangement(req("PATCH", { roomIds: [roomId, spare] }), p({ id: examId, arrId })));
      expect((await as(admin, () => deleteRoom(req("DELETE"), p({ id: examId, roomId: spare })))).status).toBe(200);
      const v = await view();
      expect(v.rooms.find((r) => r.id === spare)).toBeUndefined();
      expect(v.arrangements.find((a) => a.id === arrId)!.roomIds).toEqual([roomId]);
    });
  });

  it("copies a room and copies rooms from another exam", async () => {
    const src = await room("Copy me", otherExamId);
    const dup = await as<{ id: string }>(admin, () => copyRoom(req("POST"), p({ id: otherExamId, roomId: src })));
    expect(dup.status).toBe(200);
    expect((await view(otherExamId)).rooms.map((r) => r.name)).toEqual(["Copy me", "Copy me (copy)"]);

    const before = (await view()).rooms.length;
    expect((await as(admin, () => postRoom(req("POST", { copyFromExamId: "nope" }), p({ id: examId })))).status).toBe(404);
    expect((await as(admin, () => postRoom(req("POST", { copyFromExamId: otherExamId }), p({ id: examId })))).status).toBe(200);
    const rooms = (await view()).rooms;
    expect(rooms.length).toBe(before + 2);
    expect(rooms.slice(-2).map((r) => r.name)).toEqual(["Copy me", "Copy me (copy)"]);
    expect(rooms.map((r) => r.id)).not.toContain(src);
  });

  it("deletes an arrangement with its revisions", async () => {
    const roomId = await room("Temp");
    const arrId = await arrangement("Temp arrangement", ["Rev C"]);
    await as(admin, () => patchArrangement(req("PATCH", { roomIds: [roomId] }), p({ id: examId, arrId })));
    expect((await saveRev(arrId, roomId, "5001")).status).toBe(200);
    expect((await as(admin, () => deleteArrangement(req("DELETE"), p({ id: examId, arrId })))).status).toBe(200);
    expect(await prisma.seatingRevision.count({ where: { arrangementId: arrId } })).toBe(0);
  });

  it("rejects bad revision bodies and unknown arrangements", async () => {
    const res = await as(admin, () => postRevision(req("POST", { seats: {} }), p({ id: examId, arrId: "nope" })));
    expect(res.status).toBe(400);
    const missing = await as(admin, () => patchArrangement(req("PATCH", { name: "x" }), p({ id: examId, arrId: "nope" })));
    expect(missing.status).toBe(404);
  });

  it("deletes everything with the exam", async () => {
    const id = await exam("Cascade");
    const r = await room("Gone", id);
    await as(admin, () => putEnrolment(req("PUT", { classes: [range("Class 5", "1001", "1010")] }), p({ id })));
    const made = await as<{ id: string }>(admin, () => postArrangement(req("POST", { name: "Gone arr", classes: ["Class 5"] }), p({ id })));
    await as(admin, () =>
      postRevision(req("POST", { options: defaultOptions(["Class 5"], [r]), seats: { [r]: { "t1:0": "1001" } } }), p({ id, arrId: made.json.id })),
    );
    expect((await as(admin, () => deleteExam(req("DELETE"), p({ id })))).status).toBe(200);
    expect(await prisma.seatingClass.count({ where: { examId: id } })).toBe(0);
    expect(await prisma.seatingRoom.count({ where: { examId: id } })).toBe(0);
    expect(await prisma.seatingArrangement.count({ where: { examId: id } })).toBe(0);
    expect(await prisma.seatingRevision.count({ where: { arrangementId: made.json.id } })).toBe(0);
  });
});
