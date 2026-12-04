# Seating UX redesign: step-by-step arrangement wizard and one-canvas room builder

Status: approved 2026-12-04 (user: "Yes, build it" after clicking through the wizard mockup).

## Why
Teachers who are not technical found the Arrangements tab confusing: every option sat behind one
"Options" button, with words like lanes, walk, pairing. The Rooms tab had two separate modes
("Rows" and "Free placement") that the user wants as one way to build a layout. Goal: someone who
has never seen the app can make, check and print a seating plan without help.

Anti-goals: losing any existing capability (pins, keep-apart, revisions, same-time rule, prints,
checks); changing the generator, checks, lists or print pages; schema changes.

## Part A — Arrangements tab becomes a guided wizard

### List view (tab landing)
- One card per arrangement ("seating plan" in UI copy): name, class chips with colours, room count,
  status line in plain words: "Not made yet" / "Version 2 in use · ready to print" / "Has problems".
- Buttons: "Open" (enters wizard), delete (confirm). Top: "New seating plan" button; it asks for a
  name and optionally "Start from a date sheet slot" (existing block select), then opens the wizard
  at step 1.
- Opening a plan that already has a saved version lands on step 4 (Check).

### Wizard (one plan at a time, full width, "Back to all seating plans" link)
Step bar at top: 1 Classes · 2 Rooms · 3 Mixing · 4 Check · 5 Print. Steps are clickable once
reachable; Back / Next buttons at the bottom. Plain-language headings as questions.

1. Classes — "Which classes sit this exam together?" Big tappable cards per enrolled class with
   student count. A class used by another plan is greyed with "In <plan name>". Summary line:
   "124 students need a seat." Plan name editable here (small field). Next disabled-with-reason if
   no class picked ("Pick at least one class").
2. Rooms — "Which rooms will you use?" Big room cards with seat count; tapping adds/removes; picked
   cards show their fill number (1, 2, 3...). Small "Fill earlier/later" arrows on picked cards.
   Capacity bar: green "144 seats for 124 students. Enough room." / red "20 seats short. Add a room
   or build one on the Rooms tab." Rooms used by a same-time plan are greyed with the reason.
   Below, a collapsed "Is another seating plan running at the same time?" with the existing
   sameTimeAs checkboxes.
3. Mixing — "How should students be mixed?" Picture cards drawn as a real bench (coloured seats):
   - "Two classes take turns" (lanes 2), "Three classes on every bench" (lanes 3),
     "Four classes on every bench" (lanes 4). Only show cards with lanes <= number of classes
     (always show 2). Recommended badge on min(classes, 3) (2 if one class).
   - Checkbox "Spread every class over all rooms" (default ON = placement "spread" for every
     class; OFF = "inOrder").
   - "More choices" disclosure containing the existing OptionsForm (roll order, start corner,
     per-class overrides, room rules, leftover, start class) and the keep-apart editor. Changes in
     the simple controls and in OptionsForm write the same GenOptions.
   - Next = generate (runs the existing generate) and goes to step 4.
4. Check — "Check the seating". Plain status banner from checks: green "Everyone has a seat, and no
   one sits next to their own class." or red list of problems in plain words (reuse ChecksPanel
   messages). Room switcher as buttons (one room shown at a time) + the existing SeatEditor
   (drag to swap/move, pins, search). Buttons: "Shuffle again" (regenerate, rotating start class so
   it differs), "Save this version" (when a draft) — saved versions shown as "Version N" chips with
   "In use" badge and "Use this version". Repeat-neighbour metric in words: "47 pairs sit together
   again from version 1".
5. Print — "Save and print". Four big cards: Class list (for the notice board), Room list (for each
   room door), Seating plan (picture of each room), Absentee sheet (for invigilators); each opens the
   existing print page for the shown version. If the version has blocking problems, cards are
   disabled with "Fix the problems on step 4 first".

All existing behaviour stays: draft/inputSignature staleness, autosave of seat edits, pins follow
roll, optimistic class/room ticks (commit e0f7645), ROOM_CLASH, etc. Prefer composing existing
components (SeatEditor, ChecksPanel, OptionsForm, RoomCanvas, arrangements.ts helpers) and moving
logic out of ArrangementCard into small hooks/helpers rather than rewriting it.

Copy rules: sentence case, no "lanes/walk/pairing/revision/arrangement" words in the main flow
("version" instead of revision, "seating plan" instead of arrangement). Technical words may remain
inside "More choices".

## Part B — Rooms tab: one canvas, no modes

- Remove the Rows / Free placement / Seats mode switch. There is one canvas where every table can be
  dragged anywhere (snap 10px), plus a tool palette:
  - "Add a row of tables" (count 1–8 and seats per table 1–6, default 3×3): appends a centred row
    behind the last row.
  - "Add a small table at the front": inserts a centred 1–2-seat table in front of the first row
    (moves nothing else; puts it above y of first row, shifting the view, not other tables' ids).
  - Board side and door as now.
- Click a table: a small popover with Seats − / +, "Students per table" (exam seats), Rotate,
  Duplicate, Delete. Click a seat of the selected table to block / unblock it (blocked = crossed).
- Live summary bar on top: "26 exam seats in this room · all rooms: 144 seats for 124 students".
- Storage: always save `layout.mode = "free"` with explicit `tables`. A room saved in "rows" mode
  is shown as its existing tables (no conversion needed beyond treating it as free on next save).
  Table ids are never re-derived from position (new tables get the next unused `tN` id), which also
  fixes pins drifting when rows are edited.
- "Tidy up" button: snaps tables into neat rows by y (keeps ids).

## Part C — seat labels tell classes apart
Seat labels in RoomCanvas (editor + print layout) use the shortest suffix of the roll (min 3 digits)
that is unique among rolls seated in that room, so Class 11 "1001" and Class 12 "1001" show as
"11001"/"21001" or more digits as needed. Full roll stays in the tooltip.

## Left to the builder
Component split, exact colours/spacing (follow existing Tailwind + btn/card/label classes), icons
(lucide-react), animation. No new dependencies.
