# Graph Report - exam-paper-builder  (2026-12-12)

## Corpus Check
- 942 files · ~1,186,505 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 3, .prisma 1, .ico 1)

## Summary
- 6202 nodes · 22195 edges · 186 communities (179 shown, 7 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 1012 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7a2d4f8d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.tsx
- FigureInspectors.tsx
- blueprintImport.ts
- client.ts
- verify-key/route.ts
- geometry.ts
- package.json
- classes/route.ts
- subjectBooks.ts
- syllabusImport.ts
- HttpError
- presets/page.tsx
- time
- layout.ts
- seating/types.ts
- blueprint.ts
- diagram-search.ts
- AICoverageModal.tsx
- arrangements.ts
- figure-studio/types.ts
- render.ts
- devDependencies
- security-super-admin.test.ts
- batchQuestionIo.ts
- questionValidator.ts
- lib/types.ts
- @playwright/test
- blueprintSetup.ts
- seating/server.ts
- compilerOptions
- dependencies
- app/layout.tsx
- paperDocx.ts
- scripts
- api
- e2e.mjs
- curriculumTemplates.ts
- compare.tsx
- text.ts
- papers.ts
- ActivityFrame
- paperImport.ts
- schemas.ts
- BlueprintTemplate
- MathParser
- QuestionForm.tsx
- Project: Sarvodaya School Examination Portal — Production Business Logic
- recordAudit
- audit-paper/route.ts
- README.md
- constants.ts
- AGENTS.md
- deploy.sh
- quota-or-choice-regression.test.ts
- textMatch.tsx
- internalChoiceRules.ts
- QuestionView.tsx
- generatePaperSectionWithGemini
- geminiPool.ts
- presets.ts
- subpartExtractor.ts
- gemini.ts
- getKindergartenActivity
- [arrangementId]/page.tsx
- officialTemplates.ts
- PaperSheets.tsx
- multiset.ts
- roomEdit.ts
- PrintableSheet.tsx
- BlueprintTemplate
- dto.ts
- admit-cards/page.tsx
- PreviewBox
- sectionTypes.ts
- worksheetPack.ts
- TableModal
- MathRichEditor
- e2e-school.mjs
- customActivity.ts
- Nursery–KG Worksheet Studio — design
- schoolPatterns.ts
- papers/page.tsx
- ref_node_fs
- e2e-live-generation.mjs
- numberGrid.tsx
- paperAutogen.ts
- reset-content.mjs
- KG worksheets: always two pages, one even size, tidier activities and header — design
- ai-paper-review.mjs
- seed-vs-scheme.test.ts
- exams/types.ts
- e2e-blueprint.mjs
- Gemini API keys and rate limits
- Curriculum and blueprint coverage matrix (MPBSE, session 2026-27)
- subpartsTotalMarks
- library.ts
- SeatEditor.tsx
- formatDMY
- parseMatchColumnPairs
- manualServer.ts
- studio.test.ts
- external-type-formats.test.ts
- worksheet.ts
- e2e-all-templates.mjs
- QuestionDto
- countItems.tsx
- BookFigureModal.tsx
- FourLineGuide.tsx
- react
- AppShell.tsx
- drawForNumber.tsx
- blueprints.ts
- sequenceChain.tsx
- answerPositions.ts
- sync.ts
- questionTagging.ts
- custom.tsx
- registry.ts
- QuestionPicker.tsx
- answerKeyFill.ts
- sanskrit-academic-quality.test.ts
- class-assignment-rbac.test.ts
- curriculumContract.ts
- setup/page.tsx
- useWorksheet
- circleNumber.tsx
- captureSessions.ts
- PaperImportModal
- External paper prompt: per-type formats, match fix, figures — design
- ActivityInspector.tsx
- students.ts
- figureGraph.ts
- precisionChecks.ts
- dto.ts
- Book Figure Capture & Cleanup — Design Doc
- papers/import/route.ts
- downscaleToJpeg
- arrangeOrder.tsx
- Similar-question check while writing — design
- Custom KG worksheet activities — design
- localization/index.ts
- ActivityFrame
- normalizeCustomConfig
- backup.mjs
- FigureStudio.tsx
- Design (approach C)
- KG worksheets: smart 2-page fit, side-by-side widths, several cones — design
- Exam Manager — Design
- Exam Seating Arrangement Builder — Design
- KG worksheet editing redesign — design
- KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design
- Prompt: convert a Word question paper into the app's import JSON
- parallel-sets/route.ts
- Admit Card Builder — Design
- Question types in the 2025-26 annual papers (Nursery, KG I, KG II)
- Printables page — design
- parseKindergartenConfig
- Classes 1–4 Blueprint Preset & Half-Mark Support — Design
- answerKeyStatus.ts
- blueprintPdfExport.ts
- Review Focus
- SOURCES.md
- countMatch.tsx
- pngMeta.ts
- resolvePaperExamType
- junior-language-pattern.test.ts
- pictureLibrary.ts
- build-printable-maps.mjs
- api.test.ts
- curriculumData.ts
- typeSwitch.ts
- FigureButton.tsx
- figureBrief.ts
- sectionPools.ts
- EnrolmentTable.tsx
- Manual seating sheets — design
- fix-junior-grammar-units.mjs
- officialChapterMarks.ts
- Review Focus
- QuestionDto
- Seating UX redesign: step-by-step arrangement wizard and one-canvas room builder
- KG: match matras to words, and Figure Studio in custom activities — design
- KG Matra Match + Figure Studio Block Implementation Plan
- Shared types (`src/lib/seating/types.ts`, created in Task 1)
- buildBlocks

## God Nodes (most connected - your core abstractions)
1. `vitest` - 302 edges
2. `HttpError` - 235 edges
3. `react` - 194 edges
4. `api()` - 183 edges
5. `body()` - 151 edges
6. `prisma` - 131 edges
7. `route()` - 128 edges
8. `recordAudit()` - 127 edges
9. `lucide-react` - 123 edges
10. `QuestionForm()` - 102 edges

## Surprising Connections (you probably didn't know these)
- `The switcher` --references--> `AcademicSessionSelector()`  [INFERRED]
  docs/superpowers/specs/2026-12-02-current-exam-switcher-design.md → src/components/AcademicSessionSelector.tsx
- `F. "Figure needed" in the workbench` --references--> `DiagramSearchModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-21-external-prompt-formats-and-figures-design.md → src/components/DiagramSearchModal.tsx
- `Non-goals (phase 1)` --references--> `NewWorksheetModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-27-kg-worksheet-studio-design.md → src/components/NewWorksheetModal.tsx
- `Phases after this (outline only — each gets its own short design)` --references--> `NewWorksheetModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-27-kg-worksheet-studio-design.md → src/components/NewWorksheetModal.tsx
- `Task 1: Compact header with Marks and Signature` --references--> `PaperSheets()`  [INFERRED]
  docs/superpowers/plans/2026-11-30-kg-worksheet-two-page-fit-and-polish.md → src/components/PaperSheets.tsx

## Import Cycles
- 3-file cycle: `src/lib/kindergarten/activities/_shared.tsx -> src/lib/kindergarten/edit-on-page/primitives.tsx -> src/lib/kindergarten/components/ClipartPickerModal.tsx -> src/lib/kindergarten/activities/_shared.tsx`
- 4-file cycle: `src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/constants.ts`
- 5-file cycle: `src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/dto.ts -> src/lib/constants.ts`
- 5-file cycle: `src/lib/blueprint.ts -> src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/blueprint.ts`
- 5-file cycle: `src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/internalChoiceRules.ts -> src/lib/constants.ts`

## Communities (186 total, 7 thin omitted)

### Community 0 - "index.tsx"
Cohesion: 0.06
Nodes (52): Task 1: Uploaded pictures work in every picture field, Part 1: Picture uploads and a bigger library, Part 2: The nine activities, The design, CircleTargetPrint(), newCircleRow(), newItem(), correctSide() (+44 more)

### Community 1 - "FigureInspectors.tsx"
Cohesion: 0.09
Nodes (54): AlignTools(), AxesInspector(), CanvasSizeControls(), CHIP, decompose(), FRACTION_PRESETS, FractionCellPicker(), FractionField() (+46 more)

### Community 2 - "blueprintImport.ts"
Cohesion: 0.05
Nodes (63): BlueprintEditor(), addQuestionTypeToGroup(), addSectionGroup(), applyStarterTemplate(), buildPaperDirectly(), hasExplicitSlotOverride(), isSlotChoiceRequired(), moveSectionGroup() (+55 more)

### Community 3 - "client.ts"
Cohesion: 0.06
Nodes (40): WorksheetPage(), ICONS, listeners, TONES, withoutMissing(), CustomLibraryActions(), update(), createDraftStore() (+32 more)

### Community 4 - "verify-key/route.ts"
Cohesion: 0.16
Nodes (20): KeyDisputesBanner(), acceptChecked(), KEY_CHECK_TYPES, KeyDisagreement, keysAgree(), matchPairs(), mcqLetter(), plainWords() (+12 more)

### Community 5 - "geometry.ts"
Cohesion: 0.06
Nodes (65): AlignMode, alignObjects(), angleGeom, angleLabelPos(), angleLabelText(), ArcGeom, arcPoints(), arcThrough() (+57 more)

### Community 6 - "package.json"
Cohesion: 0.12
Nodes (16): eslintConfig, name, private, version, eslint, eslint-config-next, prisma, qrcode (+8 more)

### Community 7 - "classes/route.ts"
Cohesion: 0.08
Nodes (46): GET, POST, postClassUnionSchema, readScope(), useViewScope(), ViewScopeBar(), ensureClassAndSubject(), ensureSchoolSubjects() (+38 more)

### Community 8 - "subjectBooks.ts"
Cohesion: 0.10
Nodes (36): main(), prisma, register(), anglicizeStoredTitles(), curriculumSeedSignature(), ensureCurriculumSeeded(), findOrCreatePartChapter(), seedCurriculumData() (+28 more)

### Community 9 - "syllabusImport.ts"
Cohesion: 0.15
Nodes (29): parseSyllabusWithGemini(), ROLE, EDUCATIONAL_STAGES, getCanonicalSubjectName(), isSubjectMatching(), normalizePresetSubject(), StandardClassPreset, ensureLanguageNonChapterUnits() (+21 more)

### Community 10 - "HttpError"
Cohesion: 0.04
Nodes (123): Task 1: Capture Session Store & API Routes, Architecture, zod, generateSchema, POST, parseBlueprintSchema, POST, parseSchema (+115 more)

### Community 11 - "presets/page.tsx"
Cohesion: 0.09
Nodes (44): blankPreset(), payloadOf(), PresetsPage(), leave(), open(), restoreOrDelete(), save(), select() (+36 more)

### Community 12 - "time"
Cohesion: 0.11
Nodes (25): emit(), layer(), rdp(), simp(), tr(), generate_session_cookie(), run_e2e_tests(), generate_session_cookie() (+17 more)

### Community 13 - "layout.ts"
Cohesion: 0.07
Nodes (44): Task 2: One type-based grouping rule, and the question title printed, Task 3: Part labels (i)… and (क)… without a ceiling, Left to the builder, Row, alignColumnNames(), cleanQuestionStatement(), formatExerciseFormula(), formatMarksLabel() (+36 more)

### Community 14 - "seating/types.ts"
Cohesion: 0.07
Nodes (70): Task 11: Room editor (rows + free placement), Task 12: Arrangements, options and generate, Task 3: Mixing pattern, Task 5: Generator, checkArrangement(), pairSet(), plural(), repeatNeighbours() (+62 more)

### Community 15 - "blueprint.ts"
Cohesion: 0.06
Nodes (51): Classes 1–4 Blueprint Preset & Half-Mark Support Implementation Plan, Global Constraints, Review Focus, Task 1: Prisma Schema & Validation Schemas for Half-Marks, Task 2: Blueprint, Match-Column & Half-Mark Logic, assert(), runServerChecks(), handleImportedBlueprint() (+43 more)

### Community 16 - "diagram-search.ts"
Cohesion: 0.26
Nodes (13): GET, POST, CURATED_DIAGRAMS, CuratedDiagram, DIAGRAM_STOP_WORDS, DiagramCandidate, DiagramEligibility, findEligibleDiagrams() (+5 more)

### Community 17 - "AICoverageModal.tsx"
Cohesion: 0.22
Nodes (10): AICoverageModal(), apply(), ApplyResult, CONFIDENCES, CoverageConfidence, CoverageItem, CoverageReport, describeSkips() (+2 more)

### Community 18 - "arrangements.ts"
Cohesion: 0.07
Nodes (74): arrangementRooms(), blockDifference(), classRanges(), dealQueues(), Draft, inputSignature(), lastOptions(), manualQueues() (+66 more)

### Community 19 - "figure-studio/types.ts"
Cohesion: 0.08
Nodes (39): 1. Intent & Why, 2. Goals, Non-Goals & Anti-Goals, 3. Constraints, 4. Approaches Considered, 5.1 Grouping (`groupId`) & Selection Expansion, 5.2 Custom Fraction Shading (`shadedCells`), 5.5 One-Click Copy PNG to Clipboard, 5. Detailed Design (+31 more)

### Community 20 - "render.ts"
Cohesion: 0.16
Nodes (29): boxCenter(), boxCorners(), boxToWorld(), hatchGeometry(), keyPoints(), objectHandles(), rad(), shapeContours() (+21 more)

### Community 21 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, eslint, eslint-config-next, @playwright/test, prisma, tailwindcss, @tailwindcss/turbopack, @types/katex (+6 more)

### Community 22 - "security-super-admin.test.ts"
Cohesion: 0.06
Nodes (48): Admit Cards + Circulated Date Sheet Lock — Implementation Plan, Global Constraints, Task 2: Read-only date sheet UI and "Unlock to edit", bcryptjs, GET, POST, POST, codeMatches() (+40 more)

### Community 23 - "batchQuestionIo.ts"
Cohesion: 0.14
Nodes (26): RFC-4180, BatchImportError, BatchImportOptions, BatchImportReport, BatchIoFormat, BatchParseOptions, ChapterResolver, DuplicateRecord (+18 more)

### Community 24 - "questionValidator.ts"
Cohesion: 0.12
Nodes (45): validationError(), isMcqLikeType(), isSubpartQuestionType(), GenerationContract, createSubjectContract(), createSubjectContract(), CoordinatePoint, evaluateArithmeticExpression() (+37 more)

### Community 25 - "lib/types.ts"
Cohesion: 0.05
Nodes (80): Global Constraints, Task 3: Sheet renderer, pages, sidebar, Constraints, Interface Contracts, M1 (RBAC & Ownership), M2 (Section Enrollment & Print Logistics), ActivityLogPage(), Filters (+72 more)

### Community 26 - "@playwright/test"
Cohesion: 0.20
Nodes (7): @playwright/test, applySessionCookie(), generateSessionCookie(), json(), View, applySessionCookie(), generateSessionCookie()

### Community 27 - "blueprintSetup.ts"
Cohesion: 0.09
Nodes (42): POST, setupSchema, setClassOn(), ApplyRow, applySetup(), DOMAIN_OF, ensureUnitsFor(), ExistingBlueprint (+34 more)

### Community 28 - "seating/server.ts"
Cohesion: 0.06
Nodes (61): Task 8: Data models and server logic, Task 9: API routes and schemas, managers, PATCH, POST, POST, DELETE, managers (+53 more)

### Community 29 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 30 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, bcryptjs, docx, fflate, html-to-image, katex, lucide-react, mathlive (+7 more)

### Community 31 - "app/layout.tsx"
Cohesion: 0.18
Nodes (8): katex, deva, heading, kid, metadata, noto, ui, viewport

### Community 32 - "paperDocx.ts"
Cohesion: 0.06
Nodes (47): Data, GET, handleZipExport(), POST, POST, GET, buildCoverageReport(), questionSlotMarks() (+39 more)

### Community 33 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, backup, build, dev, lint, restore, seed, seed:mpbse (+3 more)

### Community 34 - "api"
Cohesion: 0.04
Nodes (95): BooksPage(), openBookDialog(), removeBook(), removeChapter(), run(), saveBook(), saveChapter(), emptyBook (+87 more)

### Community 35 - "e2e.mjs"
Cohesion: 0.14
Nodes (14): add(), call(), fd, forkedItem, itemToReplace, mk(), notImg, origQ (+6 more)

### Community 36 - "curriculumTemplates.ts"
Cohesion: 0.15
Nodes (21): attachOfficialSource(), BlueprintTemplateSectionGroup, ChoicePolicy, ChoicePolicyType, Circular465AuditResult, Circular465Violation, createChoicePolicy(), generateEnglish15Q80MSectionGroups() (+13 more)

### Community 37 - "compare.tsx"
Cohesion: 0.09
Nodes (38): AnswerLinesBody(), AnswerLinesConfig, answerLinesDefaultConfig(), answerLinesPlugin, AnswerLinesPrint(), AnswerLinesRow, AnswerLinesStyle, hindiAnswerLinesPlugin (+30 more)

### Community 38 - "text.ts"
Cohesion: 0.17
Nodes (13): textBoxSize(), cssVar(), fontCss(), fontStack(), layoutText(), Measurer, measureWidth(), setMeasurer() (+5 more)

### Community 39 - "papers.ts"
Cohesion: 0.08
Nodes (66): Constraints & What's Left to Implementation, Feature Inventory, POST, POST, POST, POST, safeJsonArray(), POST (+58 more)

### Community 40 - "ActivityFrame"
Cohesion: 0.06
Nodes (52): Global Constraints, KG Worksheet Studio (phase 1) Implementation Plan, circleTargetDefaultConfig(), circleTargetPlugin, colourDefaultConfig(), colourPlugin, COLOURS, SWATCH (+44 more)

### Community 41 - "paperImport.ts"
Cohesion: 0.10
Nodes (30): Task 4: Importer reads `figure` and warns on missing figures, D. Figures through import, inferExamTypeFromText(), paper, parse(), BlueprintSectionCandidate, ChapterVerificationResult, extractPaperJsonFromReply() (+22 more)

### Community 42 - "schemas.ts"
Cohesion: 0.03
Nodes (71): POST, POST, GET, PUT, GET, PUT, AuditAction, Copied (+63 more)

### Community 43 - "BlueprintTemplate"
Cohesion: 0.14
Nodes (14): Task 3: Update Classes 1–4 Blueprint Preset in `schoolPatterns.ts`, StandardMpbseConfigurator(), StandardMpbseConfiguratorProps, BlueprintTemplateModalProps, BlueprintTemplate, c(), ComponentRole, FormatSkeleton (+6 more)

### Community 45 - "QuestionForm.tsx"
Cohesion: 0.09
Nodes (39): Task 3: Draw / edit the Own picture block in Figure Studio, OptionFigureButton(), upload(), PasteQuestionsPanel(), defaultSpaceMm(), DRAWING_SPACE, isDrawingType(), labelStyleOf() (+31 more)

### Community 46 - "Project: Sarvodaya School Examination Portal — Production Business Logic"
Cohesion: 0.50
Nodes (3): Code Layout, Milestones, Project: Sarvodaya School Examination Portal — Production Business Logic

### Community 47 - "recordAudit"
Cohesion: 0.10
Nodes (45): Task 10: Exam dates flow into papers, Task 1: Server lock for circulated date sheets, DELETE, managers, PATCH, POST, PUT, POST (+37 more)

### Community 48 - "audit-paper/route.ts"
Cohesion: 0.13
Nodes (22): auditSchema, POST, paper, resolveChoicePolicyForSlot(), validateCircular465Blueprint(), auditPaperEvidenceBased(), AuditPaperInput, EvidenceAuditFinding (+14 more)

### Community 49 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 50 - "constants.ts"
Cohesion: 0.06
Nodes (47): DEFAULT_INSTRUCTIONS, lines(), SERIF, OmrSheetPage(), PrintPage(), SERIF, BackToPaperLink(), Props (+39 more)

### Community 54 - "quota-or-choice-regression.test.ts"
Cohesion: 0.13
Nodes (17): STANDARD_CURRICULUM_PRESETS, CLASS_10, CLASS_12, DISASTER_MANAGEMENT_BOOK_PRESETS, DRAWING, GK, MINOR_SUBJECT_BOOK_PRESETS, MINOR_SUBJECT_CLASSES (+9 more)

### Community 55 - "textMatch.tsx"
Cohesion: 0.11
Nodes (27): Task 2: `KDG_HINDI_MATRA_MATCH` plugin, editor, print and wiring, hindiMatraMatchDefaultConfig(), hindiMatraMatchPlugin, HindiMatraMatchPrint(), matraCell(), MatraPicker(), nextPair(), pair() (+19 more)

### Community 56 - "internalChoiceRules.ts"
Cohesion: 0.08
Nodes (41): BoardRuleConflictResult, ChoicePaperLike, ChoiceSectionLike, detectBoardRuleConflict(), detectExaminationBoard(), EXAMINATION_PATTERN_REGISTRY, ExaminationPatternRuleSet, ExaminationPatternVersionId (+33 more)

### Community 57 - "QuestionView.tsx"
Cohesion: 0.13
Nodes (34): ContinuationBanner(), FigureOptionGrid(), isPassageType(), LETTERS_LIST, OptionFlow(), QuestionPiece, QuestionRenderMode, questionStemText() (+26 more)

### Community 58 - "generatePaperSectionWithGemini"
Cohesion: 0.10
Nodes (36): Task 2: Per-type format catalogue, Task 3: Prompt uses the catalogue and asks for figures, A. Type format catalogue, DEFAULT_DIFFICULTY_PROFILE, DIFFICULTY_PROFILES, DifficultyInput, DifficultyProfile, DifficultyProfileId (+28 more)

### Community 59 - "geminiPool.ts"
Cohesion: 0.15
Nodes (28): GET, getGeminiApiKey(), allKeysBlocked(), configuredKeys(), DEFAULT_RPM, Family, geminiGenerate(), interpretRateLimit() (+20 more)

### Community 60 - "presets.ts"
Cohesion: 0.15
Nodes (17): GET, isManager(), BlueprintPreset, blueprintPresetSchema, builtInPresets(), builtInSyllabusPresets(), CUSTOM_PREFIX, effectivePresets() (+9 more)

### Community 61 - "subpartExtractor.ts"
Cohesion: 0.19
Nodes (13): essay(), DecomposedSubpartsResult, decomposeStemSubparts(), detectAttemptCount(), DEVANAGARI_CONSONANTS, DEVANAGARI_DIGITS, findSequenceMatches(), isFalsePositiveParenthesis() (+5 more)

### Community 62 - "gemini.ts"
Cohesion: 0.06
Nodes (51): Defects that turn this into user-visible errors, Part 1 — Why AI generation "suddenly" fails, Root cause: Google moved the `-latest` aliases onto new models with much smaller free quotas, Suggested fix order, What works today (verified), improveSchema, POST, figureSchema (+43 more)

### Community 63 - "getKindergartenActivity"
Cohesion: 0.09
Nodes (37): Task 2: Eleven new shapes with groups, Task 4: Custom activity on the page and its panel, Custom activity: more item shapes — design (short), BlockAt, CustomPanel(), CustomShapePanel(), embeddedAt(), EmbeddedBlockPanel() (+29 more)

### Community 64 - "[arrangementId]/page.tsx"
Cohesion: 0.08
Nodes (47): Task 14: Prints, Global Constraints, Manual Seating Sheets Implementation Plan, Review Focus, Task 1: Rows → sheet data, and the checks, Task 2: Storage and API, Task 3: Manual sheets tab, Task 4: Manual print page (+39 more)

### Community 65 - "officialTemplates.ts"
Cohesion: 0.11
Nodes (28): LANG, simulate(), written, FormatDef, FormatId, formatIdFor(), FORMATS, MUSIC_FORMATS (+20 more)

### Community 66 - "PaperSheets.tsx"
Cohesion: 0.12
Nodes (33): Global Constraints, Worksheet Auto-Pack Implementation Plan, BlankPage(), Block, blockCuts(), clusterLines(), extractSectionLetter(), LineBox (+25 more)

### Community 67 - "multiset.ts"
Cohesion: 0.17
Nodes (17): exportQuestionsToJson(), serializeQuestionsToCsv, serializeQuestionsToJson, BlueprintSectionDef, calculateSectionOverlap(), CandidateQuestionDef, formatSetIdentifier(), LETTERS (+9 more)

### Community 68 - "roomEdit.ts"
Cohesion: 0.08
Nodes (51): RowMenu(), ExamChoice, Drag, OUTLINE, RoomCanvas(), RoomCanvasProps, SeatLook, addFreeTable() (+43 more)

### Community 69 - "PrintableSheet.tsx"
Cohesion: 0.07
Nodes (53): Printables Implementation Plan, Review Focus, Task 1: Sheet registry and option parsing, Task 2: Map data build, Task 4: Verify and commit, ChoiceRow(), GROUP_ICON, NumberField() (+45 more)

### Community 70 - "BlueprintTemplate"
Cohesion: 0.11
Nodes (21): Additional defects found and fixed, Findings, Not done (needs your input before it can be done correctly), Official sources actually read (MPBSE, session 2026-27), Phase 1 Audit: Blueprint, Curriculum and Paper Pipeline, Still open, Template inventory (27 MPBSE + 7 legacy), Update 2: shared marks, components, regeneration (verified against a running server) (+13 more)

### Community 71 - "dto.ts"
Cohesion: 0.07
Nodes (12): @prisma/client, prisma, prisma, prisma, prisma, prisma, prisma, prisma (+4 more)

### Community 72 - "admit-cards/page.tsx"
Cohesion: 0.09
Nodes (42): Task 6: Exams list and date-sheet builder, Review Focus, Task 3: Minimal `.xlsx` first-sheet reader, Task 4: Student rows from the class workbook, Task 5: Exam rows, class match and cut-stack order, Task 6: Pre-print checks and photo lookup, Task 7: Admit Cards page (upload, checks, preview, print), Task 8: Whole-feature verification (+34 more)

### Community 73 - "PreviewBox"
Cohesion: 0.08
Nodes (82): Task 4: Rebuild letter & number editors on the kit, Task 5: Rebuild picture & drawing editors on the kit, 2. Shared editor kit (`src/lib/kindergarten/editor-kit/`), Editor (inspector panel), AnswerLinesEditor(), ArrangeEditor(), CircleNumberEditor(), CircleTargetEditor() (+74 more)

### Community 74 - "sectionTypes.ts"
Cohesion: 0.08
Nodes (40): apply, blueprints(), main(), prisma, questions(), BackfillSection, widenedAllowedTypes(), english() (+32 more)

### Community 75 - "worksheetPack.ts"
Cohesion: 0.07
Nodes (53): Review Focus, Task 1: Column split and row model, Task 2: The packer, Task 4: Print draws half-width runs as balanced columns, Task 5: Measure and pack in the print preview, Task 6: Studio switch, studio columns, and the Arrange-to-fit button, Task 7: Browser verification, Task 3: Packing on the per-item model (+45 more)

### Community 76 - "TableModal"
Cohesion: 0.15
Nodes (15): Task 5: Panel in `QuestionForm` and "Save anyway?", MathCategory, MathSnippet, MathToolbar(), SNIPPETS, TableModal(), handleAddCol(), handleAddRow() (+7 more)

### Community 77 - "MathRichEditor"
Cohesion: 0.16
Nodes (22): mathlive, installKeyboardCloseButton(), loadMathlive(), MathfieldCtor, MathRichEditor(), buildNodes(), createMath(), createTable() (+14 more)

### Community 78 - "e2e-school.mjs"
Cohesion: 0.36
Nodes (10): aiChecks(), call(), canon(), data, failures, makeQuestion(), norm(), runTemplate() (+2 more)

### Community 79 - "customActivity.ts"
Cohesion: 0.14
Nodes (24): Task 3: Custom activity shapes (pure), CellEditor(), CustomActivityEditor(), RULING_OPTS, SIZE_OPTS, render(), BLOCK_KINDS, BLOCK_LABEL (+16 more)

### Community 80 - "Nursery–KG Worksheet Studio — design"
Cohesion: 0.12
Nodes (16): 1. Studio layout (`/worksheets/[id]`), 3. Number grid — top to bottom, Answers to builder questions, Approaches considered, Calls made (not asked), Constraints, Design, Goals (phase 1) (+8 more)

### Community 81 - "schoolPatterns.ts"
Cohesion: 0.09
Nodes (21): boardSectionHeading(), BoardSectionLang, Group, isSingleObjectiveGroup(), OBJECTIVE_NAME, QUESTION_PREFIXES, regroupObjectiveSections(), SECTION_LETTERS (+13 more)

### Community 82 - "papers/page.tsx"
Cohesion: 0.04
Nodes (83): Review Focus, Task 2: Pure rules, Task 4: Exams page — make current, clear, tick box, Task 5: Blueprints and Papers default to the active exam, Task 6: New-paper picker — only the active exam, copy across, Task 7: Full check, nextConfig, next (+75 more)

### Community 83 - "ref_node_fs"
Cohesion: 0.16
Nodes (9): prisma, UPLOAD_DIR, GET, TYPE_BY_EXT, EXT_BY_TYPE, POST, MIME_BY_EXT, UPLOAD_DIR (+1 more)

### Community 84 - "e2e-live-generation.mjs"
Cohesion: 0.22
Nodes (8): call(), chapters, grammarSec, passages, passageSec, perChapter, runSection(), tpl

### Community 85 - "numberGrid.tsx"
Cohesion: 0.15
Nodes (27): Task 1: Number grid fills down columns, vitest, BLANK_OPTIONS, BLANK_PREVIEW, MiniGrid(), numberGridDefaultConfig(), NumberGridEditor(), NumberGridPanel() (+19 more)

### Community 86 - "paperAutogen.ts"
Cohesion: 0.08
Nodes (36): Round 2 — "Unseen passage in a long-answer section" and a full workflow sweep (not committed yet), POST, GET, GET, generated, generateMock, legacyMock, sectionMock (+28 more)

### Community 87 - "reset-content.mjs"
Cohesion: 0.29
Nodes (7): CLASSES, main(), prisma, SECONDARY, SENIOR, sqliteFile(), TABLES

### Community 88 - "KG worksheets: always two pages, one even size, tidier activities and header — design"
Cohesion: 0.07
Nodes (33): Global Constraints, KG Smart Fit, Widths and Several Figures — Implementation Plan, Review Focus, Task 1: `minScale` on plugins, Task 2: Per-item zoom in worksheet print, header unzoomed, Task 4: Studio page meter, Task 5: Width override, Task 7: Several figures in the chain (+25 more)

### Community 89 - "ai-paper-review.mjs"
Cohesion: 0.29
Nodes (5): [base = "http://localhost:3100", filter = "", out = "paper.txt"], bp, issues, lines, log

### Community 90 - "seed-vs-scheme.test.ts"
Cohesion: 0.38
Nodes (5): active(), byUnit(), canon(), REQUIRED, seeds

### Community 91 - "exams/types.ts"
Cohesion: 0.08
Nodes (50): File Structure, Task 7: Calendar and day panel, Ambiguous, Candidate, CellPicker(), DateInput(), DateSheetBuilder(), DOT (+42 more)

### Community 92 - "e2e-blueprint.mjs"
Cohesion: 0.40
Nodes (4): call(), components, item, mk()

### Community 93 - "Gemini API keys and rate limits"
Cohesion: 0.50
Nodes (3): Gemini API keys and rate limits, Things to know, What the app does

### Community 95 - "subpartsTotalMarks"
Cohesion: 0.52
Nodes (5): validateChoiceParity(), selectVariantCandidates(), parseSubparts(), SubPart, subpartsTotalMarks()

### Community 96 - "library.ts"
Cohesion: 0.20
Nodes (10): ActivityLibrary(), readShowAll(), subscribe(), CATEGORY_LABEL, CATEGORY_ORDER, LibraryGroup, libraryGroups(), subjectCategory() (+2 more)

### Community 97 - "SeatEditor.tsx"
Cohesion: 0.12
Nodes (29): Task 13: Visual seat editor, classCounts(), ownerOfRoll(), ChecksPanel(), Ghost, key(), Pop, Press (+21 more)

### Community 98 - "formatDMY"
Cohesion: 0.13
Nodes (21): Phase 1 — Exams, date sheet, calendar, print tracking, Task 1: Data model and removal of the old Exam Cell, Task 2: Date helpers and class labels, Task 3: Slot status and rollups, Task 4: Grid rules, paper matching and copy layout, Task 5: Server layer and API routes, Task 8: Printable date sheet and signature, Task 9: Ask after printing (+13 more)

### Community 99 - "parseMatchColumnPairs"
Cohesion: 0.10
Nodes (36): Task 1: Match parser treats an instruction naming both columns as instruction, C. Match parser fix (`src/lib/constants.ts`), Root cause of the match bug (verified by reading the code), docx, cleanMatchItem(), extractColumnIIItems(), extractColumnIItems(), extractMatchPairsFromExplanation() (+28 more)

### Community 100 - "manualServer.ts"
Cohesion: 0.09
Nodes (37): GET, managers, POST, DELETE, GET, managers, PUT, blankLine() (+29 more)

### Community 101 - "studio.test.ts"
Cohesion: 0.16
Nodes (29): Figure Studio Enhancements Implementation Plan, Global Constraints, Review Focus, Self-Review, Task 1: Schema & Custom Fraction Shading (`types.ts`, `fractions.ts`, `render.ts`, `FigureInspectors.tsx`), Task 2: Grouping & Marquee Selection Helpers (`geometry.ts`, `studio.test.ts`), Task 3: Proportional Group Scaling & Object Key-Point Snapping (`geometry.ts`, `studio.test.ts`), Task 4: Wire Grouping, Marquee, Group Resize, Snapping, and Copy PNG into UI (`ObjectInspectors.tsx`, `FigureStudio.tsx`) (+21 more)

### Community 102 - "external-type-formats.test.ts"
Cohesion: 0.20
Nodes (14): roundTrip(), stringValues(), TYPES, activityFormat(), AR_OPTIONS, base(), CLIPART_IDS, columnNames() (+6 more)

### Community 103 - "worksheet.ts"
Cohesion: 0.13
Nodes (25): Task 3: `autoArrange` field and bulk reorder API, Phase 2 — power editing (built 2026-11-27), DELETE, patchSchema, PUT, addSchema, POST, PUT (+17 more)

### Community 105 - "QuestionDto"
Cohesion: 0.09
Nodes (43): Task 4: Client cache, matching hook and usage tags, 4. The panel in `QuestionForm`, M3 (Question Exhaustion Tagging), submit(), CATEGORY_STYLES, CompactExamTagInfo, CurrentPaperContext, ExamCategory (+35 more)

### Community 106 - "countItems.tsx"
Cohesion: 0.06
Nodes (81): Global Constraints, KG Editing Redesign Implementation Plan, Review Focus, Task 10: Browser check, Task 1: Edit-on-page toolkit and panel controls, Task 2: Studio wiring, Tasks 5–9: First-wave built-in activities, Custom activity, rebuilt (+73 more)

### Community 107 - "BookFigureModal.tsx"
Cohesion: 0.10
Nodes (26): Book Figure Capture & Cleanup Implementation Plan, Global Constraints, Review Focus, Task 2: Pure Canvas Book-Scan Filter & Sizing Utilities, Task 3: Install `qrcode` & Build Mobile Capture Page (`/capture/[token]`), Task 4: Build `BookFigureModal` (4 Inputs + Crop, Rotate, Whiteout Brush & Book Scan Filter), Task 5: Integrate `BookFigureModal` into `QuestionForm.tsx`, BookFigureModal() (+18 more)

### Community 108 - "FourLineGuide.tsx"
Cohesion: 0.23
Nodes (15): BoxRows(), DEVA, FourLineGuide(), FourLineGuideProps, isDevanagari(), LATIN, Letters(), practiceRowCount() (+7 more)

### Community 109 - "react"
Cohesion: 0.03
Nodes (99): lucide-react, react, AUTOSAVE_REQUIRED, Bar(), MultiSetGeneratorModal(), PaperBuilderPage(), call(), handleAutofill() (+91 more)

### Community 110 - "AppShell.tsx"
Cohesion: 0.12
Nodes (23): Current Exam Switcher Implementation Plan, Global Constraints, Task 3: Client provider + switcher in the app shell, Left to the builder, AppLayout(), AcademicSessionSelector(), handleAddCustom(), handleSelectSession() (+15 more)

### Community 111 - "drawForNumber.tsx"
Cohesion: 0.20
Nodes (18): Task 6: Draw what's named (#5), html(), allNumbers(), autoInstruction(), autoInstructionFor(), drawBoxSize(), DrawForNumberBody(), DrawForNumberConfig (+10 more)

### Community 112 - "blueprints.ts"
Cohesion: 0.15
Nodes (20): server-only, adaptRequestSchema, POST, GET, auditContext, ENTITY_BY_SEGMENT, adaptCustomSchoolBlueprint(), BlueprintInput (+12 more)

### Community 113 - "sequenceChain.tsx"
Cohesion: 0.13
Nodes (32): Task 9: Chain, ranges and rows of ten (#6), Task 6: Smarter Auto half-width rules, applyChainRange(), BalloonsFigure(), chainFromRange(), chunks(), Entry, evenRows() (+24 more)

### Community 114 - "answerPositions.ts"
Cohesion: 0.14
Nodes (25): formatMatchKey(), MatchChange, matchHasOppositePair(), mcqAnswerIndex(), mcqCanMove(), McqChange, McqUnit, parseMatchKey() (+17 more)

### Community 115 - "sync.ts"
Cohesion: 0.19
Nodes (10): Exam Manager Implementation Plan, Global Constraints, Phase 2 — Setup flow and date sync, Review Focus, Task 11: Setup checklist — blueprints and drafts, Task 12: End-to-end test, cellDuration(), paperSyncFields() (+2 more)

### Community 116 - "questionTagging.ts"
Cohesion: 0.11
Nodes (22): chapters, assignChapters(), normaliseAnswer(), PastedQuestion, splitInline(), splitPastedQuestions(), buildIndex(), ChapterBank (+14 more)

### Community 117 - "custom.tsx"
Cohesion: 0.15
Nodes (21): Task 14: ACTIVITY block, printing, editing on the page, panel and picker, ANSWER_SPACES, AnswerSpaceChips(), Block(), CustomActivityBody(), CustomActivityPrint(), EmbeddedActivity(), KeyText() (+13 more)

### Community 118 - "registry.ts"
Cohesion: 0.05
Nodes (65): Goals, editOnPageValue(), plugin, hindiFirstLetterDefaultConfig(), hindiFirstLetterPlugin, ADD_MATRA_DEFAULT, addMatraInstruction(), AddMatraWords() (+57 more)

### Community 119 - "QuestionPicker.tsx"
Cohesion: 0.12
Nodes (33): handleBulkUpdateDifficulty(), PaperQuestionEditModal(), save(), QuestionPicker(), add(), handleAcceptAiQuestion(), handleEditAiQuestion(), AiQuestionInput (+25 more)

### Community 120 - "answerKeyFill.ts"
Cohesion: 0.19
Nodes (21): answerFields, POST, bank(), AnswerNeed, AnswerSource, blank(), FillFailure, fillMissingAnswers() (+13 more)

### Community 121 - "sanskrit-academic-quality.test.ts"
Cohesion: 0.11
Nodes (16): boardPaper, OBJECTIVE_IDS, OBJECTIVE_IDS, printed(), evaluateSanskritCompetencyCoverage(), SANSKRIT_COMPETENCY_TAXONOMY, RAW_OFFICIAL_2026_ITEMS, RAW_SANSKRIT_ITEMS (+8 more)

### Community 122 - "class-assignment-rbac.test.ts"
Cohesion: 0.06
Nodes (50): blueprintListInclude, GET, GET, GET, GET, POST, GET, GET (+42 more)

### Community 123 - "curriculumContract.ts"
Cohesion: 0.05
Nodes (60): Audit: AI generation failures and paper-builder gaps (2026-11-05), Part 2 — Paper builder: OR question cannot be modified, Part 3 — AI single-question Replace / Change OR does not follow the full-generation standard, Part 4 — Full "Generate with AI" run on the audit paper, derangeMatchColumnPairs(), MatchColumnPair, buildAndValidateGenerationContract(), CBSE_SECONDARY_CODES (+52 more)

### Community 124 - "setup/page.tsx"
Cohesion: 0.17
Nodes (19): remove(), BlueprintSetupPage(), apply(), Choice, ImpactLine(), minutesLabel(), patternLabel(), ResultView() (+11 more)

### Community 125 - "useWorksheet"
Cohesion: 0.07
Nodes (42): 1. The layout model: rows of full or two-column blocks, 2. The packer: choosing the order, 3. When packing runs and how the order is saved, 4. Shrinking, 5. The "Arrange automatically" switch, 6. Numbers, Anti-goals (would make it a failure even if it "works"), Approaches considered (+34 more)

### Community 126 - "circleNumber.tsx"
Cohesion: 0.06
Nodes (47): Task 3: Row numbers, askOf(), CircleAsk, CircleMode, CircleNumberBody(), CircleNumberConfig, circleNumberDefaultConfig(), CircleNumberPanel() (+39 more)

### Community 127 - "captureSessions.ts"
Cohesion: 0.28
Nodes (16): POST, ALLOWED_TYPES, GET, POST, binPath(), consumeCaptureSessionImage(), createCaptureSession(), deleteSessionFiles() (+8 more)

### Community 128 - "PaperImportModal"
Cohesion: 0.15
Nodes (8): Task 6: Auto-draw after import, PaperImportModal(), handleImport(), startAutoDraw(), writeAnswerKey(), items, AutoDrawDeps, autoDrawFigures()

### Community 129 - "External paper prompt: per-type formats, match fix, figures — design"
Cohesion: 0.14
Nodes (13): Anti-goals, Approaches considered, B. Prompt changes (`externalPaperPrompt.ts`), Constraints, Design, E. Auto-draw (approach 3), External paper prompt: per-type formats, match fix, figures — design, F. "Figure needed" in the workbench (+5 more)

### Community 130 - "ActivityInspector.tsx"
Cohesion: 0.27
Nodes (9): ActivityInspector(), currentWidth(), WIDTH_OPTIONS, withWidth(), base, findWidthChipsProps(), makeProps(), render() (+1 more)

### Community 131 - "students.ts"
Cohesion: 0.17
Nodes (15): fflate, formatDob(), norm(), pad2(), parseStudents(), photoKeys(), H, text() (+7 more)

### Community 132 - "figureGraph.ts"
Cohesion: 0.22
Nodes (16): check(), vt, Box, boxesOverlap(), fmt(), GraphPoint, GraphSeries, GraphSpec (+8 more)

### Community 133 - "precisionChecks.ts"
Cohesion: 0.27
Nodes (10): codes(), contentWords(), fillBlankGiveaway(), molecularMassOfIonic(), plainChem(), PrecisionCheckInput, PrecisionIssue, precisionIssues() (+2 more)

### Community 134 - "dto.ts"
Cohesion: 0.19
Nodes (19): DEFAULT_MARKS_STYLE, DEFAULT_NUMBERING_STYLE, DEFAULT_PRINT_DENSITY, MARKS_STYLES, NUMBERING_STYLES, PRINT_DENSITIES, BlueprintDto, PaperDto (+11 more)

### Community 135 - "Book Figure Capture & Cleanup — Design Doc"
Cohesion: 0.12
Nodes (16): 1. Intent & Why, 2. Goals, Non-Goals & Anti-Goals, 3. Constraints, 4. Approaches Considered, 5.1 Integration in `QuestionForm.tsx`, 5.2 `BookFigureModal` (Two-Stage Modal), 5.3 Phone Capture Route & Session API, 5.4 Decisions Made (Defaults) (+8 more)

### Community 136 - "papers/import/route.ts"
Cohesion: 0.24
Nodes (19): POST, POST, figureBriefScene(), blueprint, chapters, matchQuestion(), mcqs, paper() (+11 more)

### Community 137 - "downscaleToJpeg"
Cohesion: 0.50
Nodes (3): downscaleToJpeg(), MobileCapturePage(), handleFile()

### Community 138 - "arrangeOrder.tsx"
Cohesion: 0.06
Nodes (42): ArrangeBody(), ArrangeMode, ArrangeOrderConfig, arrangeOrderDefaultConfig(), arrangeOrderPlugin, ArrangePrint(), ArrangeRow, hindiUnjumblePlugin (+34 more)

### Community 139 - "Similar-question check while writing — design"
Cohesion: 0.12
Nodes (16): 1. Shared similarity helper — `src/lib/questionSimilarity.ts`, 2. Lean text list — new `GET /api/questions/texts?bookId=…`, 3. Details for the top matches — `ids=` on the existing `GET /api/questions`, 5. Wiring in `QuestionPicker`, 6. "Save anyway?", 7. Question Bank page, Anti-goals (would make this a failure even if it works), Approaches considered (+8 more)

### Community 140 - "Custom KG worksheet activities — design"
Cohesion: 0.13
Nodes (14): Anti-goals, Approaches considered, Cells and repetition, Config shape, Custom KG worksheet activities — design, Decisions after review (author's calls — check these), Goals, Left to the builder (+6 more)

### Community 141 - "localization/index.ts"
Cohesion: 0.13
Nodes (21): BILINGUAL_DICTIONARY, DEVANAGARI_LETTERS, ENGLISH_DICTIONARY, ENGLISH_SECTION_TYPE_MAP, HINDI_DICTIONARY, LOCALES, localizeSectionInstruction(), localizeSectionTitle() (+13 more)

### Community 142 - "ActivityFrame"
Cohesion: 0.05
Nodes (55): Review Focus, Task 2: Library filtering logic, Task 3: Shared editor kit, Task 6: Studio layout, Task 7: End-to-end check, Task 2: Print body and plugin registration, Global Constraints, KG New Activities and Composable Custom — Implementation Plan (+47 more)

### Community 143 - "normalizeCustomConfig"
Cohesion: 0.19
Nodes (18): Custom KG Activity Implementation Plan, Global Constraints, Review Focus, Task 1: Config model and pure helpers, Task 3: Editor, Task 4: Library storage and API, Task 5: Studio wiring, Task 6: End-to-end check in the browser (+10 more)

### Community 144 - "backup.mjs"
Cohesion: 0.14
Nodes (11): BACKUP_DIR, includeEnv, KEEP, main(), ROOT, sqliteFile(), apply, m (+3 more)

### Community 145 - "FigureStudio.tsx"
Cohesion: 0.09
Nodes (31): AlignMode, ActiveHandle, CURSOR_CROSS, CURSOR_ERASER, CURSOR_TEXT, Glyph(), GroupId, hasBoxFields() (+23 more)

### Community 146 - "Design (approach C)"
Cohesion: 0.15
Nodes (12): Approaches considered, Blueprint editor, Board-style sections and question numbering, Calls made while writing this (correct any), Design (approach C), Existing data, Goals / non-goals / anti-goals, Numbering (+4 more)

### Community 147 - "KG worksheets: smart 2-page fit, side-by-side widths, several cones — design"
Cohesion: 0.14
Nodes (13): 2. Widths, 3. Several figures (chain), Anti-goals, Approaches considered, Calls made during the builder check (correct any), Constraints, Goals, KG worksheets: smart 2-page fit, side-by-side widths, several cones — design (+5 more)

### Community 148 - "Exam Manager — Design"
Cohesion: 0.15
Nodes (12): Anti-goals (failure even if it works), Approaches considered, Behaviour details decided, Constraints, Data model (chosen shape; field details are the builder's), Exam Manager — Design, Goals, Left to the builder (+4 more)

### Community 149 - "Exam Seating Arrangement Builder — Design"
Cohesion: 0.10
Nodes (20): 1. Enrolment, 2. Rooms (per exam), 3. Arrangements (sitting groups), 4. Generator options (per revision), 5. Revisions, 6. Visual editor, 7. Checks (blocking before print), 8. Prints (+12 more)

### Community 150 - "KG worksheet editing redesign — design"
Cohesion: 0.18
Nodes (10): Anti-goals, Approaches considered, Constraints, Decisions after review (author's calls — check these), Decisions taken with the user, Goals, KG worksheet editing redesign — design, Left to the builder (+2 more)

### Community 151 - "KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design"
Cohesion: 0.18
Nodes (10): Anti-goals, Approaches considered, Calls made during the builder check (correct any), Constraints, Goals, KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design, Left to the builder, Non-goals (+2 more)

### Community 152 - "Prompt: convert a Word question paper into the app's import JSON"
Cohesion: 0.22
Nodes (8): Every question object, Figures, diagrams, graphs, maps, Final check before replying, Kindergarten / nursery papers only (picture activities), OR / internal choice (अथवा), Prompt: convert a Word question paper into the app's import JSON, Question types — pick exactly one of these for "type", Reply format

### Community 153 - "parallel-sets/route.ts"
Cohesion: 0.23
Nodes (17): POST, duplicateSetSchema, POST, parallelSetsSchema, POST, permuteMcqOptions(), assertCanCopyPaper(), isVariantCopy() (+9 more)

### Community 154 - "Admit Card Builder — Design"
Cohesion: 0.10
Nodes (19): Addendum (2026-12-04, after the first real print): restyle + choose cards, Admit Card Builder — Design, Anti-goals (failure even if it "works"), Approaches considered, Constraints, Cut-stack order, Decisions from the builder check (designer's calls), Decisions from the user after the builder check (+11 more)

### Community 155 - "Question types in the 2025-26 annual papers (Nursery, KG I, KG II)"
Cohesion: 0.25
Nodes (7): Built, English, Hindi, Maths, Missing types, grouped into what could be built, Paper layout (all nine papers), Question types in the 2025-26 annual papers (Nursery, KG I, KG II)

### Community 156 - "Printables page — design"
Cohesion: 0.29
Nodes (6): Approaches considered, Decisions, Goals / non-goals, Intent, Left to the builder, Printables page — design

### Community 157 - "parseKindergartenConfig"
Cohesion: 0.17
Nodes (15): Task 13: ACTIVITY block, the model, Testing, Constraints, Part 3: Activities as blocks in the custom maker, load(), clamp(), isEmbeddableType(), isPlainObject() (+7 more)

### Community 158 - "Classes 1–4 Blueprint Preset & Half-Mark Support — Design"
Cohesion: 0.40
Nodes (4): Approaches Considered, Classes 1–4 Blueprint Preset & Half-Mark Support — Design, Goals & Non-Goals, Intent & Why

### Community 159 - "answerKeyStatus.ts"
Cohesion: 0.23
Nodes (10): AnswerKeyRow, answerKeyRows(), AnswerStatus, countLeaves(), paperPositionReport(), paperPositionUnits(), preview(), questionAnswerStatus() (+2 more)

### Community 160 - "blueprintPdfExport.ts"
Cohesion: 0.18
Nodes (15): html-to-image, capture(), ClassSheets, download(), downloadClassPdfs(), jpegBytes(), safeFileName(), sheetPages() (+7 more)

### Community 161 - "Review Focus"
Cohesion: 0.22
Nodes (9): Custom Activity: More Item Shapes Implementation Plan, Global Constraints, Review Focus, Task 1: Picture copies and big box, Task 3: Grouped shape panel, Task 4: Browser check, onChange(), big() (+1 more)

### Community 163 - "countMatch.tsx"
Cohesion: 0.16
Nodes (18): Task 10: New activity, match pictures with their count (#1), KINDERGARTEN_QUESTION_TYPES, answerOrder(), answerText(), clampCount(), clusterColumns(), CountMatchBody(), CountMatchConfig (+10 more)

### Community 164 - "pngMeta.ts"
Cohesion: 0.29
Nodes (8): crc32(), crcTable, embedSceneInPng(), extractSceneFromPng(), isPng(), makeTextChunk(), PNG_KEYWORD, PNG_SIG

### Community 165 - "resolvePaperExamType"
Cohesion: 0.12
Nodes (15): Anti-goals, Approaches considered, Behaviour, Blueprints page, Claude's calls (correct if wrong), Current exam switcher — design, Decided by the user, Goals (+7 more)

### Community 166 - "junior-language-pattern.test.ts"
Cohesion: 0.10
Nodes (31): applySchoolPattern(), autoDistributeMarks(), startBlank(), book(), exam, presets, chapterRole, distributeMarksByRole() (+23 more)

### Community 167 - "pictureLibrary.ts"
Cohesion: 0.18
Nodes (19): DELETE, find(), PATCH, GET, POST, Row, toDto(), labelPictureWithAi() (+11 more)

### Community 168 - "build-printable-maps.mjs"
Cohesion: 0.22
Nodes (7): countries, out, outline, q(), rivers, states, src()

### Community 169 - "api.test.ts"
Cohesion: 0.09
Nodes (23): Task 1: Current-exam setting — server + API, POST, POST, schema, GET, GET, GET, managers (+15 more)

### Community 170 - "curriculumData.ts"
Cohesion: 0.14
Nodes (21): ChapterSpec, CLASSES_DATA, SOURCE_DOCS_DATA, STREAMS_CONFIG, SUBJECTS_SEED, SubjectSpec, TextbookSpec, ENGLISH_BY_HINDI (+13 more)

### Community 171 - "typeSwitch.ts"
Cohesion: 0.24
Nodes (15): changeType(), templatesFor(), isKindergartenType(), ASSERTION_REASON_TEXT_TEMPLATE, DEFAULT_ASSERTION_OPTIONS_EN, DEFAULT_ASSERTION_OPTIONS_HI, freshOptionsFor(), getDefaultSubpartsForType() (+7 more)

### Community 172 - "FigureButton.tsx"
Cohesion: 0.67
Nodes (4): FigureButton(), FigureStudio, finishFigure(), saveFigure()

### Community 173 - "figureBrief.ts"
Cohesion: 0.42
Nodes (7): BriefScene, canAttachAutoDrawn(), FigureBrief, figureSceneForEdit(), parseFigureBrief(), readBrief(), sceneAfterImageChange()

### Community 174 - "sectionPools.ts"
Cohesion: 0.33
Nodes (6): sections, poolable(), POOLABLE_TYPES, poolOf(), PoolSection, rebalanceProblem()

### Community 175 - "EnrolmentTable.tsx"
Cohesion: 0.24
Nodes (15): Task 10: Seating page and enrolment tab, checkEnrolment(), EnrolCheck, EnrolRow, esc(), mentions(), parseRollList(), rangeToRow() (+7 more)

### Community 176 - "Manual seating sheets — design"
Cohesion: 0.18
Nodes (10): Anti-goals, Approaches considered, Checks, Goals, How it is built, Left to the builder, Manual seating sheets — design, Non-goals (+2 more)

### Community 177 - "fix-junior-grammar-units.mjs"
Cohesion: 0.18
Nodes (8): apply, ENGLISH_GRAMMAR, ENGLISH_WRITING, HINDI_GRAMMAR, HINDI_WRITING, OLD, prisma, TARGET

### Community 178 - "officialChapterMarks.ts"
Cohesion: 0.24
Nodes (8): handleLoadOfficialTemplate(), official, BookChapterLite, matchOfficialChapterMarks(), norm(), OfficialChapterLite, OfficialMarksResult, OfficialTextbookLite

### Community 179 - "Review Focus"
Cohesion: 0.22
Nodes (8): Board-style Sections and Numbering Implementation Plan, Global Constraints, Review Focus, Task 1: `questionTitle` on blueprint rows, end to end, Task 4: Retire SECTION_RELATIVE numbering, Task 5: Question title in the blueprint editor, Task 6: Regroup the built-in templates, Task 7: Cross-surface check

### Community 180 - "QuestionDto"
Cohesion: 0.10
Nodes (20): External Prompt Formats, Match Fix & Figures Implementation Plan, File Structure, Global Constraints, Review Focus, Task 5: Store the figure brief, expose it, keep it in sync on PATCH, Task 7: "Figure needed" and "Auto-drawn" in the workbench, Global Constraints, Review Focus (+12 more)

### Community 181 - "Seating UX redesign: step-by-step arrangement wizard and one-canvas room builder"
Cohesion: 0.22
Nodes (8): Left to the builder, List view (tab landing), Part A — Arrangements tab becomes a guided wizard, Part B — Rooms tab: one canvas, no modes, Part C — seat labels tell classes apart, Seating UX redesign: step-by-step arrangement wizard and one-canvas room builder, Why, Wizard (one plan at a time, full width, "Back to all seating plans" link)

### Community 182 - "KG: match matras to words, and Figure Studio in custom activities — design"
Cohesion: 0.29
Nodes (6): Anti-goals, Approaches, KG: match matras to words, and Figure Studio in custom activities — design, Left to the builder, Non-goals, Why

### Community 183 - "KG Matra Match + Figure Studio Block Implementation Plan"
Cohesion: 0.40
Nodes (4): Global Constraints, KG Matra Match + Figure Studio Block Implementation Plan, Review Focus, Task 1: Matra helpers

### Community 184 - "Shared types (`src/lib/seating/types.ts`, created in Task 1)"
Cohesion: 0.17
Nodes (11): Exam Seating Arrangement Builder Implementation Plan, File Structure, Global Constraints, Review Focus, Shared types (`src/lib/seating/types.ts`, created in Task 1), Task 15: Final verification, Task 1: Rolls and enrolment, Task 2: Room geometry (+3 more)

### Community 185 - "buildBlocks"
Cohesion: 0.12
Nodes (19): buildBlocks(), DrawingArea(), GroupedItemBody(), halfRunRender(), AnswerSpace(), DEVANAGARI_OPTION_LETTERS, groupedItemPrintsOptions(), isShortStemPart() (+11 more)

## Knowledge Gaps
- **10 isolated node(s):** `@tailwindcss/turbopack`, `@types/katex`, `@types/node`, `@types/qrcode`, `@types/react` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1671 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `numberGrid.tsx` to `index.tsx`, `blueprintImport.ts`, `client.ts`, `verify-key/route.ts`, `package.json`, `classes/route.ts`, `subjectBooks.ts`, `syllabusImport.ts`, `HttpError`, `layout.ts`, `seating/types.ts`, `blueprint.ts`, `diagram-search.ts`, `AICoverageModal.tsx`, `arrangements.ts`, `security-super-admin.test.ts`, `batchQuestionIo.ts`, `questionValidator.ts`, `blueprintSetup.ts`, `seating/server.ts`, `paperDocx.ts`, `compare.tsx`, `papers.ts`, `ActivityFrame`, `paperImport.ts`, `schemas.ts`, `recordAudit`, `audit-paper/route.ts`, `constants.ts`, `quota-or-choice-regression.test.ts`, `textMatch.tsx`, `internalChoiceRules.ts`, `QuestionView.tsx`, `generatePaperSectionWithGemini`, `geminiPool.ts`, `presets.ts`, `subpartExtractor.ts`, `gemini.ts`, `getKindergartenActivity`, `[arrangementId]/page.tsx`, `officialTemplates.ts`, `PaperSheets.tsx`, `multiset.ts`, `roomEdit.ts`, `PrintableSheet.tsx`, `BlueprintTemplate`, `admit-cards/page.tsx`, `PreviewBox`, `sectionTypes.ts`, `worksheetPack.ts`, `TableModal`, `customActivity.ts`, `schoolPatterns.ts`, `papers/page.tsx`, `ref_node_fs`, `paperAutogen.ts`, `seed-vs-scheme.test.ts`, `exams/types.ts`, `subpartsTotalMarks`, `library.ts`, `SeatEditor.tsx`, `formatDMY`, `parseMatchColumnPairs`, `manualServer.ts`, `studio.test.ts`, `external-type-formats.test.ts`, `worksheet.ts`, `QuestionDto`, `countItems.tsx`, `BookFigureModal.tsx`, `react`, `drawForNumber.tsx`, `blueprints.ts`, `sequenceChain.tsx`, `answerPositions.ts`, `sync.ts`, `questionTagging.ts`, `custom.tsx`, `registry.ts`, `QuestionPicker.tsx`, `answerKeyFill.ts`, `sanskrit-academic-quality.test.ts`, `class-assignment-rbac.test.ts`, `curriculumContract.ts`, `useWorksheet`, `circleNumber.tsx`, `captureSessions.ts`, `PaperImportModal`, `ActivityInspector.tsx`, `students.ts`, `figureGraph.ts`, `dto.ts`, `papers/import/route.ts`, `arrangeOrder.tsx`, `localization/index.ts`, `ActivityFrame`, `normalizeCustomConfig`, `answerKeyStatus.ts`, `blueprintPdfExport.ts`, `countMatch.tsx`, `junior-language-pattern.test.ts`, `pictureLibrary.ts`, `api.test.ts`, `curriculumData.ts`, `typeSwitch.ts`, `FigureButton.tsx`, `figureBrief.ts`, `sectionPools.ts`, `officialChapterMarks.ts`, `QuestionDto`, `buildBlocks`?**
  _High betweenness centrality (0.210) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `HttpError` (e.g. with `Task 1: Capture Session Store & API Routes` and `Task 4: Library storage and API`) actually correct?**
  _`HttpError` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@tailwindcss/turbopack`, `@types/katex`, `@types/node` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.063568010936432 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `index.tsx`, `FigureInspectors.tsx`, `blueprintImport.ts`, `client.ts`, `ActivityInspector.tsx`, `package.json`, `classes/route.ts`, `arrangeOrder.tsx`, `presets/page.tsx`, `ActivityFrame`, `AICoverageModal.tsx`, `FigureStudio.tsx`, `arrangements.ts`, `lib/types.ts`, `api`, `countMatch.tsx`, `compare.tsx`, `ActivityFrame`, `BlueprintTemplate`, `FigureButton.tsx`, `QuestionForm.tsx`, `EnrolmentTable.tsx`, `constants.ts`, `QuestionDto`, `textMatch.tsx`, `buildBlocks`, `generatePaperSectionWithGemini`, `getKindergartenActivity`, `[arrangementId]/page.tsx`, `PaperSheets.tsx`, `roomEdit.ts`, `PrintableSheet.tsx`, `admit-cards/page.tsx`, `PreviewBox`, `worksheetPack.ts`, `TableModal`, `MathRichEditor`, `customActivity.ts`, `papers/page.tsx`, `numberGrid.tsx`, `paperAutogen.ts`, `exams/types.ts`, `SeatEditor.tsx`, `manualServer.ts`, `QuestionDto`, `countItems.tsx`, `BookFigureModal.tsx`, `FourLineGuide.tsx`, `AppShell.tsx`, `drawForNumber.tsx`, `sequenceChain.tsx`, `custom.tsx`, `registry.ts`, `QuestionPicker.tsx`, `sanskrit-academic-quality.test.ts`, `setup/page.tsx`, `circleNumber.tsx`?**
  _High betweenness centrality (0.130) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `api()` (e.g. with `Task 4: Client cache, matching hook and usage tags` and `Task 10: Seating page and enrolment tab`) actually correct?**
  _`api()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `FigureInspectors.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09022556390977443 - nodes in this community are weakly interconnected._