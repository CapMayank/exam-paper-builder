import "server-only";
import type { Prisma } from "@prisma/client";
import { HttpError, type SessionUser } from "@/lib/api";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { validateEnrolment } from "./rolls";
import { seatMapProblem } from "./validateSeats";
import { sameTime, type TimeInfo } from "./sameTime";
import type { Assignment, ClassRange, SeatingBlock, GenOptions, KeepApart, Pin, Room, RoomLayout } from "./types";

export type { SeatingBlock };
export type RevisionView = { id: string; number: number; createdAt: string; options: GenOptions; rooms: Room[]; seats: Assignment };
export type ArrangementView = {
  id: string;
  name: string;
  blockId: string | null;
  classes: string[];
  roomIds: string[];
  sameTimeAs: string[];
  pins: Pin[];
  keepApart: KeepApart[];
  currentRevisionId: string | null;
  revisions: RevisionView[];
};
export type SeatingView = { classes: ClassRange[]; rooms: Room[]; arrangements: ArrangementView[]; blocks: SeatingBlock[] };

export type RoomInput = { name: string; boardSide?: Room["boardSide"]; doorSide?: string | null; layout?: RoomLayout };
export type RoomPatch = Partial<RoomInput>;
export type ArrangementPatch = {
  name?: string;
  blockId?: string | null;
  classes?: string[];
  roomIds?: string[];
  sameTimeAs?: string[];
  pins?: Pin[];
  keepApart?: KeepApart[];
};

const EMPTY_LAYOUT: RoomLayout = { mode: "rows", rows: [], tables: [] };

function parse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}
const list = (json: string) => parse<unknown[]>(json, []).filter((x): x is string => typeof x === "string");

async function requireExam(examId: string, what = "Exam") {
  const exam = await prisma.exam.findUnique({ where: { id: examId }, select: { id: true, name: true } });
  if (!exam) throw new HttpError(404, `${what} not found`);
  return exam;
}
const audit = (user: SessionUser, examId: string, what: string, details: Record<string, unknown> = {}) =>
  recordAudit(user, "SEATING_UPDATE", "EXAM", examId, { what, ...details });

// ---- views ----

type RoomRow = { id: string; name: string; boardSide: string; doorSide: string | null; layoutJson: string };
const toRoom = (r: RoomRow): Room => ({
  id: r.id,
  name: r.name,
  boardSide: r.boardSide as Room["boardSide"],
  doorSide: r.doorSide,
  layout: parse<RoomLayout>(r.layoutJson, EMPTY_LAYOUT),
});

type ArrRow = {
  id: string; name: string; blockId: string | null; classesJson: string; roomIdsJson: string; sameTimeAsJson: string;
  pinsJson: string; keepApartJson: string; currentRevisionId: string | null;
  revisions: { id: string; number: number; createdAt: Date; optionsJson: string; roomsSnapshotJson: string; seatsJson: string }[];
};
const toArrangement = (a: ArrRow): ArrangementView => ({
  id: a.id,
  name: a.name,
  blockId: a.blockId,
  classes: list(a.classesJson),
  roomIds: list(a.roomIdsJson),
  sameTimeAs: list(a.sameTimeAsJson),
  pins: parse<Pin[]>(a.pinsJson, []),
  keepApart: parse<KeepApart[]>(a.keepApartJson, []),
  currentRevisionId: a.currentRevisionId,
  revisions: [...a.revisions]
    .sort((x, y) => x.number - y.number)
    .map((r) => ({
      id: r.id,
      number: r.number,
      createdAt: r.createdAt.toISOString(),
      options: parse<GenOptions>(r.optionsJson, {} as GenOptions),
      rooms: parse<Room[]>(r.roomsSnapshotJson, []),
      seats: parse<Assignment>(r.seatsJson, {}),
    })),
});

