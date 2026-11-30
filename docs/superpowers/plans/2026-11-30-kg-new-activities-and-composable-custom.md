# KG New Activities and Composable Custom — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make uploaded pictures work in every KG activity. Add or extend the nine missing activities. Let a
custom activity embed any built-in activity as a block.

**Architecture:** Picture fields accept either a clipart id or an `/api/uploads/<name>` URL, resolved in one
place (`Art`). The new activities follow the existing plugin pattern: an exported `XBody({config, showKey})`
inside `ActivityFrame`, registered in `registry.ts`, with the type listed in `KINDERGARTEN_QUESTION_TYPES`.
Embedding renders `plugin.renderPrint` under a `BareFrameContext`, which strips the frame, with a nested
`EditOnPageContext` that writes back into the block.

**Tech Stack:** Next.js (repo version — read `node_modules/next/dist/docs/` before touching routes),
React, TypeScript, Tailwind, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-30-kg-new-activities-and-composable-custom-design.md`

## Global Constraints

- No database migration; everything is config JSON on existing rows.
- Saved worksheets print unchanged:
  - existing `__snapshots__` must pass unedited;
  - a snapshot may be updated only where the diff is wrapper markup with no visible change, and each such
    update is called out in the commit message.
- A new option is absent on saved configs and absent means the old look. `defaultConfig` turns new options
  on for newly added activities.
- An uploaded picture is stored as `/api/uploads/<name>` in the same field a clipart id uses. A missing
  file shows an empty picture box of the same size, with no error text.
- Upload `<img>`s always sit in a fixed-size box, so auto-pack measurements don't shift.
- Number names are English only.
- The custom config limit is `CUSTOM_CONFIG_MAX_CHARS = 60000`.
- Commands:
  - test: `npx vitest run <path>`
  - types: `npx tsc --noEmit`
  - lint: `npx eslint <paths>`
  - Run all three before each commit.
- Commit message trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **An upload whose file was deleted:** the print shows an empty box of the same size and no broken-image
   icon (Task 1 test: `PictureArt` with an `onError` leaves a fixed box).
2. **A saved worksheet from before this work** (neighbours, sums, draw, chain, custom): it renders
   identically (Tasks 4–9 each add a "legacy config renders as before" test).
3. **An embedded activity whose type is no longer registered:** the block is dropped and nothing crashes
   (Task 13 test).
4. **A long range in the chain (e.g. 100 → 1):** it is capped at 60 items, with a visible hint in the panel
   (Task 9 test).
5. **Ten pictures in a count-match row in half width:** they cluster without overflowing (Task 10 test checks
   cluster columns ≤ 4 for n = 10).

---

### Task 1: Uploaded pictures work in every picture field

**Files:**
- Create: `src/lib/kindergarten/pictureRef.ts`, `src/lib/kindergarten/pictureRef.test.ts`
- Modify: `src/lib/kindergarten/activities/_shared.tsx` (`Art`)
- Modify: `src/lib/kindergarten/editor-kit/index.tsx` (`PictureChip`, `PicturePicker`)
- Modify: every activity that calls `getClipartById(x)?.renderSvg` on a field a `PictureChip` writes. Find
  them with `grep -rn "renderSvg" src/lib/kindergarten/activities`, and switch each to `<Art id=… />` or
  `PictureArt`.

**Interfaces:**
- Produces:
  - `isUploadRef(v?: string): boolean`: true when `v` starts with `/api/uploads/`.
  - `pictureName(v?: string): string`: the clipart name, or the upload's name without its extension, or
    `""`.
  - `PictureArt({ id, size }: { id?: string; size?: number })` (in `_shared.tsx`), which `Art` now
    delegates to.
  - `PictureChip`'s `onPick(id: string)` and `PicturePicker`'s `onChange(id: string)` keep their
    signatures, but now also receive upload URLs.

- [ ] **Step 1: Write failing tests** in `pictureRef.test.ts`:
  - `isUploadRef("/api/uploads/ab.png") === true`
  - `isUploadRef("apple") === false`
  - `pictureName("apple") === "Apple"` (clipart name)
  - `pictureName("/api/uploads/x.png") === ""`

  In a new `editor-kit` picker test, render `PictureChip`, simulate the modal's
  `onSelect({ customUrl: "/api/uploads/a.png", name: "a" })`, and assert `onPick` was called with
  `"/api/uploads/a.png"`. Add a render test: `<Art id="/api/uploads/a.png" size={40} />` renders an `img`
  inside a 40×40 box. After `fireEvent.error(img)`, the box stays and the `img` is hidden.
- [ ] **Step 2: Run them and confirm they fail.** Run:
  `npx vitest run src/lib/kindergarten/pictureRef.test.ts src/lib/kindergarten/editor-kit`
- [ ] **Step 3: Implement.**
  - `PictureChip`/`PicturePicker` call `onPick(item.customUrl)` for uploads.
  - `PictureArt` renders `<img>` with `object-contain` inside a `size × size` span, and hides it on error.
  - Replace the direct `renderSvg` call sites.
  - Where the name is inferred from the picture (e.g. `afterPicturePick` in `pictureMatch.tsx`), use the
    upload's name.
- [ ] **Step 4: Run the full kindergarten tests:** `npx vitest run src/lib/kindergarten`. Expected: PASS,
  with snapshots unchanged.
- [ ] **Step 5: Commit** `fix(kindergarten): uploaded pictures work in every picture field`.

### Task 2: Recent uploads in the picture picker

**Files:**
- Modify: `src/lib/kindergarten/components/ClipartPickerModal.tsx`
- Create: `src/lib/kindergarten/recentUploads.ts`, `src/lib/kindergarten/recentUploads.test.ts`

**Interfaces:**
- Produces:
  - `readRecentUploads(): {url: string; name: string}[]`
  - `rememberUpload(u: {url: string; name: string}): void`
  - Both use the localStorage key `kg-recent-uploads`, keep a maximum of 12 entries (newest first, no
    duplicates), and are wrapped in try/catch, returning `[]` on failure.

- [ ] **Step 1: Write failing tests:**
  - remembering 13 uploads keeps 12, newest first;
  - re-remembering a URL moves it to the front;
  - a throwing `localStorage` returns `[]`.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement.** After a successful upload, call `rememberUpload`. The modal shows a "Your
  recent uploads" row above the clipart grid when the list isn't empty. Clicking an entry calls
  `onSelect({ customUrl, name })`.
- [ ] **Step 4: Run the tests and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 3: Bigger clipart library

**Files:**
- Modify: `src/lib/kindergarten/clipartLibrary.tsx`, `ClipartPickerModal.tsx` (category chips)
- Test: `src/lib/kindergarten/library.test.ts` (or a new `clipartLibrary.test.ts`)

- [ ] **Step 1: Write failing tests:**
  - `CLIPART_LIBRARY.length >= 85`;
  - ids are unique;
  - every item has ≥ 1 search keyword;
  - each of these ids exists: `oval, crescent, hexagon, pentagon, cone, cylinder, cube, sphere,
    ice-cream, bus, aeroplane, parrot, ant, hand, eye, chair, umbrella, cloud`;
  - every category used appears in the picker's category list.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Add the pictures** in the existing outline style: stroke only, `currentColor`, same
  viewBox convention. Add categories `vehicles`, `body`, `weather` where they fit.
- [ ] **Step 4: Run the tests and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 4: Number neighbours, AROUND mode (#8)

**Files:** Modify `src/lib/kindergarten/activities/numberNeighbours.tsx`. Test:
`numberNeighbours.test.tsx` (new).

**Interfaces:** `NeighbourMode = "AFTER" | "BEFORE" | "BETWEEN" | "AROUND"`. `INSTRUCTIONS.AROUND =
"Write the numbers that come just before and just after:"`. `neighbourRange("AROUND") = { min: 1, max: 99 }`.

- [ ] **Step 1: Write failing tests:**
  - AROUND with row `a=15` renders `[ ] 15 [ ]` (two boxes);
  - with `showKey`, the boxes show `14` and `16`;
  - the mode chip "Before & after" switches the instruction via `followMode`;
  - an AFTER config renders exactly as before (snapshot of the existing default).
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it** in the body, the editor chips and the panel (if present).
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 5: Stacked sums, carry and borrow boxes (#9)

**Files:** Modify `src/lib/kindergarten/activities/verticalSum.tsx`. Test: `verticalSum.test.tsx`.

**Interfaces:**
- Config adds `carryBoxes?: "AUTO" | "ALL" | "OFF"`. Missing means `"OFF"`. `defaultConfig` sets
  `carryBoxes: "AUTO"` and `placeValue: true`.
- `placeValue` already exists. Keep the `HEADERS` it uses.
- Produces `carryColumns(op: VerticalSumOp, a: number, b: number): number[]`: the place indices (0 =
  ones) that receive a carry (ADD) or that borrow (SUBTRACT). It returns `[]` for MULTIPLY.

- [ ] **Step 1: Write failing tests:**
  - `carryColumns("ADD", 47, 38)` → `[1]`;
  - `carryColumns("ADD", 95, 17)` → `[1, 2]`;
  - `carryColumns("SUBTRACT", 52, 27)` → `[0]`;
  - `carryColumns("ADD", 12, 13)` → `[]`;
  - `carryColumns("MULTIPLY", 12, 9)` → `[]`.

  Render tests:
  - AUTO shows carry boxes only over those columns;
  - ALL shows one over every column but the ones column (ADD);
  - with `showKey`, the carry box shows `1` (ADD) or the borrow box shows the borrowed digit (SUBTRACT);
  - the op chip set to MULTIPLY hides the carry option;
  - a legacy config `{op, rows, placeValue: false, instruction}` matches the old render.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement.** Boxes are small (about 18px) and dashed, sitting in the digit's column above
  the top number. The editor has a ChoiceChips "Carry boxes: Where needed / Every column / Off".
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 6: Draw what's named (#5)

**Files:** Modify `src/lib/kindergarten/activities/drawForNumber.tsx`. Test: `drawForNumber.test.ts`.

**Interfaces:**
- Config adds `prompts?: { text: string; clipartId?: string }[]`. When present, it replaces `numbers`.
  Saved configs keep `numbers` and print as before.
- Produces:
  - `promptsOf(c: DrawForNumberConfig): { text: string; clipartId?: string }[]`, mapping `numbers` to
    `{text: String(n)}` when `prompts` is absent;
  - `isNumberPrompt(text): boolean` (`/^\d+$/`).
- The label becomes `"Draw in the box (number or shape)"`. The default config keeps numbers.
- The automatic instruction is `"Draw according to the given number:"` when every prompt is a number, and
  `"Draw the given shapes:"` otherwise. It follows only while the instruction is still the automatic text.
- `drawBoxSize` uses the biggest number when every prompt is a number; otherwise `{ width: 220, height: 80 }`.

- [ ] **Step 1: Write failing tests:**
  - `promptsOf({numbers:[2,5]})` → `[{text:"2"},{text:"5"}]`;
  - a prompt `"circle"` renders the word and a box;
  - the instruction switches when a word prompt is added;
  - a legacy config renders unchanged.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.** The editor uses a free-text list with an optional `PictureChip` per row.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 7: Copy the spelling (#4)

**Files:**
- Modify: `src/lib/kindergarten/activities/traceWrite.tsx`, `src/lib/kindergarten/registry.ts`,
  `src/lib/constants.ts`
- Test: `traceWrite.test.ts`

**Interfaces:**
- `TraceWriteLineItem` adds `clipartId?: string`. When set, the picture prints beside the model word.
- Produces `copyWordPlugin` (`type: "KDG_COPY_WORD"`, `category: "english"`, label `"Copy the spelling"`),
  which reuses the traceWrite plugin pieces, like the plugin variants in `subjectVariants.tsx`.
- Its default config:
  - lines `cat`, `sun`, `pen`, each `traceDotted: false`, `repeatCount: 2`, with the clipart `cat`, `sun`
    and `pen` (or the nearest existing ids);
  - instruction `"Look at the word and copy it:"`.

- [ ] **Step 1: Write failing tests:**
  - `getKindergartenActivity("KDG_COPY_WORD")` exists;
  - its default renders the model word in solid letters (not the dotted class) and the picture;
  - `KINDERGARTEN_QUESTION_TYPES` includes it;
  - a traceWrite line without `clipartId` renders as before.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.** Add a picture chip per line in the traceWrite editor and panel.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 8: Chain, new figure themes (#3)

**Files:**
- Modify: `src/lib/kindergarten/types.ts` (`SequenceChainConfig.theme`),
  `src/lib/kindergarten/activities/sequenceChain.tsx`
- Test: `sequenceChain.test.tsx` (new)

**Interfaces:** The theme union adds `"ICE_CREAM" | "WORM" | "FLOWER" | "BALLOONS" | "STAIRS"`.

- Move the print's hand-written frame onto `ActivityFrame`. Wrapper-only snapshot changes are allowed (see
  Global Constraints).
- Theme layouts:
  - **ICE_CREAM:** a cone (SVG triangle with a waffle hatch) with scoops stacked upward, one per item, the
    bottom scoop first. A maximum of 8 scoops per cone; more items start another cone beside it.
  - **WORM:** a head, then joined circles in rows, like the caterpillar but plain circles with a tail on the
    last one.
  - **FLOWER:** a centre with up to 8 petals, the items clockwise from the top.
  - **BALLOONS:** balloons on strings gathered at the bottom.
  - **STAIRS:** steps rising left to right.

- [ ] **Step 1: Write failing tests.** For each new theme with 6 items (2 blank), assert:
  - 6 item elements (`data-chain-item`);
  - 4 show their value;
  - 2 are blank (`data-blank`).

  Also assert that ICE_CREAM with 10 items renders 2 cones, and that a CATERPILLAR config's item markup is
  unchanged.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement the themes** and add them to the theme chips.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 9: Chain, ranges and rows of ten (#6)

**Files:** Modify `sequenceChain.tsx`, `types.ts`. Test: `sequenceChain.test.tsx`.

**Interfaces:**
- `SequenceChainConfig` adds `rowBreak?: "TENS"`.
- Produces:
  - `chainFromRange(start: number, end: number): SequenceChainItem[]`: every number from start to end
    (either direction), with only the first not blank, capped at `MAX_CHAIN_ITEMS = 60`.
  - `tensRows(items: SequenceChainItem[]): SequenceChainItem[][]`: splits so each row ends at a number
    ending in 1 when counting down, or in 0 when counting up. Rows are judged from the item values, and
    non-numbers fall back to the normal split.
- With `rowBreak: "TENS"` the print uses `tensRows` instead of the even split. It works with the WORM,
  CATERPILLAR and TRAIN themes.

- [ ] **Step 1: Write failing tests:**
  - `chainFromRange(50, 31)` has 20 items: the first is `"50"` and not blank, the rest are blank, and the
    last is `"31"`;
  - `tensRows` of 50→31 gives row lengths `[10, 10]` (50…41, 40…31);
  - 47→22 gives `[7, 10, 6]`;
  - 1→20 gives `[10, 10]`;
  - `chainFromRange(100, 1).length === 60`.

  In the panel, a "Make from a range" form (start, end, Make) fills the chain and sets
  `rowBreak: "TENS"`; the panel shows the 60-item hint when capped.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 10: New activity, match pictures with their count (#1)

**Files:**
- Create: `src/lib/kindergarten/activities/countMatch.tsx`, `countMatch.test.tsx`,
  `src/lib/kindergarten/numberWords.ts`
- Modify: `registry.ts`, `src/lib/constants.ts`

**Interfaces:**
- `numberWords.ts` produces `numberWord(n: number): string` for 0–100 in English, lowercase
  (`numberWord(3) === "three"`, `numberWord(21) === "twenty-one"`).
- Config:
  ```ts
  interface CountMatchConfig {
    rows: { clipartId: string; count: number }[]; // 3–6 rows, count 1–10, clipartId may be an upload ref
    useWords: boolean;
    instruction: string;
  }
  ```
- The default is 4 rows (apple 3, ball 5, star 2, fish 4), with `useWords: false` and the instruction
  `"Count and match with the correct number:"`.
- Produces `clusterColumns(n: number): number` (1→1, 2→2, 3–4→2, 5–6→3, 7–10→4).
- Left: a cluster grid of `count` copies of the picture, then a join dot. Right: a join dot, then the number
  or word. The right column uses `rightColumnOrder` from `MatchingCanvas` with a key built from the rows.
- Answer key: list `(1) → 3` pairs in green under the columns. This is the builder's call from the spec;
  choose it.
- Plugin: `KDG_COUNT_MATCH`, category `math`, label `"Match pictures with their count"`, with
  `halfWidth = rows.every(r => r.count <= 6)`.

- [ ] **Step 1: Write failing tests:**
  - `numberWord` cases above;
  - `clusterColumns(10) === 4`;
  - the default renders 14 pictures and 4 numbers;
  - the right column is mixed: no number sits across from its own row (use the default);
  - `useWords` shows "three";
  - the registry and constants include the type.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.** Editor and panel: a row list with `PictureChip` and a count stepper (1–10),
  plus a "Show number names" toggle. Use edit-on-page primitives for the picture and count, following
  `countItems.tsx`.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 11: New activity, circle the smallest or largest number (#7)

**Files:** Create `activities/circleNumber.tsx` and `circleNumber.test.tsx`. Modify `registry.ts` and
`constants.ts`.

**Interfaces:**
- Config:
  ```ts
  interface CircleNumberConfig {
    mode: "SMALLEST" | "LARGEST" | "MIXED";
    rows: { numbers: number[]; ask?: "SMALLEST" | "LARGEST" }[]; // 3–6 numbers a row; `ask` used only in MIXED
    instruction: string;
  }
  ```
- Produces `targetIndex(numbers: number[], ask: "SMALLEST" | "LARGEST"): number`, the first index of the
  min or max.
- Instructions:
  - SMALLEST: `"Circle the smallest number:"`
  - LARGEST: `"Circle the largest number:"`
  - MIXED: `"Circle the smallest or the largest number as asked:"`. Each row is prefixed with
    "Smallest:" or "Largest:".
- With `showKey`, the target number has a green ring.
- Plugin: `KDG_CIRCLE_NUMBER`, category `math`, label `"Circle the smallest / largest number"`, with
  `halfWidth = rows.every(r => r.numbers.length <= 4)`.

- [ ] **Step 1: Write failing tests:**
  - `targetIndex([12, 5, 30], "SMALLEST") === 1`;
  - `targetIndex([12, 5, 30], "LARGEST") === 2`;
  - in MIXED mode the row labels render;
  - the key ring is on the right number;
  - the registry includes the type.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.** Use the editor, the panel, and edit-on-page `EditableText` for the numbers.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 12: Bare rendering for every activity

**Files:**
- Modify: `activities/_shared.tsx`
- Modify: the activities that draw their own frame: `circleTarget`, `countItems`, `numberGrid`,
  `pictureMatch`, `traceWrite`, `subjectVariants` (inherits from pictureMatch). `sequenceChain` was already
  moved in Task 8.
- Test: `src/lib/kindergarten/activities/bareFrame.test.tsx` (new)

**Interfaces:**
- Produces `BareFrameContext = React.createContext(false)`. When it is true, `ActivityFrame` returns
  `<>{children}</>`.

- [ ] **Step 1: Write the failing test.** For every plugin in `getAllKindergartenActivities()` except
  `KDG_CUSTOM`:
  - render `renderPrint` with its default config, `instructionText: "ZZ-INSTRUCTION"`, `marks: 3`, inside
    `BareFrameContext` set to true;
  - assert that the text `ZZ-INSTRUCTION` and `"Marks"` are absent and the output isn't empty.
- [ ] **Step 2: Run it and confirm it fails** for the frame-owning activities.
- [ ] **Step 3: Implement it.** Move each frame-owning print onto `ActivityFrame`. A frame whose markup must
  differ checks `useContext(BareFrameContext)` itself.
- [ ] **Step 4: Run** `npx vitest run src/lib/kindergarten`. Expected: PASS. List any wrapper-only snapshot
  updates in the commit message.
- [ ] **Step 5: Commit.**

### Task 13: ACTIVITY block, the model

**Files:** Modify `src/lib/kindergarten/customActivity.ts`. Test: `src/lib/kindergarten/customActivity.test.ts`.

**Interfaces:**
- `CustomBlock` adds `{ kind: "ACTIVITY"; type: string; config: unknown }`.
- `BLOCK_LABEL.ACTIVITY = "Activity"`.
- `newBlock("ACTIVITY")` returns `{ kind: "ACTIVITY", type: "KDG_SEQUENCE_CHAIN", config: <its default> }`.
  Check the chain's actual type string in `sequenceChain.tsx`.
- Produces `newActivityBlock(type: string, subject?: string): CustomBlock | null`, which returns `null` for
  `KDG_CUSTOM` or an unknown type.
- `normalizeBlock("ACTIVITY")`:
  - drops the block when the type is unregistered or `KDG_CUSTOM`;
  - otherwise runs the config through the same merge as `parseKindergartenConfig` (with the defaults).
  - Import the registry lazily (inside the function) to avoid an import cycle, because `custom.tsx` is
    registered.
- `CUSTOM_CONFIG_MAX_CHARS = 60000`. Grep for any API body limit on the custom-activities and
  activities routes, and raise it to match if one exists.
- `isCustomHalfWidth`: when any block is ACTIVITY, it's true only if there is one cell, that cell holds
  only that block, and the plugin's `halfWidth?.(config)` is true.
- `customSummary` names embedded activities by `shortLabel`.

- [ ] **Step 1: Write failing tests:**
  - an ACTIVITY block of a registered type survives normalizing, with defaults filled;
  - `type: "KDG_CUSTOM"` is dropped;
  - `type: "KDG_NOPE"` is dropped;
  - a 50,000-char config is valid and a 61,000-char one isn't;
  - the half-width cases above.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 14: ACTIVITY block, printing, editing on the page, panel and picker

**Files:**
- Modify: `activities/custom.tsx` (`Block`, `PieceMenu`, `CustomActivityBody`), `activities/customPanel.tsx`
- Create: `src/lib/kindergarten/components/ActivityPickerModal.tsx`
- Test: `activities/custom.test.tsx`, `activities/customPanel.test.tsx`

**Interfaces:**
- Consumes `BareFrameContext` (Task 12), `newActivityBlock` (Task 13), `libraryGroups` (`library.ts`) and
  `EditOnPageContext`.
- Produces `ActivityPickerModal({ isOpen, onClose, onPick(type: string), subject? })`: grouped like the
  library, with search, and without `KDG_CUSTOM`.
- `Block` for ACTIVITY renders `plugin.renderPrint` with `instructionText=""` under
  `BareFrameContext=true`. When editing on the page, it is wrapped in a nested `EditOnPageContext.Provider`:
  - `config` is the block's config;
  - `update(next)` replaces this block's config;
  - `instruction`/`setInstruction` are inert.
- The cell lays out an ACTIVITY block as `basis-full`, and other blocks wrap above or below it.
- The "+ piece" menu gets "Activity…", which opens the picker. Its default uses the worksheet's subject.
- Panel: clicking an embedded block sets the selection (`selectedBlock: {cell, block}`, local state lifted
  to the studio's existing selection mechanism if there is one, otherwise kept in the panel). The panel then
  shows that plugin's `renderPanel ?? renderEditor`, with `onInstructionChange` inert and the instruction
  field hidden (wrap it in a `HideInstructionContext`, or pass `instructionText` and hide it via CSS: the
  builder's call). A "Back to custom activity" button sits above it.

- [ ] **Step 1: Write failing tests:**
  - a custom config with one ACTIVITY block of the number-neighbours type prints the neighbour rows and
    not its instruction text;
  - tapping a blank inside an embedded sequence chain (in edit mode) updates `cells[0].blocks[0].config`;
  - the picker lists "Match pictures with their count" and not "Custom activity";
  - picking one appends an ACTIVITY block to every item. Follow how `addPiece` works, or add only to the
    first item if pieces are per-shape (check `addPiece`, and match its rule).
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it.**
- [ ] **Step 4: Run them and confirm they pass**, along with the full kindergarten suite.
- [ ] **Step 5: Commit.**

### Task 15: Item labels, item boxes and the heading block

**Files:** Modify `customActivity.ts`, `custom.tsx` and `customPanel.tsx`. Test: `customActivity.test.ts` and
`custom.test.tsx`.

**Interfaces:**
- `CustomActivityConfig` adds `itemLabels?: "NONE" | "LETTERS" | "NUMBERS"` and `itemBox?: boolean`.
  Absent means none.
- The TEXT block adds `heading?: boolean`. A heading prints bold, full width (`basis-full`), at size L.
- Labels print as `(a)` or `1.` before each item.

- [ ] **Step 1: Write failing tests:**
  - normalize keeps valid values and drops junk;
  - LETTERS renders `(a)` `(b)`;
  - `itemBox` adds a bordered wrapper;
  - a heading block spans the full width;
  - an old config renders unchanged (the existing `custom.test.tsx` snapshot).
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement it** in the panel: chips for labels, a toggle for the box, and a "Heading"
  checkbox on text blocks.
- [ ] **Step 4: Run them and confirm they pass.**
- [ ] **Step 5: Commit.**

### Task 16: Check it in the browser

- [ ] Start the dev server through the preview tools.
- [ ] Open a KG worksheet, and check:
  - an uploaded picture in "Match pictures" (picture ↔ picture) shows up on the page;
  - the new activities work: count match, circle number, before & after, carry boxes, cone and worm,
    50→31 in rows of ten, copy the spelling, draw a circle;
  - a custom activity with an embedded cone chain plus an answer line works.
- [ ] Check the console for errors, and take screenshots as proof.
