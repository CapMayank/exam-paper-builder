# Manual seating sheets — design

## Why
The full seating system (enrolment, room drawings, mixing options, generate) is too much for many teachers right now.
Most schools already make their seating plan on paper or in Excel. They only need the printouts.
So there will be two ways to get the seating printouts:
1. **Seating plans** (what exists today): build the plan in the app.
2. **Manual sheets** (new): type in the plan you already have, then print.

## Goals
- A teacher who has a finished plan can type it in and print the three sheets in a few minutes:
  the class-wise list, the room-wise list and the absentee sheet.
- The sheet is saved with the exam, so the teacher can reopen it, fix it and reprint it.
- The printouts look exactly like today's sheets. Same components, same layout.

## Non-goals
- No seating-layout printout (it needs drawn rooms).
- No link to enrolment, rooms or seating plans. A manual sheet stands on its own.
- No import from Excel (could come later).

## Anti-goals
- The teacher must not need to understand rooms, tables, lanes or mixing to use it.
- A typo must not silently produce a wrong sheet: overlapping or broken ranges are shown before printing.

## Approaches considered
- **A. A manual table saved with the exam, printed through the existing sheets (chosen).** Reopen, fix and reprint. Costs one small new database table.
- B. Fill in and print, with nothing saved. Quickest, but any mistake after printing means typing it all again.
- C. Store the manual table as a normal seating plan. Needs every room drawn first, which brings back the complexity.

## What the teacher sees
A fourth tab on the seating page: **Manual sheets**.
- A list of saved sheets for the exam, plus a **New sheet** button. Each sheet has a name (e.g. "Monday morning"), because seating often changes by day or shift. *(My call.)*
- Opening a sheet shows one table, one row per room and class:

  | Room | Class | Roll from | Roll to | Leave out (optional) |
  |---|---|---|---|---|
  | Room 5 | 9A | 901 | 920 | 907 |
  | Room 5 | 10B | 1015 | 1030 | |
  | Hall A | 9A | 921 | 945 | |

  - Room and Class are typed freely, with suggestions from the exam's existing classes and rooms. *(My call.)*
  - Leave out takes roll numbers separated by commas or spaces. They are inside the range but not sitting there.
  - Add row, delete row, and copy row (copying keeps Room and Class, so the next range is quick to type). *(My call.)*
- Rows print in the order typed. Rooms are listed in the order they first appear.
- A **Save** button, and **Print** buttons for the three sheets. Print opens the existing print page in a new tab.
- Delete sheet, with a confirm.

## Checks
Shown on the row before saving, and saving is blocked while any check fails:
- Room, Class, Roll from and Roll to are filled in.
- Roll numbers are digits only. From and To have the same number of digits. From is not after To.
- One range is at most 2000 rolls. All rows together are at most 10,000 students (same limits as enrolment).
- Leave-out rolls lie inside that row's range.
- No roll number appears in two rows.
The server runs the same checks.

## How it is built
- **Storage:** a new table `SeatingManualSheet` (id, examId, name, rowsJson, createdAt, updatedAt), added with `prisma db push`. The rows are stored as JSON: `{ room, className, from, to, leaveOut[] }`. Only roll numbers, no student names.
- **API:** list, create, update and delete under `/api/exams/[id]/seating/manual`, with the same login and permission checks as the rest of seating, and an audit entry on each change.
- **Printing:** a pure function turns the rows into the data the existing sheets already take: one room per room name, one class per class name, and a seat map with one entry per roll. The print page gets a manual mode (its own route, e.g. `/exams/[id]/seating/print/manual/[sheetId]`), which shows only the three sheet kinds. The header shows the exam name and the sheet name, with no version number.
- The Class-wise list, Room-wise list and Absentee sheet components are reused unchanged.

## Left to the builder
- Exact component split, URL names and the empty state text, following the existing seating code and plain-language copy.
- Unit tests for the conversion and the checks; an API test for save and load; a browser check of the three printouts on the test exam.