export async function loadSeating(examId: string): Promise<SeatingView> {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      seatingClasses: { orderBy: { position: "asc" } },
      seatingRooms: { orderBy: { position: "asc" } },
      seatingArrangements: { include: { revisions: true }, orderBy: { id: "asc" } },
      blocks: { orderBy: { position: "asc" } },
    },
  });
  if (!exam) throw new HttpError(404, "Exam not found");
  return {
    classes: exam.seatingClasses.map((c) => ({ className: c.className, from: c.rollFrom, to: c.rollTo, excluded: list(c.excludedJson), extra: list(c.extraJson) })),
    rooms: exam.seatingRooms.map(toRoom),
    arrangements: exam.seatingArrangements.map(toArrangement),
    blocks: exam.blocks.map((b) => ({ id: b.id, title: b.title, timeText: b.timeText, dates: list(b.datesJson), classes: list(b.classesJson) })),
  };
}

// ---- enrolment ----

const classRows = (examId: string, classes: ClassRange[]) =>
  classes.map((c, position) => ({
    examId, position, className: c.className, rollFrom: c.from, rollTo: c.to,
    excludedJson: JSON.stringify(c.excluded), extraJson: JSON.stringify(c.extra),
  }));

export async function saveEnrolment(examId: string, classes: ClassRange[], user: SessionUser) {
  await requireExam(examId);
  const names = classes.map((c) => c.className);
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) throw new HttpError(400, `${dup} is listed twice. Each class can have only one roll range.`);
  const errors = validateEnrolment(classes).filter((p) => p.level === "error");
  if (errors.length) throw new HttpError(400, errors.map((e) => e.message).join(" "));
  await prisma.$transaction([
    prisma.seatingClass.deleteMany({ where: { examId } }),
    prisma.seatingClass.createMany({ data: classRows(examId, classes) }),
  ]);
  await audit(user, examId, "enrolment saved", { classes: classes.length });
  return loadSeating(examId);
}

export async function prefillEnrolmentFromExam(examId: string, fromExamId: string, user: SessionUser) {
  await requireExam(examId);
  await requireExam(fromExamId, "The exam to copy from");
  const source = (await loadSeating(fromExamId)).classes;
  await prisma.$transaction([
    prisma.seatingClass.deleteMany({ where: { examId } }),
    prisma.seatingClass.createMany({ data: classRows(examId, source) }),
  ]);
  await audit(user, examId, "enrolment copied", { fromExamId, classes: source.length });
  return loadSeating(examId);
}

// ---- rooms ----

async function nextRoomPosition(examId: string) {
  const last = await prisma.seatingRoom.findFirst({ where: { examId }, orderBy: { position: "desc" }, select: { position: true } });
  return (last?.position ?? -1) + 1;
}

export async function createRoom(examId: string, input: RoomInput, user: SessionUser) {
  await requireExam(examId);
  const room = await prisma.seatingRoom.create({
    data: {
      examId, position: await nextRoomPosition(examId), name: input.name, boardSide: input.boardSide ?? "top",
      doorSide: input.doorSide ?? null, layoutJson: JSON.stringify(input.layout ?? EMPTY_LAYOUT),
    },
  });
  await audit(user, examId, "room added", { room: room.name });
  return toRoom(room);
}

async function findRoom(examId: string, roomId: string) {
  const room = await prisma.seatingRoom.findFirst({ where: { id: roomId, examId } });
  if (!room) throw new HttpError(404, "Room not found");
  return room;
}

export async function updateRoom(examId: string, roomId: string, patch: RoomPatch, user: SessionUser) {
  await findRoom(examId, roomId);
  const room = await prisma.seatingRoom.update({
    where: { id: roomId },
    data: {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.boardSide !== undefined ? { boardSide: patch.boardSide } : {}),
      ...(patch.doorSide !== undefined ? { doorSide: patch.doorSide } : {}),
      ...(patch.layout !== undefined ? { layoutJson: JSON.stringify(patch.layout) } : {}),
    },
  });
  await audit(user, examId, "room changed", { room: room.name });
  return toRoom(room);
}

