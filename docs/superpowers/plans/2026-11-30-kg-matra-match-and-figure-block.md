# KG Matra Match + Figure Studio Block Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Hindi "मात्रा मिलाओ" match-the-matra activity, and let the custom activity's "Own picture" block be drawn and re-edited in Figure Studio.

**Architecture:** The matra activity is a sibling plugin of `textMatchPlugin`. It uses the same `TextMatchConfig`, where `left` holds a bare matra sign. It has its own editor with a matra picker, and it reuses `TextMatchColumns` for printing through a new `leftDisplay` prop. The figure button wraps the existing `FigureStudio` modal and `uploadImage` inside `customEditor.tsx`. The drawing lives inside the PNG (`pngMeta`), so no config change is needed.

**Tech Stack:** Next.js / React 19, TypeScript, Tailwind, Vitest (`renderToStaticMarkup` tests).

**Spec:** `docs/superpowers/specs/2026-11-30-kg-matra-match-and-figure-block-design.md`

## Global Constraints

- New type string: `KDG_HINDI_MATRA_MATCH`, category `"hindi"`. Label constant: `"मात्रा मिलाओ – Match the Matra (Hindi)"`.
- Matra picker set, in order: `ा ि ी ु ू ृ े ै ो ौ ं ँ ः`.
- The left cell prints as `"◌" + sign`.
- No change to how existing worksheets print. No database migration. No new custom block kind.
- Run `npx vitest run <file>` for single files, and `npm test` plus `npx tsc --noEmit` before the final commit.

## Review Focus

- A word that doesn't contain its row's matra: the editor shows a warning, but the config is still valid (the teacher may want a trick row). Task 1 test.
- Two rows with the same matra: allowed, and the shuffle stays stable. Task 2 test (default + duplicate).
- A row whose left side is not one of the picker's signs (e.g. AI or external import put "आ" there): `◌` is still shown, and validation passes as long as the row isn't empty. Task 2 test.
- An Own picture block with an uploaded photo (no `examfig` data) still opens in Figure Studio as a background image. This is existing `FigureStudio` behaviour, so it needs no extra code. Covered by the manual check in Task 3.
- Figure upload fails: the block keeps its old `imageUrl` and shows the error. Task 3 test on `saveFigure`.

---

### Task 1: Matra helpers

**Files:**
- Create: `src/lib/kindergarten/matraMatch.ts`
- Test: `src/lib/kindergarten/matraMatch.test.ts`

**Interfaces:**
- Consumes: `matrasIn(word: string): string[]` from `src/lib/kindergarten/activities/hindiMissing.tsx` (already exported).
- Produces:
  - `MATRA_PICKER: readonly string[]` (the 13 signs above, in order)
  - `matraGlyph(sign: string): string`, which returns `"◌" + sign` for a combining sign and the text unchanged otherwise (detect with `/^[ऀ-ःऺ-ॏ॑-ॗॢॣ]/u`)
  - `wordMissesMatra(sign: string, word: string): boolean`, which is true when the word is non-empty and doesn't include the sign
  - `STARTER_WORDS: Record<string, string>`, which maps one KG word to each picker sign: ा राजा, ि किताब, ी मछली, ु गुलाब, ू फूल, ृ पृथ्वी, े केला, ै पैसा, ो मोर, ौ कौआ, ं पतंग, ँ चाँद, ः दुःख

- [ ] **Step 1: Write the failing tests**

```ts
it("prints a sign on a dotted circle", () => {
  expect(matraGlyph("ि")).toBe("◌ि");
  expect(matraGlyph("आ")).toBe("आ");
});
it("flags a word that lacks its matra", () => {
  expect(wordMissesMatra("ि", "किताब")).toBe(false);
  expect(wordMissesMatra("ी", "किताब")).toBe(true);
  expect(wordMissesMatra("ी", "")).toBe(false);
});
it("has a starter word that uses each picker sign", () => {
  for (const s of MATRA_PICKER) expect(matrasIn(STARTER_WORDS[s]), s).toContain(s);
});
```

- [ ] **Step 2:** Run `npx vitest run src/lib/kindergarten/matraMatch.test.ts`. Expect FAIL (module not found).
- [ ] **Step 3:** Implement the module with the signatures above.
- [ ] **Step 4:** Run the same command. Expect PASS.
- [ ] **Step 5:** Commit `feat(kindergarten): matra match helpers`.

### Task 2: `KDG_HINDI_MATRA_MATCH` plugin, editor, print and wiring

