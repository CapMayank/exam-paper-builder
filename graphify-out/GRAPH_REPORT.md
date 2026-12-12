# Graph Report - exam-paper-builder  (2026-12-12)

## Corpus Check
- 941 files · ~1,183,362 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 3, .prisma 1, .ico 1)

## Summary
- 6200 nodes · 22139 edges · 186 communities (179 shown, 7 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 1012 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5de94380`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.tsx
- FigureInspectors.tsx
- blueprintImport.ts
- Spinner
- verify-key/route.ts
- geometry.ts
- package.json
- schoolProfile.ts
- subjectBooks.ts
- syllabusImport.ts
- HttpError
- presets/page.tsx
- time
- layout.ts
- SeatEditor.tsx
- blueprint.ts
- diagram-search.ts
- react
- arrangements.ts
- figure-studio/types.ts
- render.ts
- devDependencies
- class-assignment-rbac.test.ts
- batchQuestionIo.ts
- vitest
- users/page.tsx
- @playwright/test
- blueprintSetup.ts
- seating/server.ts
- compilerOptions
- dependencies
- app/layout.tsx
- prisma.ts
- scripts
- lucide-react
- e2e.mjs
- officialTemplates.ts
- junior-language-pattern.test.ts
- text.ts
- papers.ts
- ActivityFrame
- paperImport.ts
- schemas.ts
- officialMarkingSchemes.ts
- MathParser
- QuestionForm.tsx
- Project: Sarvodaya School Examination Portal — Production Business Logic
- recordAudit
- mpbseStandardEngine.ts
- README.md
- constants.ts
- AGENTS.md
- deploy.sh
- quota-or-choice-regression.test.ts
- ui.tsx
- internalChoiceRules.ts
- QuestionView.tsx
- generatePaperSectionWithGemini
- api
- presets.ts
- subpartExtractor.ts
- gemini.ts
- custom.tsx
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
- DateSheetBuilder.tsx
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
- ExamCalendar.tsx
- e2e-blueprint.mjs
- Gemini API keys and rate limits
- Curriculum and blueprint coverage matrix (MPBSE, session 2026-27)
- lib/types.ts
- library.ts
- generate.ts
- formatDMY
- constants.ts
- manualServer.ts
- studio.test.ts
- external-type-formats.test.ts
- worksheet.ts
- e2e-all-templates.mjs
- QuestionDto
- countItems.tsx
- BookFigureModal.tsx
- FourLineGuide.tsx
- lib/types.ts
- FigureInspectors.tsx
- drawForNumber.tsx
- cleanOptionText
- sequenceChain.tsx
- answerPositions.ts
- sync.ts
- ActivityLibrary.tsx
- questions/page.tsx
- registry.ts
- QuestionPicker.tsx
- answerKeyFill.ts
- englishTitles.ts
- api/questions/route.ts
- SectionAiModal.tsx
- seating/types.ts
- useWorksheet
- circleNumber.tsx
- captureSessions.ts
- PaperImportModal
- External paper prompt: per-type formats, match fix, figures — design
- ActivityInspector.tsx
- students.ts
- figureGraph.ts
- precisionChecks.ts
- print-logistics.ts
- Book Figure Capture & Cleanup — Design Doc
- classes/route.ts
- downscaleToJpeg
- arrangeOrder.tsx
- Similar-question check while writing — design
- Custom KG worksheet activities — design
- detectPaperLanguage
- sentenceBlank.tsx
- normalizeCustomConfig
- backup.mjs
- InsertPanel.tsx
- Board-style sections and question numbering
- KG worksheets: smart 2-page fit, side-by-side widths, several cones — design
- Exam Manager — Design
- Exam Seating Arrangement Builder — Design
- KG worksheet editing redesign — design
- KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design
- Prompt: convert a Word question paper into the app's import JSON
- QuestionUsageHistory.tsx
- Admit Card Builder — Design
- Question types in the 2025-26 annual papers (Nursery, KG I, KG II)
- Printables page — design
- curriculumInit.ts
- Classes 1–4 Blueprint Preset & Half-Mark Support — Design
- test-idempotency.ts
- blueprintPdfExport.ts
- ManualSheetsTab.tsx
- SOURCES.md
- countMatch.tsx
- Worksheet auto-pack: no wasted space, at most one duplex sheet
- resolvePaperExamType
- slotPlan.ts
- pictureLibrary.ts
- exams/types.ts
- currentExam.ts
- curriculumData.ts
- typeSwitch.ts
- FigureButton.tsx
- Review Focus
- mpbse-style-guide.test.ts
- EnrolmentTable.tsx
- Manual seating sheets — design
- fix-junior-grammar-units.mjs
- officialChapterMarks.ts
- Review Focus
- Review Focus
- Seating UX redesign: step-by-step arrangement wizard and one-canvas room builder
- KG: match matras to words, and Figure Studio in custom activities — design
- restore.mjs
- Exam Seating Arrangement Builder Implementation Plan
- drawingPaper.ts

## God Nodes (most connected - your core abstractions)
1. `vitest` - 301 edges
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
Nodes (62): Task 1: Uploaded pictures work in every picture field, Part 1: Picture uploads and a bigger library, Part 2: The nine activities, The design, uploadImage(), CircleTargetPrint(), addCountGroup(), choicesWithCount() (+54 more)

### Community 1 - "FigureInspectors.tsx"
Cohesion: 0.08
Nodes (52): 4. Approaches Considered, AlignTools(), AxesInspector(), CanvasSizeControls(), LABEL, NumInput(), Section(), Seg() (+44 more)

### Community 2 - "blueprintImport.ts"
Cohesion: 0.06
Nodes (63): BlueprintEditor(), addQuestionTypeToGroup(), addSectionGroup(), handleImportedBlueprint(), hasExplicitSlotOverride(), isSlotChoiceRequired(), moveSectionGroup(), parseSlotOverrides() (+55 more)

### Community 3 - "Spinner"
Cohesion: 0.10
Nodes (27): 1. Studio layout (`/worksheets/[id]`), WorksheetPage(), NewWorksheetModal(), create(), Spinner(), DetailsModal(), save(), createHistory() (+19 more)

### Community 4 - "verify-key/route.ts"
Cohesion: 0.18
Nodes (20): KeyDisputesBanner(), acceptChecked(), KEY_CHECK_TYPES, KeyDisagreement, keysAgree(), matchPairs(), mcqLetter(), plainWords() (+12 more)

### Community 5 - "geometry.ts"
Cohesion: 0.06
Nodes (68): AlignMode, alignObjects(), angleLabelPos(), angleLabelText(), ArcGeom, arcPoints(), arcThrough(), axesLayout() (+60 more)

### Community 6 - "package.json"
Cohesion: 0.12
Nodes (15): eslintConfig, name, private, version, eslint, eslint-config-next, prisma, tailwindcss (+7 more)

### Community 7 - "schoolProfile.ts"
Cohesion: 0.16
Nodes (19): readScope(), useViewScope(), ViewScopeBar(), ALIASES, canonicalSubject(), DEFAULT_VIEW_SCOPE, DM, isActiveSubject() (+11 more)

### Community 8 - "subjectBooks.ts"
Cohesion: 0.14
Nodes (22): ALL, curriculum, stamp, ALL_BOOKS_SUFFIX, ConsolidationReport, CurriculumSubjectBooks, Db, ExistingBook (+14 more)

### Community 9 - "syllabusImport.ts"
Cohesion: 0.17
Nodes (26): parseSyllabusWithGemini(), ROLE, getCanonicalSubjectName(), normalizePresetSubject(), ensureLanguageNonChapterUnits(), getLanguageNonChapterUnits(), hasDomainCovered(), isLanguageSubject() (+18 more)

### Community 10 - "HttpError"
Cohesion: 0.04
Nodes (101): Task 1: Capture Session Store & API Routes, Task 1: Current-exam setting — server + API, bcryptjs, server-only, improveSchema, POST, parseBlueprintSchema, POST (+93 more)

### Community 11 - "presets/page.tsx"
Cohesion: 0.11
Nodes (36): blankPreset(), payloadOf(), open(), save(), startNew(), problemsOf(), Status, STATUS_BADGE (+28 more)

### Community 12 - "time"
Cohesion: 0.11
Nodes (25): emit(), layer(), rdp(), simp(), tr(), generate_session_cookie(), run_e2e_tests(), generate_session_cookie() (+17 more)

### Community 13 - "layout.ts"
Cohesion: 0.05
Nodes (74): Task 2: One type-based grouping rule, and the question title printed, Task 3: Part labels (i)… and (क)… without a ceiling, Blueprint editor, Calls made while writing this (correct any), Data, Design (approach C), Existing data, Numbering (+66 more)

### Community 14 - "SeatEditor.tsx"
Cohesion: 0.06
Nodes (65): Shared types (`src/lib/seating/types.ts`, created in Task 1), Task 11: Room editor (rows + free placement), Task 13: Visual seat editor, Task 15: Final verification, Task 1: Rolls and enrolment, Task 2: Room geometry, Task 3: Mixing pattern, Task 4: Walk order (+57 more)

### Community 15 - "blueprint.ts"
Cohesion: 0.06
Nodes (57): Classes 1–4 Blueprint Preset & Half-Mark Support Implementation Plan, Global Constraints, Review Focus, Task 1: Prisma Schema & Validation Schemas for Half-Marks, Task 2: Blueprint, Match-Column & Half-Mark Logic, zod, adaptRequestSchema, POST (+49 more)

### Community 16 - "diagram-search.ts"
Cohesion: 0.26
Nodes (13): GET, POST, CURATED_DIAGRAMS, CuratedDiagram, DIAGRAM_STOP_WORDS, DiagramCandidate, DiagramEligibility, findEligibleDiagrams() (+5 more)

### Community 17 - "react"
Cohesion: 0.06
Nodes (46): Constraints, M1 (RBAC & Ownership), lucide-react, react, OmrSheetPage(), PrintPage(), AICoverageModal(), apply() (+38 more)

### Community 18 - "arrangements.ts"
Cohesion: 0.08
Nodes (63): Tab, TABS, arrangementRooms(), blockDifference(), classCounts(), classRanges(), dealQueues(), Draft (+55 more)

### Community 19 - "figure-studio/types.ts"
Cohesion: 0.14
Nodes (29): Task 3: Proportional Group Scaling & Object Key-Point Snapping (`geometry.ts`, `studio.test.ts`), 5.3 Group / Multi-Select Proportional Resize, 5.4 Object Key-Point Snapping, AngleLabelMode, AngleObj, AxesObj, Base, BoxFields (+21 more)

### Community 20 - "render.ts"
Cohesion: 0.18
Nodes (25): angleGeom, boxCenter(), boxCorners(), hatchGeometry(), applyStyle(), drawArrowhead(), drawingBox(), drawParallelMarks() (+17 more)

### Community 21 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, eslint, eslint-config-next, @playwright/test, prisma, tailwindcss, @tailwindcss/turbopack, @types/katex (+6 more)

### Community 22 - "class-assignment-rbac.test.ts"
Cohesion: 0.04
Nodes (104): Architecture, auditSchema, POST, GET, POST, bulkSchema, POST, Skipped (+96 more)

### Community 23 - "batchQuestionIo.ts"
Cohesion: 0.13
Nodes (31): RFC-4180, QuestionDuplicateModalProps, BatchImportError, BatchImportOptions, BatchImportReport, BatchIoFormat, BatchParseOptions, ChapterResolver (+23 more)

### Community 24 - "vitest"
Cohesion: 0.05
Nodes (94): vitest, QuestionType, buildAndValidateGenerationContract(), CBSE_SECONDARY_CODES, CBSE_SENIOR_CODES, ChapterCurriculumSpec, ChoicePolicy, ChoicePolicyType (+86 more)

### Community 25 - "users/page.tsx"
Cohesion: 0.10
Nodes (31): nextConfig, next, AssignmentField(), ROLE_BADGE, ROLE_HELP, RoleField(), toPickerClasses(), UsersAdminPage() (+23 more)

### Community 26 - "@playwright/test"
Cohesion: 0.20
Nodes (7): @playwright/test, applySessionCookie(), generateSessionCookie(), json(), View, applySessionCookie(), generateSessionCookie()

### Community 27 - "blueprintSetup.ts"
Cohesion: 0.09
Nodes (43): POST, setupSchema, applyStarterTemplate(), setClassOn(), ApplyRow, applySetup(), DOMAIN_OF, ensureUnitsFor() (+35 more)

### Community 28 - "seating/server.ts"
Cohesion: 0.06
Nodes (62): Task 8: Data models and server logic, Task 9: API routes and schemas, managers, PATCH, POST, POST, DELETE, managers (+54 more)

### Community 29 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 30 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, bcryptjs, docx, fflate, html-to-image, katex, lucide-react, mathlive (+7 more)

### Community 31 - "app/layout.tsx"
Cohesion: 0.18
Nodes (8): katex, deva, heading, kid, metadata, noto, ui, viewport

### Community 32 - "prisma.ts"
Cohesion: 0.06
Nodes (32): generateSchema, POST, GET, GET, POST, applySchema, POST, POST (+24 more)

### Community 33 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, backup, build, dev, lint, restore, seed, seed:mpbse (+3 more)

### Community 34 - "lucide-react"
Cohesion: 0.06
Nodes (60): BlueprintsPage(), clearBulk(), remove(), runBulk(), subjectMatches(), BlueprintSetupPage(), apply(), Choice (+52 more)

### Community 35 - "e2e.mjs"
Cohesion: 0.14
Nodes (14): add(), call(), fd, forkedItem, itemToReplace, mk(), notImg, origQ (+6 more)

### Community 36 - "officialTemplates.ts"
Cohesion: 0.14
Nodes (19): attachOfficialSource(), BlueprintTemplateSectionGroup, ChoicePolicy, ENGLISH_BOOKS, Helpers, Row, findOfficialScheme(), buildOfficialTemplates() (+11 more)

### Community 37 - "junior-language-pattern.test.ts"
Cohesion: 0.22
Nodes (13): applySchoolPattern(), autoDistributeMarks(), exam, presets, chapterRole, distributeMarksByRole(), hasComponentRoles(), missingUnitRoles() (+5 more)

### Community 38 - "text.ts"
Cohesion: 0.18
Nodes (12): cssVar(), fontCss(), fontStack(), layoutText(), Measurer, measureWidth(), setMeasurer(), TEXT_PAD (+4 more)

### Community 39 - "papers.ts"
Cohesion: 0.05
Nodes (113): Constraints & What's Left to Implementation, Feature Inventory, POST, POST, POST, POST, safeJsonArray(), POST (+105 more)

### Community 40 - "ActivityFrame"
Cohesion: 0.04
Nodes (80): Global Constraints, Task 3: Shared editor kit, Task 2: Print body and plugin registration, Task 2: `KDG_HINDI_MATRA_MATCH` plugin, editor, print and wiring, Print, circleTargetDefaultConfig(), circleTargetPlugin, colourDefaultConfig() (+72 more)

### Community 41 - "paperImport.ts"
Cohesion: 0.10
Nodes (39): inferExamTypeFromText(), paper, parse(), blueprint, chapters, matchQuestion(), mcqs, paper() (+31 more)

### Community 42 - "schemas.ts"
Cohesion: 0.04
Nodes (48): AuditAction, MAX_OPTIONS, MIN_OPTIONS, retiredNumberingStyle(), addItemSchema, assignmentList, changePasswordSchema, classAssignmentSchema (+40 more)

### Community 43 - "officialMarkingSchemes.ts"
Cohesion: 0.20
Nodes (9): q(), c(), ComponentRole, FormatSkeleton, OFFICIAL_FORMAT_2026_27, OFFICIAL_SCHEMES_2026_27, OfficialScheme, OfficialSource (+1 more)

### Community 45 - "QuestionForm.tsx"
Cohesion: 0.09
Nodes (37): Task 5: Panel in `QuestionForm` and "Save anyway?", MathToolbar(), OptionFigureButton(), upload(), defaultSpaceMm(), DRAWING_SPACE, isDrawingType(), labelStyleOf() (+29 more)

### Community 46 - "Project: Sarvodaya School Examination Portal — Production Business Logic"
Cohesion: 0.29
Nodes (6): Code Layout, Interface Contracts, M2 (Section Enrollment & Print Logistics), Milestones, Project: Sarvodaya School Examination Portal — Production Business Logic, SectionDetail

### Community 47 - "recordAudit"
Cohesion: 0.06
Nodes (69): Task 10: Exam dates flow into papers, Task 1: Server lock for circulated date sheets, POST, DELETE, managers, PATCH, POST, PUT (+61 more)

### Community 48 - "mpbseStandardEngine.ts"
Cohesion: 0.21
Nodes (9): Additional defects found and fixed, Official sources actually read (MPBSE, session 2026-27), Still open, Update: verified sources and second-round findings, paper, referencesMissingVisual(), evaluateMPBoardStandardCompliance(), MPBoardComplianceReport (+1 more)

### Community 49 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 50 - "constants.ts"
Cohesion: 0.06
Nodes (40): BlueprintPrintPage(), DEFAULT_INSTRUCTIONS, lines(), SERIF, BlueprintSheetStyles(), ChapterRows(), Sheet(), LibraryDetails (+32 more)

### Community 54 - "quota-or-choice-regression.test.ts"
Cohesion: 0.13
Nodes (17): STANDARD_CURRICULUM_PRESETS, CLASS_10, CLASS_12, DISASTER_MANAGEMENT_BOOK_PRESETS, DRAWING, GK, MINOR_SUBJECT_BOOK_PRESETS, MINOR_SUBJECT_CLASSES (+9 more)

### Community 55 - "ui.tsx"
Cohesion: 0.08
Nodes (48): ActivityLogPage(), Filters, OUTCOME_TONE, query(), today(), ExamAuditPage(), ExamPage(), Tab (+40 more)

### Community 56 - "internalChoiceRules.ts"
Cohesion: 0.08
Nodes (39): BoardRuleConflictResult, ChoicePaperLike, ChoiceSectionLike, detectBoardRuleConflict(), detectExaminationBoard(), EXAMINATION_PATTERN_REGISTRY, ExaminationPatternRuleSet, ExaminationPatternVersionId (+31 more)

### Community 57 - "QuestionView.tsx"
Cohesion: 0.07
Nodes (60): AnswerKeyFill, FillState, getMarksRubric(), QuestionSolutionItem(), DiagramSearchModalProps, Block, blockCuts(), buildBlocks() (+52 more)

### Community 58 - "generatePaperSectionWithGemini"
Cohesion: 0.16
Nodes (21): DEFAULT_DIFFICULTY_PROFILE, DIFFICULTY_PROFILES, DifficultyInput, DifficultyProfile, DifficultyProfileId, difficultyPromptBlock(), legacyDifficulty(), levelMeaning() (+13 more)

### Community 59 - "api"
Cohesion: 0.08
Nodes (35): PresetsPage(), leave(), restoreOrDelete(), select(), setHidden(), switchKind(), buildPaperDirectly(), save() (+27 more)

### Community 60 - "presets.ts"
Cohesion: 0.14
Nodes (20): GET, isManager(), blueprintPresetSchema, builtInBlueprintPresets(), builtInPresets(), builtInSyllabusPresets(), cleanPreset(), CUSTOM_PREFIX (+12 more)

### Community 61 - "subpartExtractor.ts"
Cohesion: 0.19
Nodes (13): essay(), DecomposedSubpartsResult, decomposeStemSubparts(), detectAttemptCount(), DEVANAGARI_CONSONANTS, DEVANAGARI_DIGITS, findSequenceMatches(), isFalsePositiveParenthesis() (+5 more)

### Community 62 - "gemini.ts"
Cohesion: 0.05
Nodes (76): Round 2 — "Unseen passage in a long-answer section" and a full workflow sweep (not committed yet), figureSchema, POST, GET, DifficultyLevel, auditPaperEvidenceBased(), AuditPaperInput, EvidenceAuditFinding (+68 more)

### Community 63 - "custom.tsx"
Cohesion: 0.04
Nodes (103): Review Focus, Task 1: Picture copies and big box, Task 2: Eleven new shapes with groups, Task 3: Grouped shape panel, Task 4: Browser check, Task 3: Custom activity shapes (pure), Task 4: Custom activity on the page and its panel, Task 13: ACTIVITY block, the model (+95 more)

### Community 64 - "[arrangementId]/page.tsx"
Cohesion: 0.07
Nodes (54): Task 14: Prints, Global Constraints, Manual Seating Sheets Implementation Plan, Review Focus, Task 1: Rows → sheet data, and the checks, Task 2: Storage and API, Task 3: Manual sheets tab, Task 4: Manual print page (+46 more)

### Community 65 - "officialTemplates.ts"
Cohesion: 0.16
Nodes (14): written, FormatDef, FormatId, formatIdFor(), MUSIC_FORMATS, o70, o75, o80 (+6 more)

### Community 66 - "PaperSheets.tsx"
Cohesion: 0.13
Nodes (27): Global Constraints, Worksheet Auto-Pack Implementation Plan, BlankPage(), Page(), PaperSheets(), parseWsMin(), renderBlock(), sliceBlock() (+19 more)

### Community 67 - "multiset.ts"
Cohesion: 0.17
Nodes (17): BlueprintSectionDef, calculateSectionOverlap(), CandidateQuestionDef, formatSetIdentifier(), LETTERS, MultiSetPlanResult, nextSetIdentifier(), OverlapCalculationResult (+9 more)

### Community 68 - "roomEdit.ts"
Cohesion: 0.08
Nodes (49): RowMenu(), RowMenuEntry, ExamChoice, Drag, OUTLINE, RoomCanvas(), RoomCanvasProps, addFreeTable() (+41 more)

### Community 69 - "PrintableSheet.tsx"
Cohesion: 0.06
Nodes (59): Global Constraints, Printables Implementation Plan, Review Focus, Task 1: Sheet registry and option parsing, Task 2: Map data build, Task 3: Sheet renderer, pages, sidebar, Task 4: Verify and commit, ChoiceRow() (+51 more)

### Community 70 - "BlueprintTemplate"
Cohesion: 0.14
Nodes (17): Findings, Not done (needs your input before it can be done correctly), Phase 1 Audit: Blueprint, Curriculum and Paper Pipeline, Template inventory (27 MPBSE + 7 legacy), Update 2: shared marks, components, regeneration (verified against a running server), Update 3: first live-model run (English Class 10, Reading + Grammar), Update 4: complete read of the 2026-27 marking scheme and syllabus, What was changed in this pass (+9 more)

### Community 71 - "dto.ts"
Cohesion: 0.07
Nodes (28): @prisma/client, prisma, prisma, prisma, prisma, prisma, prisma, prisma (+20 more)

### Community 72 - "admit-cards/page.tsx"
Cohesion: 0.10
Nodes (38): Task 5: Exam rows, class match and cut-stack order, Task 6: Pre-print checks and photo lookup, AdmitCardsPage(), Parsed, plural(), Step(), ZOOMS, AdmitCard() (+30 more)

### Community 73 - "PreviewBox"
Cohesion: 0.06
Nodes (103): Task 4: Rebuild letter & number editors on the kit, Task 5: Rebuild picture & drawing editors on the kit, Task 3: Editor, 2. Shared editor kit (`src/lib/kindergarten/editor-kit/`), Editor (inspector panel), AnswerLinesBody(), AnswerLinesConfig, answerLinesDefaultConfig() (+95 more)

### Community 74 - "sectionTypes.ts"
Cohesion: 0.06
Nodes (50): apply, blueprints(), main(), prisma, questions(), BackfillSection, widenedAllowedTypes(), AutoFillOptions (+42 more)

### Community 75 - "worksheetPack.ts"
Cohesion: 0.06
Nodes (66): Review Focus, Task 1: Column split and row model, Task 2: The packer, Task 4: Print draws half-width runs as balanced columns, Task 5: Measure and pack in the print preview, Task 6: Studio switch, studio columns, and the Arrange-to-fit button, Task 7: Browser verification, Global Constraints (+58 more)

### Community 76 - "TableModal"
Cohesion: 0.17
Nodes (13): MathCategory, MathSnippet, SNIPPETS, TableModal(), handleAddCol(), handleAddRow(), updateDimensions(), TableModalProps (+5 more)

### Community 77 - "MathRichEditor"
Cohesion: 0.16
Nodes (22): mathlive, installKeyboardCloseButton(), loadMathlive(), MathfieldCtor, MathRichEditor(), buildNodes(), createMath(), createTable() (+14 more)

### Community 78 - "e2e-school.mjs"
Cohesion: 0.36
Nodes (10): aiChecks(), call(), canon(), data, failures, makeQuestion(), norm(), runTemplate() (+2 more)

### Community 79 - "DateSheetBuilder.tsx"
Cohesion: 0.14
Nodes (19): DateSheetPrintPage(), Ambiguous, Candidate, CellPicker(), DateInput(), DateSheetBuilder(), DOT, Open (+11 more)

### Community 80 - "Nursery–KG Worksheet Studio — design"
Cohesion: 0.12
Nodes (15): Answers to builder questions, Anti-goals, Approaches considered, Calls made (not asked), Constraints, Goals (phase 1), Hardening after the phase 2–4 review (2026-11-27), Intent (+7 more)

### Community 81 - "schoolPatterns.ts"
Cohesion: 0.09
Nodes (22): Task 3: Update Classes 1–4 Blueprint Preset in `schoolPatterns.ts`, boardSectionHeading(), BoardSectionLang, Group, isSingleObjectiveGroup(), OBJECTIVE_NAME, QUESTION_PREFIXES, regroupObjectiveSections() (+14 more)

### Community 82 - "papers/page.tsx"
Cohesion: 0.05
Nodes (59): Current Exam Switcher Implementation Plan, Global Constraints, Review Focus, Task 2: Pure rules, Task 3: Client provider + switcher in the app shell, Task 4: Exams page — make current, clear, tick box, Task 5: Blueprints and Papers default to the active exam, Task 6: New-paper picker — only the active exam, copy across (+51 more)

### Community 83 - "ref_node_fs"
Cohesion: 0.16
Nodes (8): prisma, UPLOAD_DIR, GET, TYPE_BY_EXT, EXT_BY_TYPE, POST, UPLOAD_DIR, __dirname

### Community 84 - "e2e-live-generation.mjs"
Cohesion: 0.22
Nodes (8): call(), chapters, grammarSec, passages, passageSec, perChapter, runSection(), tpl

### Community 85 - "numberGrid.tsx"
Cohesion: 0.16
Nodes (25): Task 1: Number grid fills down columns, 3. Number grid — top to bottom, Design, BLANK_OPTIONS, BLANK_PREVIEW, MiniGrid(), numberGridDefaultConfig(), NumberGridEditor() (+17 more)

### Community 86 - "paperAutogen.ts"
Cohesion: 0.10
Nodes (31): GET, GET, POST, PaperImplication, componentTitle(), isMultiMatch(), SectionLite, slotComponentKey() (+23 more)

### Community 87 - "reset-content.mjs"
Cohesion: 0.29
Nodes (7): CLASSES, main(), prisma, SECONDARY, SENIOR, sqliteFile(), TABLES

### Community 88 - "KG worksheets: always two pages, one even size, tidier activities and header — design"
Cohesion: 0.10
Nodes (20): Global Constraints, KG Worksheet Two-Page Fit and Polish Implementation Plan, Review Focus, Task 1: Compact header with Marks and Signature, Task 2: One shared print size, Task 4: Count & match layout, Task 5: Draw shapes layout, Task 6: Smaller 1–100 grid (+12 more)

### Community 89 - "ai-paper-review.mjs"
Cohesion: 0.29
Nodes (5): [base = "http://localhost:3100", filter = "", out = "paper.txt"], bp, issues, lines, log

### Community 90 - "seed-vs-scheme.test.ts"
Cohesion: 0.38
Nodes (5): active(), byUnit(), canon(), REQUIRED, seeds

### Community 91 - "ExamCalendar.tsx"
Cohesion: 0.20
Nodes (23): File Structure, Task 7: Calendar and day panel, DayPanel(), Bar(), countdown(), ExamCalendar(), READY, Stat() (+15 more)

### Community 92 - "e2e-blueprint.mjs"
Cohesion: 0.40
Nodes (4): call(), components, item, mk()

### Community 93 - "Gemini API keys and rate limits"
Cohesion: 0.50
Nodes (3): Gemini API keys and rate limits, Things to know, What the app does

### Community 95 - "lib/types.ts"
Cohesion: 0.13
Nodes (28): AiQuestionInput, Difficulty, sp(), MarksStyle, NumberingStyle, PrintDensity, validateChoiceParity(), questionSchema (+20 more)

### Community 96 - "library.ts"
Cohesion: 0.17
Nodes (12): KG Worksheet Studio (phase 1) Implementation Plan, Review Focus, Task 2: Library filtering logic, Task 6: Studio layout, Task 7: End-to-end check, CATEGORY_LABEL, CATEGORY_ORDER, LibraryGroup (+4 more)

### Community 97 - "generate.ts"
Cohesion: 0.11
Nodes (36): Task 10: Seating page and enrolment tab, Task 12: Arrangements, options and generate, Task 6: Checks and repeat neighbours, checkArrangement(), pairSet(), plural(), repeatNeighbours(), A (+28 more)

### Community 98 - "formatDMY"
Cohesion: 0.13
Nodes (22): Phase 1 — Exams, date sheet, calendar, print tracking, Task 1: Data model and removal of the old Exam Cell, Task 2: Date helpers and class labels, Task 3: Slot status and rollups, Task 4: Grid rules, paper matching and copy layout, Task 5: Server layer and API routes, Task 6: Exams list and date-sheet builder, Task 8: Printable date sheet and signature (+14 more)

### Community 99 - "constants.ts"
Cohesion: 0.07
Nodes (55): Audit: AI generation failures and paper-builder gaps (2026-11-05), Part 2 — Paper builder: OR question cannot be modified, Part 3 — AI single-question Replace / Change OR does not follow the full-generation standard, Part 4 — Full "Generate with AI" run on the audit paper, Suggested fix order, Task 1: Match parser treats an instruction naming both columns as instruction, C. Match parser fix (`src/lib/constants.ts`), Root cause of the match bug (verified by reading the code) (+47 more)

### Community 100 - "manualServer.ts"
Cohesion: 0.15
Nodes (21): GET, managers, POST, DELETE, GET, managers, PUT, seatingManualSheetSchema (+13 more)

### Community 101 - "studio.test.ts"
Cohesion: 0.15
Nodes (24): Figure Studio Enhancements Implementation Plan, Global Constraints, Review Focus, Self-Review, Task 2: Grouping & Marquee Selection Helpers (`geometry.ts`, `studio.test.ts`), Task 4: Wire Grouping, Marquee, Group Resize, Snapping, and Copy PNG into UI (`ObjectInspectors.tsx`, `FigureStudio.tsx`), 6. Builder Handoff Notes, cloneWithRemappedGroups() (+16 more)

### Community 102 - "external-type-formats.test.ts"
Cohesion: 0.21
Nodes (15): roundTrip(), stringValues(), TYPES, activityFormat(), AR_OPTIONS, base(), CLIPART_IDS, columnNames() (+7 more)

### Community 103 - "worksheet.ts"
Cohesion: 0.12
Nodes (27): Task 3: `autoArrange` field and bulk reorder API, Phase 2 — power editing (built 2026-11-27), DELETE, patchSchema, PUT, addSchema, POST, PUT (+19 more)

### Community 105 - "QuestionDto"
Cohesion: 0.13
Nodes (27): submit(), SimilarQuestionsPanel(), SimilarQuestionsPanelContent(), SimilarQuestionsPanelProps, MatchResultState, SimilarMatch, useSimilarQuestions(), findSimilar() (+19 more)

### Community 106 - "countItems.tsx"
Cohesion: 0.05
Nodes (101): Global Constraints, KG Editing Redesign Implementation Plan, Review Focus, Task 10: Browser check, Task 1: Edit-on-page toolkit and panel controls, Task 2: Studio wiring, Tasks 5–9: First-wave built-in activities, Custom activity, rebuilt (+93 more)

### Community 107 - "BookFigureModal.tsx"
Cohesion: 0.10
Nodes (27): Book Figure Capture & Cleanup Implementation Plan, Global Constraints, Review Focus, Task 2: Pure Canvas Book-Scan Filter & Sizing Utilities, Task 3: Install `qrcode` & Build Mobile Capture Page (`/capture/[token]`), Task 4: Build `BookFigureModal` (4 Inputs + Crop, Rotate, Whiteout Brush & Book Scan Filter), Task 5: Integrate `BookFigureModal` into `QuestionForm.tsx`, qrcode (+19 more)

### Community 108 - "FourLineGuide.tsx"
Cohesion: 0.09
Nodes (31): Global Constraints, KG New Activities and Composable Custom — Implementation Plan, Review Focus, Task 10: New activity, match pictures with their count (#1), Task 11: New activity, circle the smallest or largest number (#7), Task 12: Bare rendering for every activity, Task 15: Item labels, item boxes and the heading block, Task 16: Check it in the browser (+23 more)

### Community 109 - "lib/types.ts"
Cohesion: 0.05
Nodes (45): AUTOSAVE_REQUIRED, Bar(), MultiSetGeneratorModal(), PaperBuilderPage(), call(), handleAutofill(), handleMoreSelect(), handleMoveQuestion() (+37 more)

### Community 110 - "FigureInspectors.tsx"
Cohesion: 0.10
Nodes (40): Task 1: Schema & Custom Fraction Shading (`types.ts`, `fractions.ts`, `render.ts`, `FigureInspectors.tsx`), 1. Intent & Why, 2. Goals, Non-Goals & Anti-Goals, 3. Constraints, 5.2 Custom Fraction Shading (`shadedCells`), Anti-Goals, Figure Studio Enhancements — Design Spec, Goals (+32 more)

### Community 111 - "drawForNumber.tsx"
Cohesion: 0.22
Nodes (17): Task 6: Draw what's named (#5), allNumbers(), autoInstruction(), autoInstructionFor(), drawBoxSize(), DrawForNumberBody(), DrawForNumberConfig, drawForNumberDefaultConfig() (+9 more)

### Community 112 - "cleanOptionText"
Cohesion: 0.31
Nodes (14): SolutionsPage(), canonicalMcqAnswer(), cleanOptionText(), normalizeMcqAnswer(), optionAt(), figureOptionColumns(), fitInBox(), hasFigureOptions() (+6 more)

### Community 113 - "sequenceChain.tsx"
Cohesion: 0.13
Nodes (31): Task 9: Chain, ranges and rows of ten (#6), Task 6: Smarter Auto half-width rules, applyChainRange(), BalloonsFigure(), chainFromRange(), chunks(), Entry, evenRows() (+23 more)

### Community 114 - "answerPositions.ts"
Cohesion: 0.13
Nodes (26): formatMatchKey(), MatchChange, matchHasOppositePair(), MatchUnit, mcqAnswerIndex(), mcqCanMove(), McqChange, McqUnit (+18 more)

### Community 115 - "sync.ts"
Cohesion: 0.19
Nodes (10): Exam Manager Implementation Plan, Global Constraints, Phase 2 — Setup flow and date sync, Review Focus, Task 11: Setup checklist — blueprints and drafts, Task 12: End-to-end test, cellDuration(), paperSyncFields() (+2 more)

### Community 116 - "ActivityLibrary.tsx"
Cohesion: 0.16
Nodes (17): ActivityLibrary(), ICONS, listeners, readShowAll(), subscribe(), TONES, entriesForLibrary(), entryToSnapshot() (+9 more)

### Community 117 - "questions/page.tsx"
Cohesion: 0.08
Nodes (26): Pager(), pageWindow(), QuestionExportModal(), QuestionImportModal(), handleFileChange(), validateContent(), QuestionsPage(), remove() (+18 more)

### Community 118 - "registry.ts"
Cohesion: 0.03
Nodes (90): Goals, editOnPageValue(), plugin, arrangeOrderPlugin, evsNamePlugin, FirstLetterRows(), hindiFirstLetterDefaultConfig(), hindiFirstLetterPlugin (+82 more)

### Community 119 - "QuestionPicker.tsx"
Cohesion: 0.06
Nodes (60): handleBulkUpdateDifficulty(), PaperQuestionEditModal(), save(), Target, PasteQuestionsPanel(), QuestionPicker(), add(), handleAcceptAiQuestion() (+52 more)

### Community 120 - "answerKeyFill.ts"
Cohesion: 0.20
Nodes (19): bank(), AnswerNeed, AnswerSource, blank(), FillFailure, fillMissingAnswers(), FillResult, findMissingAnswer() (+11 more)

### Community 121 - "englishTitles.ts"
Cohesion: 0.29
Nodes (11): anglicizeStoredTitles(), ENGLISH_BY_HINDI, englishName(), englishPresets(), englishSeed(), englishTitle(), englishTitleFor(), isLanguageSubjectName() (+3 more)

### Community 122 - "api/questions/route.ts"
Cohesion: 0.09
Nodes (31): GET, PUT, blueprintListInclude, GET, POST, GET, GET, addAnd() (+23 more)

### Community 123 - "SectionAiModal.tsx"
Cohesion: 0.14
Nodes (28): Defects that turn this into user-visible errors, Part 1 — Why AI generation "suddenly" fails, Root cause: Google moved the `-latest` aliases onto new models with much smaller free quotas, What works today (verified), AIPaperGeneratorModal(), AIPaperGeneratorModalProps, DifficultySelect(), useDifficultyProfile() (+20 more)

### Community 124 - "seating/types.ts"
Cohesion: 0.14
Nodes (21): AddPicker(), Chips(), CORNERS, NO_RULE, OptionsForm(), RemoveButton(), RollOrderFields(), Section() (+13 more)

### Community 125 - "useWorksheet"
Cohesion: 0.19
Nodes (23): How it works today (for the builder), activitiesOf(), isGone(), useWorksheet(), add(), addSnapshot(), addTemplate(), arrange() (+15 more)

### Community 126 - "circleNumber.tsx"
Cohesion: 0.10
Nodes (31): Task 3: Row numbers, askOf(), CircleAsk, CircleMode, CircleNumberBody(), CircleNumberConfig, CircleNumberEditor(), CircleNumberPanel() (+23 more)

### Community 127 - "captureSessions.ts"
Cohesion: 0.28
Nodes (16): POST, ALLOWED_TYPES, GET, POST, binPath(), consumeCaptureSessionImage(), createCaptureSession(), deleteSessionFiles() (+8 more)

### Community 128 - "PaperImportModal"
Cohesion: 0.09
Nodes (19): External Prompt Formats, Match Fix & Figures Implementation Plan, File Structure, Global Constraints, Review Focus, Task 3: Prompt uses the catalogue and asks for figures, Task 5: Store the figure brief, expose it, keep it in sync on PATCH, Task 6: Auto-draw after import, Task 7: "Figure needed" and "Auto-drawn" in the workbench (+11 more)

### Community 129 - "External paper prompt: per-type formats, match fix, figures — design"
Cohesion: 0.10
Nodes (19): Task 2: Per-type format catalogue, Task 4: Importer reads `figure` and warns on missing figures, A. Type format catalogue, Anti-goals, Approaches considered, B. Prompt changes (`externalPaperPrompt.ts`), Constraints, D. Figures through import (+11 more)

### Community 130 - "ActivityInspector.tsx"
Cohesion: 0.15
Nodes (15): ActivityInspector(), currentWidth(), WIDTH_OPTIONS, withWidth(), createDraftStore(), D, base, findWidthChipsProps() (+7 more)

### Community 131 - "students.ts"
Cohesion: 0.17
Nodes (15): fflate, formatDob(), norm(), pad2(), parseStudents(), photoKeys(), H, text() (+7 more)

### Community 132 - "figureGraph.ts"
Cohesion: 0.22
Nodes (16): check(), vt, Box, boxesOverlap(), fmt(), GraphPoint, GraphSeries, GraphSpec (+8 more)

### Community 133 - "precisionChecks.ts"
Cohesion: 0.27
Nodes (10): codes(), contentWords(), fillBlankGiveaway(), molecularMassOfIonic(), plainChem(), PrecisionCheckInput, PrecisionIssue, precisionIssues() (+2 more)

### Community 134 - "print-logistics.ts"
Cohesion: 0.33
Nodes (9): calculatePrintLogistics(), calculateSheetsPerCopy(), distributeSetsEvenly(), generatePackagingSlips(), getSectionsForClass(), PrintLogisticsMetrics, SectionPackagingSlip, ClassSectionInput (+1 more)

### Community 135 - "Book Figure Capture & Cleanup — Design Doc"
Cohesion: 0.12
Nodes (16): 1. Intent & Why, 2. Goals, Non-Goals & Anti-Goals, 3. Constraints, 4. Approaches Considered, 5.1 Integration in `QuestionForm.tsx`, 5.2 `BookFigureModal` (Two-Stage Modal), 5.3 Phone Capture Route & Session API, 5.4 Decisions Made (Defaults) (+8 more)

### Community 136 - "classes/route.ts"
Cohesion: 0.25
Nodes (17): GET, POST, postClassUnionSchema, ensureClassAndSubject(), ensureSchoolSubjects(), MINOR_SUBJECTS, normalizeAcademicSession(), normalizeSectionDetails() (+9 more)

### Community 137 - "downscaleToJpeg"
Cohesion: 0.40
Nodes (4): downscaleToJpeg(), MobileCapturePage(), handleFile(), Stage

### Community 138 - "arrangeOrder.tsx"
Cohesion: 0.06
Nodes (45): ArrangeBody(), ArrangeMode, ArrangeOrderConfig, arrangeOrderDefaultConfig(), ArrangePrint(), ArrangeRow, hindiUnjumblePlugin, INSTRUCTIONS (+37 more)

### Community 139 - "Similar-question check while writing — design"
Cohesion: 0.12
Nodes (16): 1. Shared similarity helper — `src/lib/questionSimilarity.ts`, 2. Lean text list — new `GET /api/questions/texts?bookId=…`, 3. Details for the top matches — `ids=` on the existing `GET /api/questions`, 5. Wiring in `QuestionPicker`, 6. "Save anyway?", 7. Question Bank page, Anti-goals (would make this a failure even if it works), Approaches considered (+8 more)

### Community 140 - "Custom KG worksheet activities — design"
Cohesion: 0.12
Nodes (15): Anti-goals, Approaches considered, Cells and repetition, Config shape, Constraints, Custom KG worksheet activities — design, Decisions after review (author's calls — check these), Goals (+7 more)

### Community 141 - "detectPaperLanguage"
Cohesion: 0.05
Nodes (54): AnswerKeyRow, answerKeyRows(), AnswerStatus, countLeaves(), paperPositionReport(), paperPositionUnits(), preview(), questionAnswerStatus() (+46 more)

### Community 142 - "sentenceBlank.tsx"
Cohesion: 0.16
Nodes (13): Blank(), hindiSentenceBlankPlugin, SentenceBlankBody(), SentenceBlankConfig, sentenceBlankDefaultConfig(), sentenceBlankPlugin, SentenceBlankPrint(), SentenceBlankRow (+5 more)

### Community 143 - "normalizeCustomConfig"
Cohesion: 0.16
Nodes (17): Custom KG Activity Implementation Plan, Global Constraints, Review Focus, Task 1: Config model and pure helpers, Task 4: Library storage and API, Task 5: Studio wiring, Task 6: End-to-end check in the browser, Custom Activity: More Item Shapes Implementation Plan (+9 more)

### Community 144 - "backup.mjs"
Cohesion: 0.14
Nodes (11): BACKUP_DIR, includeEnv, KEEP, main(), ROOT, sqliteFile(), countries, out (+3 more)

### Community 145 - "InsertPanel.tsx"
Cohesion: 0.15
Nodes (18): 5.1 Grouping (`groupId`) & Selection Expansion, 5.5 One-Click Copy PNG to Clipboard, 5. Detailed Design, uid(), AI_EXAMPLES, InsertPanel(), InsertTab, StampThumb() (+10 more)

### Community 146 - "Board-style sections and question numbering"
Cohesion: 0.29
Nodes (6): Approaches considered, Board-style sections and question numbering, Goals / non-goals / anti-goals, Left to the builder, What a paper looks like (decided), Why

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

### Community 153 - "QuestionUsageHistory.tsx"
Cohesion: 0.25
Nodes (14): Task 4: Client cache, matching hook and usage tags, 4. The panel in `QuestionForm`, M3 (Question Exhaustion Tagging), CATEGORY_STYLES, CompactExamTagInfo, CurrentPaperContext, ExamCategory, findFreshnessConflicts() (+6 more)

### Community 154 - "Admit Card Builder — Design"
Cohesion: 0.10
Nodes (19): Addendum (2026-12-04, after the first real print): restyle + choose cards, Admit Card Builder — Design, Anti-goals (failure even if it "works"), Approaches considered, Constraints, Cut-stack order, Decisions from the builder check (designer's calls), Decisions from the user after the builder check (+11 more)

### Community 155 - "Question types in the 2025-26 annual papers (Nursery, KG I, KG II)"
Cohesion: 0.25
Nodes (7): Built, English, Hindi, Maths, Missing types, grouped into what could be built, Paper layout (all nine papers), Question types in the 2025-26 annual papers (Nursery, KG I, KG II)

### Community 156 - "Printables page — design"
Cohesion: 0.29
Nodes (6): Approaches considered, Decisions, Goals / non-goals, Intent, Left to the builder, Printables page — design

### Community 157 - "curriculumInit.ts"
Cohesion: 0.22
Nodes (14): main(), prisma, register(), curriculumSeedSignature(), ensureCurriculumSeeded(), findOrCreatePartChapter(), seedCurriculumData(), syncBlueprintTemplates() (+6 more)

### Community 158 - "Classes 1–4 Blueprint Preset & Half-Mark Support — Design"
Cohesion: 0.40
Nodes (4): Approaches Considered, Classes 1–4 Blueprint Preset & Half-Mark Support — Design, Goals & Non-Goals, Intent & Why

### Community 159 - "test-idempotency.ts"
Cohesion: 0.67
Nodes (3): getCounts(), main(), prisma

### Community 160 - "blueprintPdfExport.ts"
Cohesion: 0.18
Nodes (15): html-to-image, capture(), ClassSheets, download(), downloadClassPdfs(), jpegBytes(), safeFileName(), sheetPages() (+7 more)

### Community 161 - "ManualSheetsTab.tsx"
Cohesion: 0.26
Nodes (15): blankLine(), blankRoom(), DraftLine, DraftRoom, flatten(), lineCount(), lineEmpty(), repeatedRooms() (+7 more)

### Community 163 - "countMatch.tsx"
Cohesion: 0.19
Nodes (15): answerOrder(), answerText(), clampCount(), clusterColumns(), CountMatchBody(), CountMatchConfig, countMatchDefaultConfig(), countMatchPlugin (+7 more)

### Community 164 - "Worksheet auto-pack: no wasted space, at most one duplex sheet"
Cohesion: 0.11
Nodes (17): 1. The layout model: rows of full or two-column blocks, 2. The packer: choosing the order, 3. When packing runs and how the order is saved, 4. Shrinking, 5. The "Arrange automatically" switch, 6. Numbers, Anti-goals (would make it a failure even if it "works"), Approaches considered (+9 more)

### Community 165 - "resolvePaperExamType"
Cohesion: 0.13
Nodes (16): Anti-goals, Approaches considered, Behaviour, Blueprints page, Claude's calls (correct if wrong), Current exam switcher — design, Decided by the user, Goals (+8 more)

### Community 166 - "slotPlan.ts"
Cohesion: 0.19
Nodes (15): flat(), schoolPatternsForLevel(), presets, defaultTypeFor(), hasMixedSlots(), openSlotSpecs(), parseSlotPlan(), PlannedRow (+7 more)

### Community 167 - "pictureLibrary.ts"
Cohesion: 0.23
Nodes (13): POST, labelPictureWithAi(), MIME_BY_EXT, capitalise(), filterPictures(), LibraryPicture, nameFromFilename(), normalizeLabel() (+5 more)

### Community 168 - "exams/types.ts"
Cohesion: 0.20
Nodes (12): isReady(), slotStatus(), slotWarnings(), draft, final, URGENT_WITHIN_DAYS, DayRollup, ExamStatus (+4 more)

### Community 169 - "currentExam.ts"
Cohesion: 0.24
Nodes (11): GET, PUT, makeExam(), p(), req(), State, asOption(), getCurrentExamState() (+3 more)

### Community 170 - "curriculumData.ts"
Cohesion: 0.22
Nodes (11): ChapterSpec, CLASSES_DATA, SOURCE_DOCS_DATA, STREAMS_CONFIG, SUBJECTS_SEED, SubjectSpec, TextbookSpec, applySchemeCorrections() (+3 more)

### Community 171 - "typeSwitch.ts"
Cohesion: 0.30
Nodes (12): ASSERTION_REASON_TEXT_TEMPLATE, DEFAULT_ASSERTION_OPTIONS_EN, DEFAULT_ASSERTION_OPTIONS_HI, freshOptionsFor(), getDefaultSubpartsForType(), MATCH_COLUMN_TEXT_TEMPLATE, sameList(), samePartsIgnoringIds() (+4 more)

### Community 172 - "FigureButton.tsx"
Cohesion: 0.24
Nodes (9): Global Constraints, KG Matra Match + Figure Studio Block Implementation Plan, Review Focus, Task 1: Matra helpers, Task 3: Draw / edit the Own picture block in Figure Studio, FigureButton(), FigureStudio, finishFigure() (+1 more)

### Community 173 - "Review Focus"
Cohesion: 0.17
Nodes (11): Admit Cards + Circulated Date Sheet Lock — Implementation Plan, Global Constraints, Review Focus, Task 2: Read-only date sheet UI and "Unlock to edit", Task 3: Minimal `.xlsx` first-sheet reader, Task 4: Student rows from the class workbook, Task 7: Admit Cards page (upload, checks, preview, print), Task 8: Whole-feature verification (+3 more)

### Community 174 - "mpbse-style-guide.test.ts"
Cohesion: 0.28
Nodes (10): checkMpbseImportStyle(), ExemplarSet, exemplarsForSubject(), isMpbseBoardClass(), mpbseBoardStyleRules(), MpbseStyleContext, mpbseSubjectExemplars(), wordCount() (+2 more)

### Community 175 - "EnrolmentTable.tsx"
Cohesion: 0.35
Nodes (10): checkEnrolment(), EnrolCheck, EnrolRow, esc(), mentions(), parseRollList(), rangeToRow(), rowToRange() (+2 more)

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

### Community 180 - "Review Focus"
Cohesion: 0.22
Nodes (8): Global Constraints, Review Focus, Similar-Question Check Implementation Plan, Task 1: Shared similarity helper, Task 2: Lean text list endpoint with ETag, Task 3: `ids=` on `GET /api/questions`, Task 6: Wire the picker, Task 7: Check it in the app

### Community 181 - "Seating UX redesign: step-by-step arrangement wizard and one-canvas room builder"
Cohesion: 0.22
Nodes (8): Left to the builder, List view (tab landing), Part A — Arrangements tab becomes a guided wizard, Part B — Rooms tab: one canvas, no modes, Part C — seat labels tell classes apart, Seating UX redesign: step-by-step arrangement wizard and one-canvas room builder, Why, Wizard (one plan at a time, full width, "Back to all seating plans" link)

### Community 182 - "KG: match matras to words, and Figure Studio in custom activities — design"
Cohesion: 0.29
Nodes (6): Anti-goals, Approaches, KG: match matras to words, and Figure Studio in custom activities — design, Left to the builder, Non-goals, Why

### Community 183 - "restore.mjs"
Cohesion: 0.29
Nodes (5): apply, m, ROOT, tmp, uploads

### Community 184 - "Exam Seating Arrangement Builder Implementation Plan"
Cohesion: 0.40
Nodes (4): Exam Seating Arrangement Builder Implementation Plan, File Structure, Global Constraints, Review Focus

### Community 185 - "drawingPaper.ts"
Cohesion: 0.80
Nodes (3): DRAWING_LAYOUT, isDrawingSubject(), layoutForSubject()

## Knowledge Gaps
- **10 isolated node(s):** `@tailwindcss/turbopack`, `@types/katex`, `@types/node`, `@types/qrcode`, `@types/react` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1671 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `index.tsx`, `blueprintImport.ts`, `Spinner`, `verify-key/route.ts`, `package.json`, `schoolProfile.ts`, `subjectBooks.ts`, `syllabusImport.ts`, `HttpError`, `layout.ts`, `SeatEditor.tsx`, `blueprint.ts`, `diagram-search.ts`, `react`, `arrangements.ts`, `class-assignment-rbac.test.ts`, `batchQuestionIo.ts`, `blueprintSetup.ts`, `seating/server.ts`, `prisma.ts`, `junior-language-pattern.test.ts`, `papers.ts`, `ActivityFrame`, `paperImport.ts`, `schemas.ts`, `recordAudit`, `mpbseStandardEngine.ts`, `constants.ts`, `quota-or-choice-regression.test.ts`, `internalChoiceRules.ts`, `QuestionView.tsx`, `generatePaperSectionWithGemini`, `presets.ts`, `subpartExtractor.ts`, `gemini.ts`, `custom.tsx`, `[arrangementId]/page.tsx`, `officialTemplates.ts`, `PaperSheets.tsx`, `multiset.ts`, `roomEdit.ts`, `PrintableSheet.tsx`, `BlueprintTemplate`, `dto.ts`, `admit-cards/page.tsx`, `PreviewBox`, `sectionTypes.ts`, `worksheetPack.ts`, `TableModal`, `DateSheetBuilder.tsx`, `schoolPatterns.ts`, `papers/page.tsx`, `ref_node_fs`, `numberGrid.tsx`, `paperAutogen.ts`, `seed-vs-scheme.test.ts`, `ExamCalendar.tsx`, `lib/types.ts`, `library.ts`, `generate.ts`, `formatDMY`, `constants.ts`, `manualServer.ts`, `studio.test.ts`, `external-type-formats.test.ts`, `worksheet.ts`, `QuestionDto`, `countItems.tsx`, `BookFigureModal.tsx`, `lib/types.ts`, `drawForNumber.tsx`, `cleanOptionText`, `sequenceChain.tsx`, `answerPositions.ts`, `sync.ts`, `ActivityLibrary.tsx`, `questions/page.tsx`, `registry.ts`, `QuestionPicker.tsx`, `answerKeyFill.ts`, `englishTitles.ts`, `api/questions/route.ts`, `SectionAiModal.tsx`, `circleNumber.tsx`, `captureSessions.ts`, `PaperImportModal`, `ActivityInspector.tsx`, `students.ts`, `figureGraph.ts`, `print-logistics.ts`, `classes/route.ts`, `arrangeOrder.tsx`, `detectPaperLanguage`, `sentenceBlank.tsx`, `normalizeCustomConfig`, `QuestionUsageHistory.tsx`, `blueprintPdfExport.ts`, `ManualSheetsTab.tsx`, `countMatch.tsx`, `slotPlan.ts`, `pictureLibrary.ts`, `exams/types.ts`, `currentExam.ts`, `curriculumData.ts`, `typeSwitch.ts`, `FigureButton.tsx`, `mpbse-style-guide.test.ts`, `officialChapterMarks.ts`, `drawingPaper.ts`?**
  _High betweenness centrality (0.213) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `HttpError` (e.g. with `Task 1: Capture Session Store & API Routes` and `Task 4: Library storage and API`) actually correct?**
  _`HttpError` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@tailwindcss/turbopack`, `@types/katex`, `@types/node` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06106442577030812 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `index.tsx`, `FigureInspectors.tsx`, `blueprintImport.ts`, `Spinner`, `verify-key/route.ts`, `ActivityInspector.tsx`, `package.json`, `schoolProfile.ts`, `downscaleToJpeg`, `arrangeOrder.tsx`, `presets/page.tsx`, `detectPaperLanguage`, `SeatEditor.tsx`, `blueprint.ts`, `InsertPanel.tsx`, `arrangements.ts`, `users/page.tsx`, `ManualSheetsTab.tsx`, `lucide-react`, `countMatch.tsx`, `papers.ts`, `ActivityFrame`, `paperImport.ts`, `FigureButton.tsx`, `Review Focus`, `QuestionForm.tsx`, `EnrolmentTable.tsx`, `constants.ts`, `ui.tsx`, `QuestionView.tsx`, `generatePaperSectionWithGemini`, `custom.tsx`, `[arrangementId]/page.tsx`, `PaperSheets.tsx`, `roomEdit.ts`, `PrintableSheet.tsx`, `admit-cards/page.tsx`, `PreviewBox`, `worksheetPack.ts`, `TableModal`, `MathRichEditor`, `DateSheetBuilder.tsx`, `papers/page.tsx`, `numberGrid.tsx`, `ExamCalendar.tsx`, `QuestionDto`, `countItems.tsx`, `BookFigureModal.tsx`, `FourLineGuide.tsx`, `lib/types.ts`, `FigureInspectors.tsx`, `drawForNumber.tsx`, `sequenceChain.tsx`, `ActivityLibrary.tsx`, `questions/page.tsx`, `registry.ts`, `QuestionPicker.tsx`, `SectionAiModal.tsx`, `seating/types.ts`, `circleNumber.tsx`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `api()` (e.g. with `Task 4: Client cache, matching hook and usage tags` and `Task 10: Seating page and enrolment tab`) actually correct?**
  _`api()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `FigureInspectors.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07878787878787878 - nodes in this community are weakly interconnected._