export async function deleteRoom(examId: string, roomId: string, user: SessionUser) {
  const room = await findRoom(examId, roomId);
  const arrangements = await prisma.seatingArrangement.findMany({ where: { examId }, include: { revisions: true } });
  for (const a of arrangements) {
    const newest = a.revisions.reduce<(typeof a.revisions)[number] | null>((m, r) => (!m || r.number > m.number ? r : m), null);
    const current = a.revisions.find((r) => r.id === a.currentRevisionId);
    const uses = (r?: { roomsSnapshotJson: string } | null) => !!r && parse<Room[]>(r.roomsSnapshotJson, []).some((x) => x.id === roomId);
    if (uses(newest) || uses(current)) {
      throw new HttpError(409, `"${room.name}" is used by a saved version of the seating plan "${a.name}". Save and use a new version of that plan without this room first.`);
    }
  }
  const touched = arrangements.filter((a) => list(a.roomIdsJson).includes(roomId) || parse<Pin[]>(a.pinsJson, []).some((p) => p.roomId === roomId));
  await prisma.$transaction([
    ...touched.map((a) =>
      prisma.seatingArrangement.update({
        where: { id: a.id },
        data: {
          roomIdsJson: JSON.stringify(list(a.roomIdsJson).filter((x) => x !== roomId)),
          pinsJson: JSON.stringify(parse<Pin[]>(a.pinsJson, []).filter((p) => p.roomId !== roomId)),
        },
      }),
    ),
    prisma.seatingRoom.delete({ where: { id: roomId } }),
  ]);
  await audit(user, examId, "room deleted", { room: room.name });
  return { ok: true };
}

export async function copyRoom(examId: string, roomId: string, user: SessionUser) {
  const src = await findRoom(examId, roomId);
  const room = await prisma.seatingRoom.create({
    data: {
      examId, position: await nextRoomPosition(examId), name: `${src.name} (copy)`, boardSide: src.boardSide,
      doorSide: src.doorSide, layoutJson: src.layoutJson,
    },
  });
  await audit(user, examId, "room copied", { room: src.name });
  return toRoom(room);
}

export async function copyRoomsFromExam(examId: string, fromExamId: string, user: SessionUser) {
  await requireExam(examId);
  await requireExam(fromExamId, "The exam to copy from");
  const source = await prisma.seatingRoom.findMany({ where: { examId: fromExamId }, orderBy: { position: "asc" } });
  const start = await nextRoomPosition(examId);
  await prisma.seatingRoom.createMany({
    data: source.map((r, i) => ({ examId, position: start + i, name: r.name, boardSide: r.boardSide, doorSide: r.doorSide, layoutJson: r.layoutJson })),
  });
  await audit(user, examId, "rooms copied", { fromExamId, rooms: source.length });
  return loadSeating(examId);
}

// ---- arrangements ----

export { sameTime };

async function findArrangement(examId: string, arrId: string) {
  const a = await prisma.seatingArrangement.findFirst({ where: { id: arrId, examId }, include: { revisions: true } });
  if (!a) throw new HttpError(404, "Seating plan not found");
  return a;
}

type Tx = Prisma.TransactionClient;

async function assertClassesFree(db: Tx, examId: string, classes: string[], name: string, exceptId?: string) {
  const others = await db.seatingArrangement.findMany({ where: { examId, ...(exceptId ? { id: { not: exceptId } } : {}) } });
  for (const cls of classes) {
    const owner = others.find((o) => list(o.classesJson).includes(cls));
    if (owner) throw new HttpError(409, `${cls} is already in the seating plan "${owner.name}", so it cannot also be in "${name}". A class can be in only one seating plan.`);
  }
}

export async function createArrangement(examId: string, input: { name: string; blockId?: string | null; classes: string[] }, user: SessionUser) {
  await requireExam(examId);
  if (input.blockId && !(await prisma.examBlock.findFirst({ where: { id: input.blockId, examId } }))) throw new HttpError(404, "Date sheet block not found");
  // check and create together, so two plans made at the same moment cannot both take a class
  const a = await prisma.$transaction(async (tx) => {
    await assertClassesFree(tx, examId, input.classes, input.name);
    return tx.seatingArrangement.create({
      data: { examId, name: input.name, blockId: input.blockId ?? null, classesJson: JSON.stringify([...new Set(input.classes)]) },
      include: { revisions: true },
    });
  });
  await audit(user, examId, "arrangement added", { arrangement: a.name });
  return toArrangement(a);
}