**Files:**
- Modify: `src/lib/kindergarten/activities/textMatch.tsx`. Add the optional `leftDisplay?: (text: string) => string` prop to `TextMatchColumns` and pass it through to the left `Cell`. Export `Cell`, `Dot` and the `p` helper only if needed.
- Create: `src/lib/kindergarten/activities/hindiMatraMatch.tsx`
- Modify: `src/lib/kindergarten/registry.ts` (import it, and add it after `hindiTextMatchPlugin` in the Hindi block)
- Modify: `src/lib/constants.ts` (type list, after `KDG_HINDI_TEXT_MATCH`, and the label map)
- Modify: `src/lib/externalTypeFormats.ts:365-371` (add the case to the shared text-match case, so `left` is described as `"<matra sign, e.g. ि>"`. A separate case is fine if the shared description doesn't fit.)
- Test: `src/lib/kindergarten/activities/hindiMatraMatch.test.tsx`. Also update `src/lib/kindergarten/library.test.ts` (add the type after `KDG_HINDI_TEXT_MATCH`) and `src/lib/kindergarten.test.ts` (add `KDG_HINDI_MATRA_MATCH: "hindi"` to the annual-papers `NEW` map).

**Interfaces:**
- Consumes: Task 1 exports; `TextMatchConfig`, `TextMatchColumns`, `rightColumnOrder`, `validTextMatch`, `textMatchPlugin` from `textMatch.tsx`.
- Produces: `hindiMatraMatchPlugin: KindergartenActivityPlugin<TextMatchConfig>`.

Plugin values:
- Spread `textMatchPlugin`, then set `type: "KDG_HINDI_MATRA_MATCH"`, `label: "मात्रा मिलाओ – match the matra to its word"`, `shortLabel: "मात्रा मिलाओ"`, `category: "hindi"`, and `description: "Matra signs in one column, words in the other – ि ↔ किताब – the child joins each matra to the word that uses it."`
- `defaultConfig`: the pairs ा राजा, ि किताब, ी मछली, ु गुलाब, े केला; `mixRight: true`; `instruction: "मात्रा को उसके शब्द से मिलाओ (Match the matra with its word):"`.
- `halfWidth`: true when there are no pictures and every word has 8 characters or fewer.
- `getSummary`: `"◌ि–किताब, …"`.
- `validateConfig`: `validTextMatch`. A missing matra is a warning in the editor, not an error.
- Print: `ActivityFrame` wrapping `<TextMatchColumns config={config} leftDisplay={matraGlyph} />`.
- Editor: `EditorShell memoryKey="KDG_HINDI_MATRA_MATCH"`.
  - Basic panel: `InstructionField`, then a `RowList` (min 2, max 8). Each row has a horizontal strip of 13 picker buttons. Each button shows `matraGlyph(s)`, has `aria-label` set to the sign, and has `aria-pressed` set when it is the row's `left`. Each row also has a word `<input aria-label="Word">`.
  - Picking a sign while the word is empty fills in `STARTER_WORDS[sign]`.
  - When `wordMissesMatra(left, right)` is true, the row shows the amber text `"यह शब्द इस मात्रा का नहीं है"` under it.
  - New rows: `makeRow` picks the first picker sign not already used, along with its starter word.
  - Advanced panel: the same mix toggle and right-side `PictureChip` per row as `TextMatchEditor`. Reuse that code by extracting a shared component inside `textMatch.tsx` if that is clean. Otherwise duplicate the ~20 lines.
  - Preview: `<TextMatchColumns config={config} leftDisplay={matraGlyph} showKey />`.

- [ ] **Step 1: Write the failing tests** (`hindiMatraMatch.test.tsx`, using `renderToStaticMarkup` and `import "../registry"`):

```tsx
it("is registered as a Hindi activity with a valid default", () => {
  const p = getKindergartenActivity("KDG_HINDI_MATRA_MATCH")!;
  expect(p.category).toBe("hindi");
  expect(p.validateConfig(p.defaultConfig("Hindi")).valid).toBe(true);
});
it("prints each matra on a dotted circle", () => {
  const html = print(defaultCfg);       // renderPrint via the plugin
  expect(html).toContain("◌ि");
  expect(html).toContain("किताब");
});
it("still shows a dotted circle for an imported non-sign left side, and stays valid", () => {
  const cfg = { ...defaultCfg, pairs: [{ left: "आ", right: "आम" }, { left: "ि", right: "किताब" }] };
  expect(print(cfg)).toContain("आम");
  expect(p.validateConfig(cfg).valid).toBe(true);
});
it("allows the same matra twice", () => {
  const cfg = { ...defaultCfg, pairs: [{ left: "ि", right: "किताब" }, { left: "ि", right: "तितली" }] };
  expect(p.validateConfig(cfg).valid).toBe(true);
  expect(rightColumnOrder(cfg)).toEqual(rightColumnOrder(cfg));
});
it("editor shows the matra picker and warns on a mismatched word", () => {
  const html = edit({ ...defaultCfg, pairs: [{ left: "ी", right: "किताब" }, { left: "ि", right: "किताब" }] });
  for (const s of MATRA_PICKER) expect(html).toContain(`aria-label="${s}"`);
  expect(html.match(/यह शब्द इस मात्रा का नहीं है/g)).toHaveLength(1);
});
```

Also add the type to the expected Hindi list in `library.test.ts` and to the `NEW` map in `kindergarten.test.ts`.

- [ ] **Step 2:** Run `npx vitest run src/lib/kindergarten/activities/hindiMatraMatch.test.tsx src/lib/kindergarten/library.test.ts src/lib/kindergarten.test.ts`. Expect FAIL.
- [ ] **Step 3:** Implement `leftDisplay` in `TextMatchColumns`, the plugin file, and the registry, constants and external-format wiring.
- [ ] **Step 4:** Run the same command, then `npx vitest run src/lib/kindergarten` (the existing text match snapshots must not change). Expect PASS.
- [ ] **Step 5:** Commit `feat(kindergarten): match the matra Hindi activity`.

### Task 3: Draw / edit the Own picture block in Figure Studio

**Files:**
- Modify: `src/lib/kindergarten/activities/customEditor.tsx` (the `IMAGE_ANSWER` case, around lines 146-162)
- Test: `src/lib/kindergarten/activities/customEditor.test.tsx`

**Interfaces:**
- Consumes: `FigureStudio` from `@/components/figure-studio` (`initialImageUrl`, `onDone(png: Blob)`, `onCancel`); `uploadImage(blob): Promise<string>` and `imageUrl(name): string` from `@/lib/client`.
- Produces: an exported `saveFigure(png: Blob, upload?: (b: Blob) => Promise<string>): Promise<string>` that returns `imageUrl(await upload(png))`, with `upload` defaulting to `uploadImage`. It throws if the upload throws.

Behaviour:
- Next to the existing `ImageButton`, add a button that reads **"Draw in Figure Studio"** when `imageUrl` is empty and **"Edit figure"** otherwise.
- Clicking it opens `FigureStudio` with `initialImageUrl={block.imageUrl || null}`.
- `onDone`: close the studio, call `saveFigure`, then `set({ ...block, imageUrl })`. If it fails, keep the block unchanged and show the error in red text under the buttons.
- Load `FigureStudio` with `next/dynamic` (`ssr: false`) so the editor's static render and bundle don't pull in the 2.6k-line studio. Read `node_modules/next/dist/docs/` for the current `dynamic` API first (see AGENTS.md).

- [ ] **Step 1: Write the failing tests**

```tsx
it("offers Figure Studio on the own-picture block", () => {
  const empty = render({ instruction: "x", perRow: 1, cells: [{ blocks: [newBlock("IMAGE_ANSWER")] }] });
  expect(empty).toContain("Draw in Figure Studio");
  const filled = render({ instruction: "x", perRow: 1, cells: [{ blocks: [{ kind: "IMAGE_ANSWER", imageUrl: "/api/uploads/f.png", answerSpace: "NONE", heightMm: 50 }] }] });
  expect(filled).toContain("Edit figure");
});
it("saveFigure returns the uploaded URL, and rethrows a failed upload", async () => {
  await expect(saveFigure(new Blob(), async () => "f.png")).resolves.toBe("/api/uploads/f.png");
  await expect(saveFigure(new Blob(), async () => { throw new Error("boom"); })).rejects.toThrow("boom");
});
```

- [ ] **Step 2:** Run `npx vitest run src/lib/kindergarten/activities/customEditor.test.tsx`. Expect FAIL.
- [ ] **Step 3:** Implement the button, `saveFigure` and the error state.
- [ ] **Step 4:** Run the same command. Expect PASS.
- [ ] **Step 5: Manual check in the dev server** (`preview_start`). Create a Custom activity, add Own picture, then:
  - Draw a circle, press Done, and check the figure appears.
  - Press Edit figure and check the circle can still be selected.
  - Set the answer space to None, then Save to library, and check the library entry shows the figure.
  - Upload a photo, press Edit figure, and check the photo opens as the background.
  - Add the new मात्रा मिलाओ activity to a Hindi worksheet, check it prints, and check it shows as a block in Custom.
- [ ] **Step 6:** Run `npm test` and `npx tsc --noEmit`. Both should be clean.
- [ ] **Step 7:** Commit `feat(kindergarten): draw and edit own-picture blocks in Figure Studio`.
