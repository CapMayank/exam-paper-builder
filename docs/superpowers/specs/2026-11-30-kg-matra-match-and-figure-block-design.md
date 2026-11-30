# KG: match matras to words, and Figure Studio in custom activities — design

Date: 2026-11-30
Status: draft, awaiting approval
Size: small change (one new activity, one editor button)

## Why

Teachers want two more things in the KG worksheet studio:

1. A Hindi activity where children join each matra to a word that uses it. Typing a matra on its own is
   awkward, so the teacher should pick matras instead of typing them.
2. The ability to draw a figure in Figure Studio from inside a custom activity, use it in that activity,
   reopen it later to edit it, and save the custom activity to the library.

## Goals

- **New built-in activity `KDG_HINDI_MATRA_MATCH`, "मात्रा मिलाओ (Match the matra)".**
  - Prints like Match the columns: a left column of matra signs shown on a dotted circle (`◌ि`), a right
    column of words, and a dot beside each entry. The right column is mixed up by default, using the
    same seeded shuffle as Match the columns.
  - Editor: each row has a **matra picker** (ा ि ी ु ू ृ े ै ो ौ ं ँ ः) for the left side, so no matra
    is ever typed, and a text field for the word. An optional picture can sit beside each word (using the
    existing `PictureChip`).
  - A row gets a soft warning when its word doesn't contain its matra (uses `matrasIn` from
    `hindiMissing.tsx`).
  - The default config is 5 rows (ा आम/राजा, ि किताब, ी मछली, ु गुलाब, े केला or similar). Picking a
    matra in an empty row offers a starting word for it.
  - The answer key draws the joining lines (same as Match the columns).
  - It is listed with the other Hindi activities, and a custom activity can use it as a block (this
    comes free for every built-in activity).
- **Figure Studio in custom activities.** The "Picture + answer space" (`IMAGE_ANSWER`) block in
  `customEditor.tsx` gets a **Draw in Figure Studio** button. Once the block has a figure, the button
  reads **Edit figure**.
  - Opens `FigureStudio` with `initialImageUrl` set to the block's current image. On Done, the PNG is
    uploaded through the existing uploads route and the block's `imageUrl` is set to the new URL.
  - The drawing's data rides inside the PNG (`pngMeta`, keyword `examfig`), so reopening it gives back
    a fully editable figure. An uploaded photo still opens as a background image.
  - Answer space "None" makes the block a plain figure. Save to library already stores `imageUrl`, so a
    saved custom activity keeps its figure.

## Non-goals

- No new custom block kind, and the drawing is not stored as data in the config.
- Matra matching does not cover half-letters, conjuncts or nukta.
- Saving a figure on its own to the library (separate from a custom activity).

## Anti-goals

- Any change to how existing worksheets print.
- A database migration.

## Approaches

- **Matra match.** *Picked:* a new Hindi activity that reuses the Match the columns print component
  (`TextMatchColumns`, generalised if needed so a cell can be a matra sign). *Rejected:* a "Matras" mode
  on Match the columns, because teachers wouldn't look for it there and the matra checks would add
  clutter to a general editor.
- **Matra side display.** *Picked (user):* the sign alone. *Rejected:* the sign with its name, and the
  fill-the-gap format (closer to the existing ADD_MATRA mode).
- **Figure in custom.** *Picked:* a button on the existing image block, using the PNG's embedded
  drawing data. *Rejected:* a separate Figure block storing the drawing as data, which would duplicate
  what the PNG already does and need its own print path.

## Left to the builder

- Wiring the new type into every list of activity types: `constants.ts` (type and label),
  `types.ts`, `registry.ts`, the library and its test, `minScale`, `externalTypeFormats.ts`, and the
  worksheet templates, following how `KDG_HINDI_BARAKHADI` is wired.
- Starting words for each matra.
- Exact size of the matra glyph. It must match the word text size, and the dotted circle `◌` must not
  clip in print.
- Tests: config sanitising, the matra/word mismatch warning, a print snapshot, and the image block
  button setting `imageUrl` after a mocked upload.