/**
 * All checks (class owner, room clash with same-time plans) and all writes (this plan and the other side of
 * each "same time" link) run in one transaction, so two quick or simultaneous changes cannot both pass the
 * checks and leave two same-time plans sharing a room or a one-sided link.
 */
export async function updateArrangement(examId: string, id: string, patch: ArrangementPatch, user: SessionUser) {
  const updated = await prisma.$transaction(async (tx) => {
    const cur = await tx.seatingArrangement.findFirst({ where: { id, examId } });
    if (!cur) throw new HttpError(404, "Seating plan not found");
    const name = patch.name ?? cur.name;
    if (patch.classes) await assertClassesFree(tx, examId, patch.classes, name, id);
    if (patch.blockId && !(await tx.examBlock.findFirst({ where: { id: patch.blockId, examId } }))) throw new HttpError(404, "Date sheet block not found");

    const all = await tx.seatingArrangement.findMany({ where: { examId } });
    const roomRows = await tx.seatingRoom.findMany({ where: { examId }, select: { id: true, name: true } });
    const roomNames = new Map(roomRows.map((r) => [r.id, r.name]));
    const roomIds = patch.roomIds ?? list(cur.roomIdsJson);
    if (patch.roomIds && roomIds.some((r) => !roomNames.has(r))) throw new HttpError(404, "Room not found");
    const links = patch.sameTimeAs ? [...new Set(patch.sameTimeAs)] : list(cur.sameTimeAsJson);
    if (patch.sameTimeAs) {
      if (links.includes(id)) throw new HttpError(400, "A seating plan cannot be at the same time as itself.");
      if (links.some((l) => !all.some((o) => o.id === l))) throw new HttpError(404, "Seating plan not found");
    }

    // a room cannot serve two plans that sit at the same time
    if (patch.roomIds || patch.blockId !== undefined || patch.sameTimeAs) {
      const blocks = (await tx.examBlock.findMany({ where: { examId }, orderBy: { position: "asc" } }))
        .map((b) => ({ id: b.id, title: b.title, timeText: b.timeText, dates: list(b.datesJson), classes: list(b.classesJson) }));
      const me: TimeInfo = { id, blockId: patch.blockId !== undefined ? patch.blockId : cur.blockId, sameTimeAs: links };
      for (const o of all) {
        if (o.id === id) continue;
        const theirs: TimeInfo = { id: o.id, blockId: o.blockId, sameTimeAs: list(o.sameTimeAsJson) };
        if (!sameTime(me, theirs, blocks)) continue;
        const shared = list(o.roomIdsJson).find((r) => roomIds.includes(r));
        if (shared) throw new HttpError(409, `${roomNames.get(shared) ?? "A room"} is already used by "${o.name}", which is at the same time as "${name}". Pick another room.`);
      }
    }

    const prevLinks = list(cur.sameTimeAsJson);
    const added = links.filter((l) => !prevLinks.includes(l));
    const removed = prevLinks.filter((l) => !links.includes(l));
    for (const otherId of [...added, ...removed]) {
      const other = all.find((o) => o.id === otherId);
      if (!other) continue;
      const next = added.includes(otherId) ? [...new Set([...list(other.sameTimeAsJson), id])] : list(other.sameTimeAsJson).filter((x) => x !== id);
      await tx.seatingArrangement.update({ where: { id: otherId }, data: { sameTimeAsJson: JSON.stringify(next) } });
    }
    return tx.seatingArrangement.update({
      where: { id },
      data: {
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.blockId !== undefined ? { blockId: patch.blockId } : {}),
        ...(patch.classes ? { classesJson: JSON.stringify([...new Set(patch.classes)]) } : {}),
        ...(patch.roomIds ? { roomIdsJson: JSON.stringify([...new Set(roomIds)]) } : {}),
        ...(patch.sameTimeAs ? { sameTimeAsJson: JSON.stringify(links) } : {}),
        ...(patch.pins ? { pinsJson: JSON.stringify(patch.pins) } : {}),
        ...(patch.keepApart ? { keepApartJson: JSON.stringify(patch.keepApart) } : {}),
      },
      include: { revisions: true },
    });
  });
  await audit(user, examId, "arrangement changed", { arrangement: updated.name, fields: Object.keys(patch) });
  return toArrangement(updated);
}

