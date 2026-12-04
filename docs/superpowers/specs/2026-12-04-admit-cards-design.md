# Admit Card Builder — Design

Date: 2026-12-04
Status: draft, awaiting approval

## Intent and why

The school makes admit cards with Microsoft Publisher mail merge. Each class has a `.pub`
template fed by `Admit Card Management/Data/Master-Sheet Admit Card.xlsx`. Publisher has been
discontinued. The app already runs the exam itself (the date sheet: `Exam` → `ExamBlock` →
`ExamSlot`), so admit cards belong in the app. The subjects, dates and timing then come from
the date sheet instead of being retyped into the Master-Sheet's `examSchedule` sheet.

Super admins upload one class's student workbook and choose the Photos folder. The app shows
4 admit cards per A4 landscape page, printed through the browser. The cards are ordered so
that cutting the printed stack into quarters and stacking the piles gives roll-number order.

## Goals

- Generate admit cards for one class of one exam from:
  - the class's student workbook, uploaded each time;
  - the school's Photos folder, chosen each time;
  - that class's papers on the exam's date sheet.
- 4 cards per A4 landscape page in **cut-stack order** (see below).
- Check the input before printing and show problems clearly: missing photos, missing
  fields, duplicate rolls, and a class with no papers on the date sheet.
- Print or save as PDF from the browser print dialog.

## Non-goals

- **No student records in the app.** The Excel workbooks in OneDrive stay the master copy.
  Nothing about students is saved to the database or uploaded to the server.
- No syncing from OneDrive, Microsoft login or Graph API.
- No per-student subjects or streams. Every student gets all of their class's papers.
- No batch of several classes in one run. It's one class at a time.
- No direct PDF file generation (no PDF library). The browser print dialog makes the PDF.
- No student signature line on the card.
- No admit cards from a Draft date sheet.

## Anti-goals (failure even if it "works")

- The printed stack does not come out in roll order after cutting and stacking.
- A card shows subjects or dates that differ from the date sheet.
- Student personal data (caste, mobile, SSSM ID, address, marks) ends up in the app,
  in logs, or sent to the server.
- A missing photo is printed silently, without the admin having been warned.

## Constraints

- Next.js 16 app. Read `node_modules/next/dist/docs/` before writing code (see AGENTS.md).
- Access: **Super Admins only**, as the user asked. This is narrower than the date sheet's
  `useExamsGate`, which also lets Admin and Exam Cell in.
- The app may run on any PC. The PC doing the printing must have the OneDrive
  `Student_Data` folder synced, so the Photos folder can be picked.
- Any new dependency needs a reason. The app already includes `fflate` (zip), which can read
  `.xlsx` files (a zip of XML), so no spreadsheet library is needed.

## Source data (as found)

**Student workbook:** `Shared_Docs/Student_Data/<ClassFolder>/<Class>.xlsx`, sheet `Sheet1`,
with headers in row 1. The columns used are:

| Column | Example | Card field |
|---|---|---|
| `Roll` | `7720701001` / `1001` | Roll No. (also the sort key) |
| `Enrol` | `920` | Enrol No. |
| `StudentN` | `SADHNA AHIRWAR` | Student name |
| `FatherN` | `RAJKUMAR AHIRWAR` | Father name |
| `Class` | `10th`, `NURSERY` | Used to pick the date-sheet class |
| `DOB` | Excel date | Date of birth, `DD-MM-YYYY` |
| `DSC_NO` | `6607` | Photo file `DSC0<DSC_NO>.jpg`, i.e. `DSC06607.jpg` |
| `Picture_Path` / `Picture-Path` | full `E:\…\Photos\DSC06607.jpg` | Fallback: take the file name from it |

Every other column is ignored and never read into memory beyond parsing: MotherN, Caste,
SSSM, F_Mobile, Address, marks and so on. The header spelling differs between files
(`Picture_Path` and `Picture-Path`), so headers are matched case- and punctuation-insensitively.

**Photos folder:** `Student_Data/Photos/`, about 946 `DSC0xxxx.jpg` files, shared by all classes.

**Date sheet:** for the chosen exam and class, the `ExamSlot`s with that `className`, sorted
by `examDate`, give the subject rows. The class's `ExamBlock.timeText` gives the timing, and
`Exam.name` gives the exam title. `Exam.signatureMode` plus the uploaded principal signature
(`/api/settings/signature`) decide whether the card shows the signature, the same rule the
date sheet print uses.

## Approaches considered

| | Approach | Trade-off | Picked? |
|---|---|---|---|
| A | **Browser only.** Parse the workbook and read the photos in the browser, render a print page, and print or save as PDF from the dialog. | Student data never leaves the PC. Matches the date sheet print. Easy to restyle. The PDF goes through the print dialog. | **Yes** |
| B | Server builds the PDF. Upload the workbook and about 60 photos on every run. | One-click download, but uploads every time, needs a new PDF library, and goes against "no student data in the app". | No |
| C | Browser builds a PDF file directly (jsPDF or pdf-lib). | One-click download, but the layout is drawn in code, so it's slower to build and harder to adjust. | No |

