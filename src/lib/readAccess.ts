import "server-only";
import type { Prisma } from "@prisma/client";
import { HttpError, type SessionUser } from "./api";
import { canManageScope, canReadAll, canReadBook, canReadPaper, canReadQuestion } from "./permissions";
import { prisma } from "./prisma";

/**
 * Read access to papers and questions, enforced on the server (see canReadPaper / canReadQuestion).
 * A Teacher who asks for something outside their scope gets 404, so its existence is not revealed either.
 */

/** Books inside the user's scope, or null when the user reads every book. Matched in JS like canManageScope. */
export async function readableBookIds(user: SessionUser): Promise<string[] | null> {
  if (canReadAll(user)) return null;
  const books = await prisma.book.findMany({ select: { id: true, className: true, subject: true } });
  return books.filter((b) => canManageScope(user, b)).map((b) => b.id);
}

/** Prisma filter for the questions this user may read; null when there is no limit. */
export async function questionReadWhere(user: SessionUser): Promise<Prisma.QuestionWhereInput | null> {
  const ids = await readableBookIds(user);
  if (ids === null) return null;
  return { OR: [{ createdById: user.id }, { bookId: { in: ids } }] };
}

/** Prisma filter for the papers this user may read; null when there is no limit. */
export async function paperReadWhere(user: SessionUser): Promise<Prisma.PaperWhereInput | null> {
  const ids = await readableBookIds(user);
  if (ids === null) return null;
  return { OR: [{ createdById: user.id }, { blueprint: { bookId: { in: ids } } }] };
}

const bookSelect = { className: true, subject: true } as const;

export async function assertCanReadPaperId(user: SessionUser, id: string): Promise<void> {
  if (canReadAll(user)) return;
  const paper = await prisma.paper.findUnique({
    where: { id },
    select: { createdById: true, blueprint: { select: { book: { select: bookSelect } } } },
  });
  if (!paper || !canReadPaper(user, paper)) throw new HttpError(404, "Paper not found");
}

export async function assertCanReadQuestionId(user: SessionUser, id: string): Promise<void> {
  if (canReadAll(user)) return;
  const q = await prisma.question.findUnique({ where: { id }, select: { createdById: true, book: { select: bookSelect } } });
  if (!q || !canReadQuestion(user, q)) throw new HttpError(404, "Question not found");
}

export async function assertCanReadBookId(user: SessionUser, id: string): Promise<void> {
  if (canReadAll(user)) return;
  const book = await prisma.book.findUnique({ where: { id }, select: bookSelect });
  if (!book || !canReadBook(user, book)) throw new HttpError(404, "Book not found");
}

/**
 * Called by route() for every signed-in request: every route under /api/papers/[id] and /api/questions/[id]
 * (reads and writes alike), and a book's chapter hints, are closed to users who may not read that record.
 * The id is the route's own [id] param, the same one the handler acts on.
 */
export async function assertReadAccessForPath(user: SessionUser, pathname: string, params: Record<string, string>): Promise<void> {
  const id = params.id;
  if (!id || canReadAll(user)) return;
  const [, api, collection, , sub] = pathname.split("/");
  if (api !== "api") return;
  if (collection === "papers") await assertCanReadPaperId(user, id);
  else if (collection === "questions") await assertCanReadQuestionId(user, id);
  else if (collection === "books" && sub === "chapter-hints") await assertCanReadBookId(user, id);
}