export async function deleteArrangement(examId: string, id: string, user: SessionUser) {
  const a = await findArrangement(examId, id);
  const linked = await prisma.seatingArrangement.findMany({ where: { examId, id: { not: id } } });
  await prisma.$transaction([
    ...linked
      .filter((o) => list(o.sameTimeAsJson).includes(id))
      .map((o) => prisma.seatingArrangement.update({ where: { id: o.id }, data: { sameTimeAsJson: JSON.stringify(list(o.sameTimeAsJson).filter((x) => x !== id)) } })),
    prisma.seatingArrangement.delete({ where: { id } }),
  ]);
  await audit(user, examId, "arrangement deleted", { arrangement: a.name });
  return { ok: true };
}

// ---- revisions ----

/** The plan's classes as enrolled for this exam. */
async function planClasses(examId: string, names: string[]): Promise<ClassRange[]> {
  const rows = await prisma.seatingClass.findMany({ where: { examId, className: { in: names } } });
  return rows.map((c) => ({ className: c.className, from: c.rollFrom, to: c.rollTo, excluded: list(c.excludedJson), extra: list(c.extraJson) }));
}

async function checkSeatMap(examId: string, seats: Assignment, rooms: Room[], classNames: string[]) {
  const why = seatMapProblem(seats, rooms, await planClasses(examId, classNames));
  if (why) throw new HttpError(400, why);
}

export async function saveRevision(examId: string, arrId: string, input: { options: GenOptions; seats: Assignment }, user: SessionUser) {
  const a = await findArrangement(examId, arrId);
  const order = list(a.roomIdsJson);
  const rooms = (await prisma.seatingRoom.findMany({ where: { examId, id: { in: order } } })).sort((x, y) => order.indexOf(x.id) - order.indexOf(y.id));
  await checkSeatMap(examId, input.seats, rooms.map(toRoom), list(a.classesJson));
  const number = a.revisions.reduce((m, r) => Math.max(m, r.number), 0) + 1;
  const rev = await prisma.seatingRevision
    .create({
      data: {
        arrangementId: arrId, number, createdById: user.id, optionsJson: JSON.stringify(input.options),
        roomsSnapshotJson: JSON.stringify(rooms.map(toRoom)), seatsJson: JSON.stringify(input.seats),
      },
    })
    .catch((e: unknown) => {
      if ((e as { code?: string }).code === "P2002") throw new HttpError(409, "Someone else just saved a version — reload the page and try again");
      throw e;
    });
  await audit(user, examId, "revision saved", { arrangement: a.name, revision: number });
  return { id: rev.id, number };
}

async function findRevision(examId: string, arrId: string, revisionId: string) {
  const a = await findArrangement(examId, arrId);
  const rev = a.revisions.find((r) => r.id === revisionId);
  if (!rev) throw new HttpError(404, "Version not found");
  return { a, rev };
}

export async function updateRevisionSeats(examId: string, arrId: string, revisionId: string, seats: Assignment, user: SessionUser) {
  const { a, rev } = await findRevision(examId, arrId, revisionId);
  const newest = a.revisions.reduce((m, r) => Math.max(m, r.number), 0);
  if (rev.number !== newest && rev.id !== a.currentRevisionId) throw new HttpError(409, "Older versions cannot be changed. Use the newest version, or make this one the version in use.");
  await checkSeatMap(examId, seats, parse<Room[]>(rev.roomsSnapshotJson, []), list(a.classesJson));
  await prisma.seatingRevision.update({ where: { id: revisionId }, data: { seatsJson: JSON.stringify(seats) } });
  await audit(user, examId, "revision seats edited", { arrangement: a.name, revision: rev.number });
  return { ok: true };
}

export async function makeCurrent(examId: string, arrId: string, revisionId: string, user: SessionUser) {
  const { a, rev } = await findRevision(examId, arrId, revisionId);
  await prisma.seatingArrangement.update({ where: { id: arrId }, data: { currentRevisionId: revisionId } });
  await audit(user, examId, "revision made current", { arrangement: a.name, revision: rev.number });
  return { ok: true };
}