Student records: **upload the class workbook every time** (picked) rather than keeping a roster
in the app, so Excel stays the single master copy. Photos: **pick the folder every time**
(picked) rather than storing photos in the app, so new admissions' photos always show up.

## The how, as decided

### Where it lives
A new **Admit Cards** page reached from the exam page (`/exams/[id]`), beside the date sheet's
print link, visible only to Super Admins. It is a full-screen print-style page like
`src/app/exams/[id]/print/page.tsx`. No new API routes are needed, because it reuses the
existing exam fetch and signature endpoint.

### Flow
1. **Upload class workbook** (`.xlsx`). It is parsed in the browser.
2. **Choose Photos folder** (`<input type="file" webkitdirectory>`). Only the file names are
   indexed. An image is read only for the students in this class, as an object URL.
3. **Class match:** the workbook's `Class` value (e.g. `10th`, `KGI`, `NURSERY`) is matched to
   one of the exam's date-sheet classes (e.g. `Class 10`). A dropdown shows the best match and
   the admin can change it. *(Builder's call: the matching rules. Ordinals → `Class N`, then
   KG/LKG/UKG/Nursery aliases. Always confirm via the dropdown rather than failing.)*
4. **Checks panel**, shown before preview and print:
   - number of students, and photos matched out of the total;
   - **missing photo**: the roll numbers are listed;
   - missing name, roll or DOB: the rows are listed;
   - duplicate roll numbers: a blocking error;
  - the exam is still Draft: blocking (see "Decisions from the user");
   - the chosen class has no papers on the date sheet: a blocking error;
   - date-sheet papers with no subject or date yet: a warning.

   Missing photos are a warning, not a block. The card prints with an empty photo box.
5. **Preview** of the actual pages, then **Print / Save PDF**.

### The card (layout B, agreed in the mockups)
Each card is a fixed quarter of A4 landscape, with a double-rule border:
- **Header:** school logo (`DEFAULT_SCHOOL_LOGO`), `SCHOOL_PRINT_NAME`, exam name in upper
  case, and a line reading `ADMIT CARD · School Code <SCHOOL_CODE> · <timing>`.
- **Details box** (left) with the **photo** (right). Rows are Class | **Roll No. (large)** |
  Enrol No. | Date of Birth, then Student name and Father name. The class shows as it is
  written on the card today (`10th`, `NURSERY`), taken from the workbook value.
- **Subjects table:** Subject | Date (`DD-MM-YYYY`) | Day (weekday worked out from the date).
  There is **one row per exam date for that class** (two papers on one day share a row, see below), so the count varies (4 for
  Nursery, 7 for Classes 10 and 12). The card size never changes. Row height stretches to fill
  the space, and the font steps down only if needed to fit 7 or more rows.
- **Footer:** `CENTRE: <school name> <location>` and the Principal's signature (or a blank
  line, depending on the signature mode) over the word PRINCIPAL. There is no student signature.
- Typeface: Times New Roman, as on the current cards.

### Cut-stack order
Students are sorted by `Roll` in numeric order. With N students, P = ⌈N/4⌉ pages. Position k
(0 = top-left, 1 = top-right, 2 = bottom-left, 3 = bottom-right) on page p (0-based) holds
student `k·P + p`. The empty positions fall at the end (bottom-right of the last pages).
Example: 59 students → 15 pages, page 1 = rolls #1, #16, #31, #46. Cut lines are faint
dashed guides between the quarters.

### Print
`@page { size: A4 landscape; margin: 0 }`, each sheet exactly one page, with on-screen toolbar
controls hidden in print. The same pattern as the date sheet print page.

## Decisions from the builder check (designer's calls)

These were checked against the real workbooks on 2026-12-04. The 15 class files have 52–95
students each.

- **Roll:** numeric in every file. Sort numerically. A row with no roll is a blocking error
  that lists the row number.
- **One class per file:** every file has a single `Class` value. If a file has more than one,
  refuse it ("this file mixes classes").
- **Photo lookup:** first use the file name at the end of `Picture_Path`/`Picture-Path`, which
  is exactly what Publisher used. Otherwise use `DSC_NO` padded to 5 digits after `DSC`
  (`6607` → `DSC06607`, `812` → `DSC00812`). Matching is case-insensitive and accepts
  `.jpg`, `.jpeg` and `.png`. About 50 students across the school have no `DSC_NO`; they show
  up as "missing photo".
- **Timing:** each class sits in exactly one `ExamBlock` (the date sheet builder enforces
  this), so that block's `timeText` is used.
- **Signature:** the same rule as the date sheet print (`signatureMode === "SIGNED"` and a
  signature uploaded). If SIGNED but none is uploaded, print a blank line and warn in the
  checks panel.
- **School text:** comes from the existing code constants in `src/lib/constants.ts`
  (`SCHOOL_PRINT_NAME`, `SCHOOL_CODE`, `SCHOOL_LOCATION`, `DEFAULT_SCHOOL_LOGO`). There are
  no new settings.
- **Access:** the Super Admin check happens in the UI only. That is acceptable because the
  page creates and sends no new data. Student data exists only in that browser tab, and the
  exam and signature endpoints it reuses are already open to the exam roles.
- **Size:** up to about 100 students (KGII has 95). Revoke the photo object URLs when the
  page is left or a new file is loaded. No lazy loading is needed.

## Decisions from the user after the builder check

1. **Duplicate rolls block printing.** The checks panel lists both rows (row number, roll,
   name) so the Excel can be fixed first. As of 2026-12-04, `Class10.xlsx` and `Class7.xlsx`
   each contain one duplicate.
2. **Two papers on one day share one row.** Subjects are joined with " / " in date-sheet
   order (e.g. `GK / DRAWING`), with one date and one day. The row count is the number of
   distinct exam dates for the class.
3. **Admit cards only from a Circulated date sheet.** While the exam is Draft, the Admit Cards
   page shows "Mark the date sheet circulated first" with a link back to the exam. Upload and
   print are disabled.

## Part 2: circulated date sheets are locked

Point 3 comes with a change to the date sheet itself, asked for by the user. **Once
circulated, the date sheet can't be edited until someone unlocks it.**

Today, a circulated date sheet stays fully editable and only shows the banner "Reprint and
recirculate it after making changes". The **Back to draft** button (`toggleStatus` in
`src/app/(app)/exams/[id]/page.tsx`) already moves it back to Draft.

The new behaviour:

- **What gets locked:** everything printed on the date sheet or the admit cards.
  - Exam name, type and session (`PATCH /api/exams/[id]` apart from `status`).
  - Blocks: add, remove, reorder, title, timing, dates, classes (`/blocks`, `/blocks/[blockId]`).
  - Cells: subject per class × date (`PUT /cells`).
  - Copy-into and setup actions that change the sheet's dates, classes or subjects.
- **What stays open** (paper workflow, not printed on either document): linking a paper to a
  slot, marking a slot printed, creating draft papers, and adding books. *(Designer's call:
  the builder should confirm, route by route, which ones change sheet content. A route that
  changes the date, subject or class of a slot is locked.)*
- **Server:** every locked route refuses with HTTP 409 and the message "This date sheet is
  circulated. Unlock it to edit." This is checked in the shared exam server code
  (`src/lib/exams/server.ts`), not only in the UI.
- **UI:** when circulated, `DateSheetBuilder` turns read-only. Cell pickers, date menus,
  add-day, block edits and Edit details are hidden or disabled. A lock banner replaces the
  current amber note: "Circulated, locked. [Unlock to edit]".
- **Unlock:** the existing Back to draft action, relabelled **Unlock to edit**. The confirm
  dialog reads: "This moves the date sheet back to Draft. It prints with the DRAFT watermark
  and admit cards can't be printed until you mark it circulated again." Unlocking and
  re-circulating are written to the AuditLog. Who may do it is unchanged (the same roles that
  can circulate).
- **Existing data:** exams that are already Circulated become locked as soon as this ships.
  No migration is needed, because the lock reads the existing `status` field.

## Left to the builder

- Parsing `.xlsx` with `fflate` plus XML: shared strings, inline strings, and Excel date
  serials → dates. A small, tested parser is preferred over a new dependency.
- Exact class-name matching rules (above), the visual spacing details, and the cut-guide style.
- How the page reaches the exam: a link from the exam page versus a tab.
- Whether the last-used Photos folder can be remembered. Browsers generally don't allow
  this, so re-picking it is acceptable.
- Tests: the cut-stack order function, the workbook parser (against a trimmed fixture with
  synthetic names, not real student data), class matching, and the checks.

## Addendum (2026-12-04, after the first real print): restyle + choose cards

Approved by the user from a mockup after printing Class 1.

**Card restyle:**
- Use one bordered `<table>` per block with collapsed borders instead of per-cell bordered divs, which doubled every line. Lines are thin and dark grey (about 0.2mm, `#8a8a8a`). The outer frame is a 0.35mm `#444` rule with an inner 0.15mm `#888` rule.
- The subject header row is light grey (`#f1f3f5`).
- Text is about 20% larger:
  - subjects 13px, header row 12px
  - detail values and names 13px, labels 8.5px grey
  - roll number 17px
  - school name 14.5px, exam name 12.5px, admit-card line 11px
- The subject table stretches to fill the space down to the footer, with no empty band. With 7 or more rows, the subject text steps down to 11.5px.
- The card size stays fixed (148.5×105mm), so the cut lines don't move.

**Choose which cards to print:**
- A "Print:" switch with All | Roll range | Pick.
  - Roll range: "from"/"to" inputs that tick every student whose roll is in the inclusive range. The ends may be typed in either order.
  - Pick: start with nothing ticked.
  - In every mode, individual students can be ticked or unticked in a list. The list shows roll, name, and "no photo" in red when a folder is chosen and that student has no photo. It has a search box (name or roll), "Select all shown" and "Clear".
- Print and preview use only the ticked students, laid out in cut-stack order among themselves.
- The button reads `Print N cards (P pages)`. It is disabled when N is 0 or a blocking check fails.
- Checks still run on the whole file, because a duplicate roll anywhere blocks the file. The headline also shows "N selected".
- Loading a new file resets the selection to All.
