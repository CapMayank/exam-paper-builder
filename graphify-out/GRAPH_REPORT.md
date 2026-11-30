# Graph Report - exam-paper-builder  (2026-11-30)

## Corpus Check
- 802 files · ~1,074,099 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 3, .prisma 1, .ico 1)

## Summary
- 5247 nodes · 18929 edges · 161 communities (154 shown, 7 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 827 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a0aa2091`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.tsx
- FigureInspectors.tsx
- blueprintImport.ts
- react
- verify-key/route.ts
- geometry.ts
- package.json
- schoolProfile.ts
- curriculumInit.ts
- syllabusImport.ts
- HttpError
- presets/page.tsx
- time
- layout.ts
- localization/index.ts
- blueprint.ts
- diagram-search.ts
- lib/types.ts
- vitest
- figure-studio/types.ts
- render.ts
- devDependencies
- class-assignment-rbac.test.ts
- batchQuestionIo.ts
- questionValidator.ts
- users/page.tsx
- @playwright/test
- blueprintSetup.ts
- rebalance/route.ts
- compilerOptions
- dependencies
- app/layout.tsx
- prisma.ts
- scripts
- lucide-react
- e2e.mjs
- curriculumTemplates.ts
- BlueprintEditor
- text.ts
- papers.ts
- kindergarten/types.ts
- paperImport.ts
- schemas.ts
- BlueprintTemplate
- MathParser
- QuestionForm.tsx
- session.ts
- server.ts
- questionValidator.ts
- README.md
- exams/[id]/print/page.tsx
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
- api.test.ts
- officialTemplates.ts
- PaperSheets.tsx
- multiset.ts
- gemini.ts
- PrintableSheet.tsx
- BlueprintTemplate
- dto.ts
- registry.ts
- PreviewBox
- sectionTypes.ts
- worksheetPack.ts
- TableModal
- MathRichEditor
- e2e-school.mjs
- exams/types.ts
- Nursery–KG Worksheet Studio — design
- schoolPatterns.ts
- AppShell.tsx
- ref_node_fs
- e2e-live-generation.mjs
- numberGrid.tsx
- paperAutogen.ts
- reset-content.mjs
- WorksheetCanvas.tsx
- ai-paper-review.mjs
- seed-vs-scheme.test.ts
- ExamCalendar.tsx
- e2e-blueprint.mjs
- Gemini API keys and rate limits
- Curriculum and blueprint coverage matrix (MPBSE, session 2026-27)
- curriculumContract.ts
- library.ts
- paperCompletenessEngine.ts
- Phase 1 — Exams, date sheet, calendar, print tracking
- constants.ts
- printZoomFor
- objectBounds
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
- paperDocx.ts
- sequenceChain.tsx
- answerPositions.ts
- sync.ts
- questions/[id]/route.ts
- lucide-react
- registry.ts
- QuestionPicker.tsx
- answerKeyFill.ts
- englishTitles.ts
- api/questions/route.ts
- KeyDisputesBanner.tsx
- orIdentity.ts
- useWorksheet
- numberNeighbours.tsx
- captureSessions.ts
- autoDrawFigures
- External paper prompt: per-type formats, match fix, figures — design
- normalizeQuestionType
- grid.ts
- figureGraph.ts
- precisionChecks.ts
- print-logistics.ts
- Book Figure Capture & Cleanup — Design Doc
- Task 5: Measure and pack in the print preview
- downscaleToJpeg
- verticalSum.tsx
- Similar-question check while writing — design
- Custom KG worksheet activities — design
- detectPaperLanguage
- sentenceBlank.tsx
- fitsHalfWidth
- backup.mjs
- PaperImportModal
- Board-style sections and question numbering
- KG worksheets: smart 2-page fit, side-by-side widths, several cones — design
- Exam Manager — Design
- ai-coverage/route.ts
- KG worksheet editing redesign — design
- KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design
- Prompt: convert a Word question paper into the app's import JSON
- build-printable-maps.mjs
- SubjectWorkspaceDrawer.tsx
- Question types in the 2025-26 annual papers (Nursery, KG I, KG II)
- Printables page — design
- QuestionImportModal
- Classes 1–4 Blueprint Preset & Half-Mark Support — Design
- test-idempotency.ts
- SOURCES.md

## God Nodes (most connected - your core abstractions)
1. `vitest` - 261 edges
2. `HttpError` - 203 edges
3. `react` - 163 edges
4. `api()` - 153 edges
5. `body()` - 123 edges
6. `recordAudit()` - 119 edges
7. `prisma` - 117 edges
8. `route()` - 112 edges
9. `QuestionForm()` - 102 edges
10. `lucide-react` - 101 edges

## Surprising Connections (you probably didn't know these)
- `F. "Figure needed" in the workbench` --references--> `DiagramSearchModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-21-external-prompt-formats-and-figures-design.md → src/components/DiagramSearchModal.tsx
- `Non-goals (phase 1)` --references--> `NewWorksheetModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-27-kg-worksheet-studio-design.md → src/components/NewWorksheetModal.tsx
- `Phases after this (outline only — each gets its own short design)` --references--> `NewWorksheetModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-27-kg-worksheet-studio-design.md → src/components/NewWorksheetModal.tsx
- `1. Shared similarity helper — `src/lib/questionSimilarity.ts`` --references--> `QuestionDuplicateModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-28-similar-question-check-design.md → src/components/QuestionDuplicateModal.tsx
- `Testing` --references--> `QuestionDuplicateModal()`  [INFERRED]
  docs/superpowers/specs/2026-11-28-similar-question-check-design.md → src/components/QuestionDuplicateModal.tsx

## Import Cycles
- 3-file cycle: `src/lib/kindergarten/activities/_shared.tsx -> src/lib/kindergarten/edit-on-page/primitives.tsx -> src/lib/kindergarten/components/ClipartPickerModal.tsx -> src/lib/kindergarten/activities/_shared.tsx`
- 4-file cycle: `src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/constants.ts`
- 5-file cycle: `src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/dto.ts -> src/lib/constants.ts`
- 5-file cycle: `src/lib/blueprint.ts -> src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/blueprint.ts`
- 5-file cycle: `src/lib/constants.ts -> src/lib/localization/index.ts -> src/lib/localization/dictionaries.ts -> src/lib/types.ts -> src/lib/internalChoiceRules.ts -> src/lib/constants.ts`

## Communities (161 total, 7 thin omitted)

### Community 0 - "index.tsx"
Cohesion: 0.08
Nodes (43): Task 1: Uploaded pictures work in every picture field, Task 2: Recent uploads in the picture picker, Part 1: Picture uploads and a bigger library, Part 2: The nine activities, The design, CircleTargetPrint(), newCircleRow(), newItem() (+35 more)

### Community 1 - "FigureInspectors.tsx"
Cohesion: 0.07
Nodes (62): AlignTools(), AxesInspector(), CanvasSizeControls(), CHIP, FractionInspector(), NumInput(), Section(), Seg() (+54 more)

### Community 2 - "blueprintImport.ts"
Cohesion: 0.05
Nodes (63): BlueprintImportModal(), copyExample(), downloadSampleFile(), getTemplateContent(), BlueprintJsonModal(), BlueprintJsonModalProps, flattenSectionGroups(), groupSectionsFromFlat() (+55 more)

### Community 3 - "react"
Cohesion: 0.05
Nodes (56): 1. Studio layout (`/worksheets/[id]`), WorksheetPage(), NewWorksheetModal(), create(), ActivityInspector(), currentWidth(), WIDTH_OPTIONS, withWidth() (+48 more)

### Community 4 - "verify-key/route.ts"
Cohesion: 0.21
Nodes (14): fields, parseOptions(), POST, KEY_CHECK_TYPES, KeyDisagreement, keysAgree(), matchPairs(), mcqLetter() (+6 more)

### Community 5 - "geometry.ts"
Cohesion: 0.06
Nodes (67): AlignMode, angleLabelPos(), angleLabelText(), ArcGeom, arcPoints(), arcThrough(), axesLayout(), boundsCache (+59 more)

### Community 6 - "package.json"
Cohesion: 0.12
Nodes (16): eslintConfig, name, private, version, docx, eslint, eslint-config-next, prisma (+8 more)

### Community 7 - "schoolProfile.ts"
Cohesion: 0.15
Nodes (20): readScope(), useViewScope(), ViewScopeBar(), ALIASES, canonicalSubject(), classLevelOf(), DEFAULT_VIEW_SCOPE, DM (+12 more)

### Community 8 - "curriculumInit.ts"
Cohesion: 0.06
Nodes (53): main(), prisma, handleLoadOfficialTemplate(), register(), ChapterSpec, CLASSES_DATA, SOURCE_DOCS_DATA, STREAMS_CONFIG (+45 more)

### Community 9 - "syllabusImport.ts"
Cohesion: 0.22
Nodes (20): ROLE, getCanonicalSubjectName(), normalizePresetSubject(), ensureLanguageNonChapterUnits(), getLanguageNonChapterUnits(), hasDomainCovered(), isLanguageSubject(), isPrePrimaryClass() (+12 more)

### Community 10 - "HttpError"
Cohesion: 0.05
Nodes (95): Task 1: Capture Session Store & API Routes, server-only, zod, auditSchema, POST, generateSchema, POST, parseBlueprintSchema (+87 more)

### Community 11 - "presets/page.tsx"
Cohesion: 0.10
Nodes (43): blankPreset(), payloadOf(), PresetsPage(), leave(), open(), restoreOrDelete(), save(), select() (+35 more)

### Community 12 - "time"
Cohesion: 0.11
Nodes (25): emit(), layer(), rdp(), simp(), tr(), generate_session_cookie(), run_e2e_tests(), generate_session_cookie() (+17 more)

### Community 13 - "layout.ts"
Cohesion: 0.05
Nodes (66): Board-style Sections and Numbering Implementation Plan, Global Constraints, Review Focus, Task 1: `questionTitle` on blueprint rows, end to end, Task 2: One type-based grouping rule, and the question title printed, Task 3: Part labels (i)… and (क)… without a ceiling, Task 4: Retire SECTION_RELATIVE numbering, Task 5: Question title in the blueprint editor (+58 more)

### Community 14 - "localization/index.ts"
Cohesion: 0.10
Nodes (25): PrintQuestion, PrintSection, BILINGUAL_DICTIONARY, DEVANAGARI_LETTERS, ENGLISH_DICTIONARY, ENGLISH_SECTION_TYPE_MAP, HINDI_DICTIONARY, LOCALES (+17 more)

### Community 15 - "blueprint.ts"
Cohesion: 0.08
Nodes (36): Classes 1–4 Blueprint Preset & Half-Mark Support Implementation Plan, Global Constraints, Review Focus, Task 1: Prisma Schema & Validation Schemas for Half-Marks, Task 2: Blueprint, Match-Column & Half-Mark Logic, adaptRequestSchema, POST, GET (+28 more)

### Community 16 - "diagram-search.ts"
Cohesion: 0.26
Nodes (13): GET, POST, CURATED_DIAGRAMS, CuratedDiagram, DIAGRAM_STOP_WORDS, DiagramCandidate, DiagramEligibility, findEligibleDiagrams() (+5 more)

### Community 17 - "lib/types.ts"
Cohesion: 0.05
Nodes (60): Interface Contracts, M1 (RBAC & Ownership), M2 (Section Enrollment & Print Logistics), react, BlueprintPrintPage(), ChapterRows(), Sheet(), OmrSheetPage() (+52 more)

### Community 18 - "vitest"
Cohesion: 0.07
Nodes (39): react-dom, vitest, answerLinesPlugin, addCompareRow(), compareDefaultConfig(), ComparePanel(), comparePlugin, correctSide() (+31 more)

### Community 19 - "figure-studio/types.ts"
Cohesion: 0.12
Nodes (31): 5.1 Grouping (`groupId`) & Selection Expansion, 5.3 Group / Multi-Select Proportional Resize, 5.4 Object Key-Point Snapping, 5.5 One-Click Copy PNG to Clipboard, 5. Detailed Design, rotateAround(), AngleLabelMode, AngleObj (+23 more)

### Community 20 - "render.ts"
Cohesion: 0.19
Nodes (22): angleGeom, hatchGeometry(), applyStyle(), drawArrowhead(), drawingBox(), drawParallelMarks(), drawStacked(), drawTickLabel() (+14 more)

### Community 21 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, eslint, eslint-config-next, @playwright/test, prisma, tailwindcss, @tailwindcss/turbopack, @types/katex (+6 more)

### Community 22 - "class-assignment-rbac.test.ts"
Cohesion: 0.05
Nodes (54): GET, POST, POST, GET, PATCH, GET, POST, ACTION_TEXT (+46 more)

### Community 23 - "batchQuestionIo.ts"
Cohesion: 0.10
Nodes (36): RFC-4180, BatchImportError, BatchImportOptions, BatchImportReport, BatchIoFormat, BatchParseOptions, ChapterResolver, DuplicateRecord (+28 more)

### Community 24 - "questionValidator.ts"
Cohesion: 0.18
Nodes (29): buildAndValidateGenerationContract(), GenerationContract, getForbiddenDomainsForSubject(), resolveChapterCurriculumContextSync(), resolveChoicePolicyForSlot(), createSubjectContract(), createSubjectContract(), createSubjectContract() (+21 more)

### Community 25 - "users/page.tsx"
Cohesion: 0.10
Nodes (34): nextConfig, next, AssignmentField(), ROLE_BADGE, ROLE_HELP, RoleField(), toPickerClasses(), UsersAdminPage() (+26 more)

### Community 26 - "@playwright/test"
Cohesion: 0.20
Nodes (7): @playwright/test, applySessionCookie(), generateSessionCookie(), json(), View, applySessionCookie(), generateSessionCookie()

### Community 27 - "blueprintSetup.ts"
Cohesion: 0.09
Nodes (42): POST, setupSchema, autoDistributeMarks(), setClassOn(), ApplyRow, applySetup(), DOMAIN_OF, ensureUnitsFor() (+34 more)

### Community 28 - "rebalance/route.ts"
Cohesion: 0.26
Nodes (8): POST, schema, sections, poolable(), POOLABLE_TYPES, poolOf(), PoolSection, rebalanceProblem()

### Community 29 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 30 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, bcryptjs, docx, katex, lucide-react, mathlive, next, @prisma/client (+5 more)

### Community 31 - "app/layout.tsx"
Cohesion: 0.18
Nodes (8): katex, deva, heading, kid, metadata, noto, ui, viewport

### Community 32 - "prisma.ts"
Cohesion: 0.07
Nodes (25): GET, GET, GET, GET, GET, ifNoneMatchMatches(), Handler, generated (+17 more)

### Community 33 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, backup, build, dev, lint, restore, seed, seed:mpbse (+3 more)

### Community 34 - "lucide-react"
Cohesion: 0.06
Nodes (83): Global Constraints, BlueprintsPage(), clearBulk(), remove(), runBulk(), subjectMatches(), BlueprintSetupPage(), apply() (+75 more)

### Community 35 - "e2e.mjs"
Cohesion: 0.14
Nodes (14): add(), call(), fd, forkedItem, itemToReplace, mk(), notImg, origQ (+6 more)

### Community 36 - "curriculumTemplates.ts"
Cohesion: 0.11
Nodes (25): ChapterItem, CustomSchoolTermConfigurator(), CustomSchoolTermConfiguratorProps, attachOfficialSource(), BlueprintTemplateSectionGroup, ChoicePolicy, ChoicePolicyType, Circular465AuditResult (+17 more)

### Community 37 - "BlueprintEditor"
Cohesion: 0.09
Nodes (34): BlueprintEditor(), addQuestionTypeToGroup(), addSectionGroup(), applySchoolPattern(), applyStarterTemplate(), hasExplicitSlotOverride(), isSlotChoiceRequired(), moveSectionGroup() (+26 more)

### Community 38 - "text.ts"
Cohesion: 0.15
Nodes (14): textBoxSize(), renderText(), cssVar(), fontCss(), fontStack(), layoutText(), Measurer, measureWidth() (+6 more)

### Community 39 - "papers.ts"
Cohesion: 0.05
Nodes (93): Constraints & What's Left to Implementation, POST, POST, safeJsonArray(), POST, duplicateSetSchema, POST, parallelSetsSchema (+85 more)

### Community 40 - "kindergarten/types.ts"
Cohesion: 0.03
Nodes (101): Global Constraints, KG Worksheet Studio (phase 1) Implementation Plan, Task 3: Shared editor kit, Task 2: Print body and plugin registration, Global Constraints, KG New Activities and Composable Custom — Implementation Plan, Print, circleTargetDefaultConfig() (+93 more)

### Community 41 - "paperImport.ts"
Cohesion: 0.11
Nodes (27): inferExamTypeFromText(), paper, parse(), BlueprintSectionCandidate, ChapterVerificationResult, extractPaperJsonFromReply(), importedActivityOptions(), importedAttemptCount() (+19 more)

### Community 42 - "schemas.ts"
Cohesion: 0.05
Nodes (62): POST, assertCanEditClass(), DELETE, PATCH, assertCanEditClass(), POST, GET, POST (+54 more)

### Community 43 - "BlueprintTemplate"
Cohesion: 0.14
Nodes (14): Task 3: Update Classes 1–4 Blueprint Preset in `schoolPatterns.ts`, StandardMpbseConfigurator(), StandardMpbseConfiguratorProps, BlueprintTemplateModalProps, BlueprintTemplate, c(), ComponentRole, FormatSkeleton (+6 more)

### Community 45 - "QuestionForm.tsx"
Cohesion: 0.08
Nodes (48): Task 5: Panel in `QuestionForm` and "Save anyway?", Anti-goals, MathToolbar(), defaultSpaceMm(), DRAWING_SPACE, isDrawingType(), labelStyleOf(), PART_LABEL_STYLES (+40 more)

### Community 46 - "session.ts"
Cohesion: 0.12
Nodes (17): Architecture, Code Layout, Feature Inventory, Milestones, Project: Sarvodaya School Examination Portal — Production Business Logic, bcryptjs, POST, codeMatches() (+9 more)

### Community 47 - "server.ts"
Cohesion: 0.12
Nodes (36): DELETE, managers, PATCH, PUT, DELETE, GET, managers, PATCH (+28 more)

### Community 48 - "questionValidator.ts"
Cohesion: 0.10
Nodes (33): cleanChapterTitleForLookup(), getChapterCurriculumSpec(), getRecentGenerationTraces(), recentTraces, isParaphraseOrDuplicateChoice(), evaluateMPBoardStandardCompliance(), MPBoardComplianceReport, MPBoardDimensionScore (+25 more)

### Community 49 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 50 - "exams/[id]/print/page.tsx"
Cohesion: 0.10
Nodes (25): DateSheetPrintPage(), DEFAULT_INSTRUCTIONS, lines(), SERIF, DraftResult, List(), Setup, SetupChecklist() (+17 more)

### Community 54 - "quota-or-choice-regression.test.ts"
Cohesion: 0.16
Nodes (14): STANDARD_CURRICULUM_PRESETS, DRAWING, GK, MINOR_SUBJECT_BOOK_PRESETS, MINOR_SUBJECT_CLASSES, MinorClass, preset(), slug() (+6 more)

### Community 55 - "ui.tsx"
Cohesion: 0.09
Nodes (40): Task 3: Sheet renderer, pages, sidebar, ActivityLogPage(), Filters, OUTCOME_TONE, query(), today(), ExamAuditPage(), ExamPage() (+32 more)

### Community 56 - "internalChoiceRules.ts"
Cohesion: 0.10
Nodes (30): BoardRuleConflictResult, ChoicePaperLike, ChoiceSectionLike, detectBoardRuleConflict(), detectExaminationBoard(), EXAMINATION_PATTERN_REGISTRY, ExaminationPatternRuleSet, ExaminationPatternVersionId (+22 more)

### Community 57 - "QuestionView.tsx"
Cohesion: 0.09
Nodes (48): Block, buildBlocks(), DrawingArea(), extractSectionLetter(), GroupedItemBody(), halfRunRender(), LineBox, AnswerSpace() (+40 more)

### Community 58 - "generatePaperSectionWithGemini"
Cohesion: 0.13
Nodes (26): Task 2: Per-type format catalogue, Task 3: Prompt uses the catalogue and asks for figures, A. Type format catalogue, DEFAULT_DIFFICULTY_PROFILE, DIFFICULTY_PROFILES, DifficultyInput, DifficultyProfile, DifficultyProfileId (+18 more)

### Community 59 - "api"
Cohesion: 0.10
Nodes (26): buildPaperDirectly(), save(), openBuildPaperModal(), ClassesHierarchyPage(), addMissingStandardSubjects(), addSectionToClass(), deleteClass(), deleteSubject() (+18 more)

### Community 60 - "presets.ts"
Cohesion: 0.13
Nodes (28): DELETE, existingCustom(), PATCH, PUT, target(), GET, isManager(), kindOf() (+20 more)

### Community 61 - "subpartExtractor.ts"
Cohesion: 0.19
Nodes (13): essay(), DecomposedSubpartsResult, decomposeStemSubparts(), detectAttemptCount(), DEVANAGARI_CONSONANTS, DEVANAGARI_DIGITS, findSequenceMatches(), isFalsePositiveParenthesis() (+5 more)

### Community 62 - "gemini.ts"
Cohesion: 0.06
Nodes (58): Audit: AI generation failures and paper-builder gaps (2026-11-05), Defects that turn this into user-visible errors, Part 1 — Why AI generation "suddenly" fails, Part 2 — Paper builder: OR question cannot be modified, Part 4 — Full "Generate with AI" run on the audit paper, Root cause: Google moved the `-latest` aliases onto new models with much smaller free quotas, Round 2 — "Unseen passage in a long-answer section" and a full workflow sweep (not committed yet), Suggested fix order (+50 more)

### Community 63 - "custom.tsx"
Cohesion: 0.03
Nodes (139): Custom KG Activity Implementation Plan, Global Constraints, Review Focus, Task 1: Config model and pure helpers, Task 3: Editor, Task 4: Library storage and API, Task 5: Studio wiring, Task 6: End-to-end check in the browser (+131 more)

### Community 64 - "api.test.ts"
Cohesion: 0.11
Nodes (18): POST, POST, POST, schema, GET, GET, managers, POST (+10 more)

### Community 65 - "officialTemplates.ts"
Cohesion: 0.11
Nodes (29): generateScience20Q70MSectionGroups(), LANG, simulate(), written, FormatDef, FormatId, formatIdFor(), FORMATS (+21 more)

### Community 66 - "PaperSheets.tsx"
Cohesion: 0.12
Nodes (28): Task 2: Per-item zoom in worksheet print, header unzoomed, BlankPage(), blockCuts(), clusterLines(), Page(), PaperSheets(), parseWsMin(), renderBlock() (+20 more)

### Community 67 - "multiset.ts"
Cohesion: 0.11
Nodes (27): assert(), runServerChecks(), DEFAULT_SPACE, parseBulkQuestions(), ParsedQuestionItem, DIFFICULTIES, formatQuestionNumber(), bookletPageCount() (+19 more)

### Community 68 - "gemini.ts"
Cohesion: 0.16
Nodes (24): GET, allKeysBlocked(), configuredKeys(), DEFAULT_RPM, Family, interpretRateLimit(), KeyState, KeyStatus (+16 more)

### Community 69 - "PrintableSheet.tsx"
Cohesion: 0.06
Nodes (53): Printables Implementation Plan, Review Focus, Task 1: Sheet registry and option parsing, Task 2: Map data build, Task 4: Verify and commit, ChoiceRow(), NumberField(), PrintablesPage() (+45 more)

### Community 70 - "BlueprintTemplate"
Cohesion: 0.11
Nodes (21): Additional defects found and fixed, Findings, Not done (needs your input before it can be done correctly), Official sources actually read (MPBSE, session 2026-27), Phase 1 Audit: Blueprint, Curriculum and Paper Pipeline, Still open, Template inventory (27 MPBSE + 7 legacy), Update 2: shared marks, components, regeneration (verified against a running server) (+13 more)

### Community 71 - "dto.ts"
Cohesion: 0.06
Nodes (34): @prisma/client, prisma, prisma, prisma, prisma, prisma, prisma, prisma (+26 more)

### Community 72 - "registry.ts"
Cohesion: 0.12
Nodes (24): ADD_MATRA_DEFAULT, addMatraInstruction(), AddMatraWords(), configForMode(), DEFAULTS, hindiMissingDefaultConfig(), HindiMissingPrint(), MATRA_DEFAULT (+16 more)

### Community 73 - "PreviewBox"
Cohesion: 0.08
Nodes (82): Task 4: Rebuild letter & number editors on the kit, Task 5: Rebuild picture & drawing editors on the kit, 2. Shared editor kit (`src/lib/kindergarten/editor-kit/`), Editor (inspector panel), AnswerLinesBody(), AnswerLinesConfig, answerLinesDefaultConfig(), AnswerLinesEditor() (+74 more)

### Community 74 - "sectionTypes.ts"
Cohesion: 0.09
Nodes (37): apply, blueprints(), main(), prisma, questions(), POST, POST, GET (+29 more)

### Community 75 - "worksheetPack.ts"
Cohesion: 0.14
Nodes (22): Task 1: Column split and row model, Task 2: The packer, better(), blankArea(), greedyFill(), Laid, layOut(), LayoutRow (+14 more)

### Community 76 - "TableModal"
Cohesion: 0.22
Nodes (9): TableModal(), handleAddCol(), handleAddRow(), updateDimensions(), buildStatTableLatex(), buildTableLatex(), formatCellForLatex(), TABLE_PRESETS (+1 more)

### Community 77 - "MathRichEditor"
Cohesion: 0.16
Nodes (22): mathlive, installKeyboardCloseButton(), loadMathlive(), MathfieldCtor, MathRichEditor(), buildNodes(), createMath(), createTable() (+14 more)

### Community 78 - "e2e-school.mjs"
Cohesion: 0.36
Nodes (10): aiChecks(), call(), canon(), data, failures, makeQuestion(), norm(), runTemplate() (+2 more)

### Community 79 - "exams/types.ts"
Cohesion: 0.11
Nodes (27): Task 6: Exams list and date-sheet builder, Ambiguous, Candidate, CellPicker(), DateInput(), DateSheetBuilder(), DOT, Open (+19 more)

### Community 80 - "Nursery–KG Worksheet Studio — design"
Cohesion: 0.13
Nodes (14): Answers to builder questions, Approaches considered, Calls made (not asked), Constraints, Goals (phase 1), Hardening after the phase 2–4 review (2026-11-27), Intent, Left to the builder (+6 more)

### Community 81 - "schoolPatterns.ts"
Cohesion: 0.10
Nodes (18): boardSectionHeading(), BoardSectionLang, Group, isSingleObjectiveGroup(), OBJECTIVE_NAME, QUESTION_PREFIXES, regroupObjectiveSections(), SECTION_LETTERS (+10 more)

### Community 82 - "AppShell.tsx"
Cohesion: 0.12
Nodes (20): AppLayout(), LoginPage(), submit(), AcademicSessionSelector(), handleAddCustom(), handleSelectSession(), AcademicSessionSelectorProps, AppShell() (+12 more)

### Community 83 - "ref_node_fs"
Cohesion: 0.16
Nodes (8): prisma, UPLOAD_DIR, GET, TYPE_BY_EXT, EXT_BY_TYPE, POST, UPLOAD_DIR, __dirname

### Community 84 - "e2e-live-generation.mjs"
Cohesion: 0.20
Nodes (9): call(), chapters, grammarSec, passages, passageSec, perChapter, runSection(), tpl (+1 more)

### Community 85 - "numberGrid.tsx"
Cohesion: 0.16
Nodes (27): Task 1: Number grid fills down columns, 3. Number grid — top to bottom, Design, BLANK_OPTIONS, BLANK_PREVIEW, MiniGrid(), numberGridDefaultConfig(), NumberGridEditor() (+19 more)

### Community 86 - "paperAutogen.ts"
Cohesion: 0.10
Nodes (29): componentTitle(), isMultiMatch(), SectionLite, slotComponentKey(), suggestSlotComponents(), extractTestedTerms(), row(), sanskrit (+21 more)

### Community 87 - "reset-content.mjs"
Cohesion: 0.29
Nodes (7): CLASSES, main(), prisma, SECONDARY, SENIOR, sqliteFile(), TABLES

### Community 88 - "WorksheetCanvas.tsx"
Cohesion: 0.19
Nodes (13): Order of work, editOnPageValue(), plugin, FillItem, FillLevel, pageFill(), landingIndex(), PageFillMeter() (+5 more)

### Community 89 - "ai-paper-review.mjs"
Cohesion: 0.29
Nodes (5): [base = "http://localhost:3100", filter = "", out = "paper.txt"], bp, issues, lines, log

### Community 90 - "seed-vs-scheme.test.ts"
Cohesion: 0.38
Nodes (5): active(), byUnit(), canon(), REQUIRED, seeds

### Community 91 - "ExamCalendar.tsx"
Cohesion: 0.17
Nodes (25): File Structure, Task 7: Calendar and day panel, GET, DayPanel(), Bar(), countdown(), ExamCalendar(), READY (+17 more)

### Community 92 - "e2e-blueprint.mjs"
Cohesion: 0.40
Nodes (4): call(), components, item, mk()

### Community 93 - "Gemini API keys and rate limits"
Cohesion: 0.50
Nodes (3): Gemini API keys and rate limits, Things to know, What the app does

### Community 95 - "curriculumContract.ts"
Cohesion: 0.07
Nodes (35): ValidatedQuestionPayload, QuestionType, CBSE_SECONDARY_CODES, CBSE_SENIOR_CODES, ChapterCurriculumSpec, ChoicePolicy, ChoicePolicyType, CLASS_10_SANSKRIT_SPECS (+27 more)

### Community 96 - "library.ts"
Cohesion: 0.19
Nodes (13): Review Focus, Task 2: Library filtering logic, Task 6: Studio layout, Task 7: End-to-end check, Task 12: Bare rendering for every activity, CATEGORY_LABEL, CATEGORY_ORDER, LibraryGroup (+5 more)

### Community 97 - "paperCompletenessEngine.ts"
Cohesion: 0.21
Nodes (7): AcademicBalanceResult, BlueprintComplianceResult, MarksValidationResult, PaperCompletenessInput, PaperCompletenessResult, StructuralCompletenessResult, validatePaperCompleteness()

### Community 98 - "Phase 1 — Exams, date sheet, calendar, print tracking"
Cohesion: 0.23
Nodes (10): Phase 1 — Exams, date sheet, calendar, print tracking, Task 1: Data model and removal of the old Exam Cell, Task 2: Date helpers and class labels, Task 3: Slot status and rollups, Task 4: Grid rules, paper matching and copy layout, Task 5: Server layer and API routes, Task 8: Printable date sheet and signature, Task 9: Ask after printing (+2 more)

### Community 99 - "constants.ts"
Cohesion: 0.08
Nodes (49): Part 3 — AI single-question Replace / Change OR does not follow the full-generation standard, Task 1: Match parser treats an instruction naming both columns as instruction, C. Match parser fix (`src/lib/constants.ts`), Root cause of the match bug (verified by reading the code), AcademicSession, cleanMatchItem(), DerangedMatchColumnResult, derangeMatchColumnPairs() (+41 more)

### Community 100 - "printZoomFor"
Cohesion: 0.22
Nodes (14): Task 3: Packing on the per-item model, 1. Per-activity zoom instead of whole-page zoom (worksheets only), createArrangePlan(), half, heights, start, arrangeForPrint(), inOrderOf() (+6 more)

### Community 101 - "objectBounds"
Cohesion: 0.10
Nodes (31): Figure Studio Enhancements Implementation Plan, Global Constraints, Review Focus, Self-Review, Task 2: Grouping & Marquee Selection Helpers (`geometry.ts`, `studio.test.ts`), Task 3: Proportional Group Scaling & Object Key-Point Snapping (`geometry.ts`, `studio.test.ts`), Task 4: Wire Grouping, Marquee, Group Resize, Snapping, and Copy PNG into UI (`ObjectInspectors.tsx`, `FigureStudio.tsx`), 1. Intent & Why (+23 more)

### Community 102 - "external-type-formats.test.ts"
Cohesion: 0.21
Nodes (15): roundTrip(), stringValues(), TYPES, activityFormat(), AR_OPTIONS, base(), CLIPART_IDS, columnNames() (+7 more)

### Community 103 - "worksheet.ts"
Cohesion: 0.15
Nodes (22): Task 3: `autoArrange` field and bulk reorder API, Phase 2 — power editing (built 2026-11-27), DELETE, patchSchema, PUT, addSchema, POST, PUT (+14 more)

### Community 105 - "QuestionDto"
Cohesion: 0.08
Nodes (51): Review Focus, Task 1: Shared similarity helper, Task 2: Lean text list endpoint with ETag, Task 3: `ids=` on `GET /api/questions`, Task 4: Client cache, matching hook and usage tags, Task 6: Wire the picker, Task 7: Check it in the app, 4. The panel in `QuestionForm` (+43 more)

### Community 106 - "countItems.tsx"
Cohesion: 0.05
Nodes (100): Global Constraints, KG Editing Redesign Implementation Plan, Review Focus, Task 10: Browser check, Task 1: Edit-on-page toolkit and panel controls, Task 2: Studio wiring, Task 4: Custom activity on the page and its panel, Tasks 5–9: First-wave built-in activities (+92 more)

### Community 107 - "BookFigureModal.tsx"
Cohesion: 0.10
Nodes (27): Book Figure Capture & Cleanup Implementation Plan, Global Constraints, Review Focus, Task 2: Pure Canvas Book-Scan Filter & Sizing Utilities, Task 3: Install `qrcode` & Build Mobile Capture Page (`/capture/[token]`), Task 4: Build `BookFigureModal` (4 Inputs + Crop, Rotate, Whiteout Brush & Book Scan Filter), Task 5: Integrate `BookFigureModal` into `QuestionForm.tsx`, qrcode (+19 more)

### Community 108 - "FourLineGuide.tsx"
Cohesion: 0.19
Nodes (18): Task 7: Copy the spelling (#4), BoxRows(), DEVA, FourLineGuide(), FourLineGuideProps, isDevanagari(), LATIN, Letters() (+10 more)

### Community 109 - "lib/types.ts"
Cohesion: 0.04
Nodes (54): External Prompt Formats, Match Fix & Figures Implementation Plan, File Structure, Global Constraints, Review Focus, Task 5: Store the figure brief, expose it, keep it in sync on PATCH, Task 7: "Figure needed" and "Auto-drawn" in the workbench, AUTOSAVE_REQUIRED, Bar() (+46 more)

### Community 110 - "FigureInspectors.tsx"
Cohesion: 0.12
Nodes (32): Task 1: Schema & Custom Fraction Shading (`types.ts`, `fractions.ts`, `render.ts`, `FigureInspectors.tsx`), 5.2 Custom Fraction Shading (`shadedCells`), AlignMode, decompose(), FRACTION_PRESETS, FractionCellPicker(), FractionField(), LABEL (+24 more)

### Community 111 - "drawForNumber.tsx"
Cohesion: 0.28
Nodes (15): allNumbers(), autoInstruction(), autoInstructionFor(), drawBoxSize(), DrawForNumberBody(), DrawForNumberConfig, drawForNumberDefaultConfig(), drawForNumberPlugin (+7 more)

### Community 112 - "paperDocx.ts"
Cohesion: 0.13
Nodes (36): FigureOptionGrid(), optionLabel(), canonicalMcqAnswer(), cleanOptionText(), formatMarksLabel(), normalizeMcqAnswer(), optionAt(), DocxTextStyle (+28 more)

### Community 113 - "sequenceChain.tsx"
Cohesion: 0.14
Nodes (31): Task 9: Chain, ranges and rows of ten (#6), Task 6: Smarter Auto half-width rules, applyChainRange(), BalloonsFigure(), chainFromRange(), chunks(), Entry, evenRows() (+23 more)

### Community 114 - "answerPositions.ts"
Cohesion: 0.10
Nodes (28): AnswerKeyPanel(), paperPositionReport(), paperPositionUnits(), formatMatchKey(), MatchChange, matchHasOppositePair(), MatchUnit, mcqAnswerIndex() (+20 more)

### Community 115 - "sync.ts"
Cohesion: 0.17
Nodes (11): Exam Manager Implementation Plan, Global Constraints, Phase 2 — Setup flow and date sync, Review Focus, Task 10: Exam dates flow into papers, Task 11: Setup checklist — blueprints and drafts, Task 12: End-to-end test, cellDuration() (+3 more)

### Community 116 - "questions/[id]/route.ts"
Cohesion: 0.15
Nodes (23): POST, POST, POST, DELETE, GET, PATCH, placedInSelect, PUT (+15 more)

### Community 117 - "lucide-react"
Cohesion: 0.07
Nodes (43): lucide-react, QuestionExportModal(), AnswerKeyFill, FillState, getMarksRubric(), QuestionSolutionItem(), AIPaperAuditModalProps, AIPaperGeneratorModal() (+35 more)

### Community 118 - "registry.ts"
Cohesion: 0.04
Nodes (73): ArrangeBody(), ArrangeMode, ArrangeOrderConfig, arrangeOrderDefaultConfig(), arrangeOrderPlugin, ArrangePrint(), ArrangeRow, hindiUnjumblePlugin (+65 more)

### Community 119 - "QuestionPicker.tsx"
Cohesion: 0.08
Nodes (41): Global Constraints, Similar-Question Check Implementation Plan, Pager(), pageWindow(), QuestionsPage(), handleBulkUpdateDifficulty(), remove(), PaperQuestionEditModal() (+33 more)

### Community 120 - "answerKeyFill.ts"
Cohesion: 0.20
Nodes (19): bank(), AnswerNeed, AnswerSource, blank(), FillFailure, fillMissingAnswers(), FillResult, findMissingAnswer() (+11 more)

### Community 121 - "englishTitles.ts"
Cohesion: 0.29
Nodes (11): anglicizeStoredTitles(), ENGLISH_BY_HINDI, englishName(), englishPresets(), englishSeed(), englishTitle(), englishTitleFor(), isLanguageSubjectName() (+3 more)

### Community 122 - "api/questions/route.ts"
Cohesion: 0.10
Nodes (25): blueprintListInclude, GET, GET, GET, DELETE, GET, PATCH, GET (+17 more)

### Community 123 - "KeyDisputesBanner.tsx"
Cohesion: 0.30
Nodes (11): KeyDisputesBanner(), acceptChecked(), KeyCheckReport, AnswerStageResult, checkedAnswerAsKey(), dismissKeyDispute(), KEY_DISPUTES_EVENT, loadKeyDisputes() (+3 more)

### Community 124 - "orIdentity.ts"
Cohesion: 0.32
Nodes (11): bodyKey(), contentKey(), norm(), parseArray(), PartLike, partsKey(), questionBodiesDiffer(), QuestionBodyLike (+3 more)

### Community 125 - "useWorksheet"
Cohesion: 0.07
Nodes (41): 1. The layout model: rows of full or two-column blocks, 2. The packer: choosing the order, 3. When packing runs and how the order is saved, 4. Shrinking, 5. The "Arrange automatically" switch, 6. Numbers, Anti-goals (would make it a failure even if it "works"), Approaches considered (+33 more)

### Community 126 - "numberNeighbours.tsx"
Cohesion: 0.15
Nodes (18): NumberCompareSignBody(), NumberCompareSignConfig, numberCompareSignDefaultConfig(), numberCompareSignPlugin, NumberCompareSignPrint(), signOf(), answerOf(), Box() (+10 more)

### Community 127 - "captureSessions.ts"
Cohesion: 0.28
Nodes (16): POST, ALLOWED_TYPES, GET, POST, binPath(), consumeCaptureSessionImage(), createCaptureSession(), deleteSessionFiles() (+8 more)

### Community 128 - "autoDrawFigures"
Cohesion: 0.11
Nodes (21): Task 6: Auto-draw after import, E. Auto-draw (approach 3), crc32(), crcTable, embedSceneInPng(), extractSceneFromPng(), isPng(), makeTextChunk() (+13 more)

### Community 129 - "External paper prompt: per-type formats, match fix, figures — design"
Cohesion: 0.12
Nodes (15): Task 4: Importer reads `figure` and warns on missing figures, Anti-goals, Approaches considered, B. Prompt changes (`externalPaperPrompt.ts`), Constraints, D. Figures through import, Design, External paper prompt: per-type formats, match fix, figures — design (+7 more)

### Community 130 - "normalizeQuestionType"
Cohesion: 0.29
Nodes (12): blueprint, chapters, matchQuestion(), mcqs, paper(), getQuestionTypeTier(), importedQuestionMarks(), importedQuestionUnits() (+4 more)

### Community 131 - "grid.ts"
Cohesion: 0.23
Nodes (12): POST, formatDMY(), checkAddClass(), checkAddDate(), checkCellSubjects(), checkMoveDate(), CopiedLayout, copyLayout() (+4 more)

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

### Community 136 - "Task 5: Measure and pack in the print preview"
Cohesion: 0.22
Nodes (9): Global Constraints, Review Focus, Task 4: Print draws half-width runs as balanced columns, Task 5: Measure and pack in the print preview, Task 6: Studio switch, studio columns, and the Arrange-to-fit button, Task 7: Browser verification, Worksheet Auto-Pack Implementation Plan, SheetsInfo (+1 more)

### Community 137 - "downscaleToJpeg"
Cohesion: 0.40
Nodes (4): downscaleToJpeg(), MobileCapturePage(), handleFile(), Stage

### Community 138 - "verticalSum.tsx"
Cohesion: 0.20
Nodes (15): CarryBoxes, carryColumns(), HEADERS, INSTRUCTIONS, SIGNS, SumBlock(), sumColumns(), sumResult() (+7 more)

### Community 139 - "Similar-question check while writing — design"
Cohesion: 0.12
Nodes (16): 1. Shared similarity helper — `src/lib/questionSimilarity.ts`, 2. Lean text list — new `GET /api/questions/texts?bookId=…`, 3. Details for the top matches — `ids=` on the existing `GET /api/questions`, 5. Wiring in `QuestionPicker`, 6. "Save anyway?", 7. Question Bank page, Anti-goals (would make this a failure even if it works), Approaches considered (+8 more)

### Community 140 - "Custom KG worksheet activities — design"
Cohesion: 0.12
Nodes (15): Anti-goals, Approaches considered, Cells and repetition, Config shape, Constraints, Custom KG worksheet activities — design, Decisions after review (author's calls — check these), Goals (+7 more)

### Community 141 - "detectPaperLanguage"
Cohesion: 0.08
Nodes (45): SolutionsPage(), validationError(), AnswerKeyRow, answerKeyRows(), AnswerStatus, countLeaves(), preview(), questionAnswerStatus() (+37 more)

### Community 142 - "sentenceBlank.tsx"
Cohesion: 0.17
Nodes (13): Blank(), hindiSentenceBlankPlugin, SentenceBlankBody(), SentenceBlankConfig, sentenceBlankDefaultConfig(), sentenceBlankPlugin, SentenceBlankPrint(), SentenceBlankRow (+5 more)

### Community 143 - "fitsHalfWidth"
Cohesion: 0.24
Nodes (9): Global Constraints, KG Smart Fit, Widths and Several Figures — Implementation Plan, Review Focus, Task 4: Studio page meter, Task 5: Width override, Task 7: Several figures in the chain, Task 8: External formats, Task 9: Browser check (+1 more)

### Community 144 - "backup.mjs"
Cohesion: 0.14
Nodes (11): BACKUP_DIR, includeEnv, KEEP, main(), ROOT, sqliteFile(), apply, m (+3 more)

### Community 145 - "PaperImportModal"
Cohesion: 0.24
Nodes (4): PaperImportModal(), handleImport(), startAutoDraw(), writeAnswerKey()

### Community 146 - "Board-style sections and question numbering"
Cohesion: 0.29
Nodes (6): Approaches considered, Board-style sections and question numbering, Goals / non-goals / anti-goals, Left to the builder, What a paper looks like (decided), Why

### Community 147 - "KG worksheets: smart 2-page fit, side-by-side widths, several cones — design"
Cohesion: 0.15
Nodes (12): 2. Widths, 3. Several figures (chain), Anti-goals, Approaches considered, Calls made during the builder check (correct any), Constraints, Goals, KG worksheets: smart 2-page fit, side-by-side widths, several cones — design (+4 more)

### Community 148 - "Exam Manager — Design"
Cohesion: 0.15
Nodes (12): Anti-goals (failure even if it works), Approaches considered, Behaviour details decided, Constraints, Data model (chosen shape; field details are the builder's), Exam Manager — Design, Goals, Left to the builder (+4 more)

### Community 149 - "ai-coverage/route.ts"
Cohesion: 0.22
Nodes (10): AICoverageModal(), apply(), ApplyResult, CONFIDENCES, CoverageConfidence, CoverageItem, CoverageReport, describeSkips() (+2 more)

### Community 150 - "KG worksheet editing redesign — design"
Cohesion: 0.14
Nodes (13): Anti-goals, Approaches considered, Constraints, Custom activity, rebuilt, Decisions after review (author's calls — check these), Decisions taken with the user, First-wave activities: what moves to the page, what stays in the panel, Goals (+5 more)

### Community 151 - "KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design"
Cohesion: 0.18
Nodes (10): Anti-goals, Approaches considered, Calls made during the builder check (correct any), Constraints, Goals, KG worksheets: nine missing activities, picture uploads, and activities-as-blocks in Custom — design, Left to the builder, Non-goals (+2 more)

### Community 152 - "Prompt: convert a Word question paper into the app's import JSON"
Cohesion: 0.22
Nodes (8): Every question object, Figures, diagrams, graphs, maps, Final check before replying, Kindergarten / nursery papers only (picture activities), OR / internal choice (अथवा), Prompt: convert a Word question paper into the app's import JSON, Question types — pick exactly one of these for "type", Reply format

### Community 153 - "build-printable-maps.mjs"
Cohesion: 0.22
Nodes (7): countries, out, outline, q(), rivers, states, src()

### Community 154 - "SubjectWorkspaceDrawer.tsx"
Cohesion: 0.43
Nodes (5): COMMON_FORMULA_SNIPPETS, FormulaSnippet, InstructionPreset, STANDARD_INSTRUCTION_PRESETS, SubjectWorkspaceDrawerProps

### Community 155 - "Question types in the 2025-26 annual papers (Nursery, KG I, KG II)"
Cohesion: 0.25
Nodes (7): Built, English, Hindi, Maths, Missing types, grouped into what could be built, Paper layout (all nine papers), Question types in the 2025-26 annual papers (Nursery, KG I, KG II)

### Community 156 - "Printables page — design"
Cohesion: 0.29
Nodes (6): Approaches considered, Decisions, Goals / non-goals, Intent, Left to the builder, Printables page — design

### Community 157 - "QuestionImportModal"
Cohesion: 0.50
Nodes (3): QuestionImportModal(), handleFileChange(), validateContent()

### Community 158 - "Classes 1–4 Blueprint Preset & Half-Mark Support — Design"
Cohesion: 0.40
Nodes (4): Approaches Considered, Classes 1–4 Blueprint Preset & Half-Mark Support — Design, Goals & Non-Goals, Intent & Why

### Community 159 - "test-idempotency.ts"
Cohesion: 0.67
Nodes (3): getCounts(), main(), prisma

## Knowledge Gaps
- **10 isolated node(s):** `@tailwindcss/turbopack`, `@types/katex`, `@types/node`, `@types/qrcode`, `@types/react` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1407 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `vitest` to `index.tsx`, `blueprintImport.ts`, `react`, `verify-key/route.ts`, `package.json`, `schoolProfile.ts`, `curriculumInit.ts`, `syllabusImport.ts`, `layout.ts`, `localization/index.ts`, `blueprint.ts`, `diagram-search.ts`, `lib/types.ts`, `figure-studio/types.ts`, `class-assignment-rbac.test.ts`, `batchQuestionIo.ts`, `questionValidator.ts`, `blueprintSetup.ts`, `rebalance/route.ts`, `prisma.ts`, `curriculumTemplates.ts`, `BlueprintEditor`, `papers.ts`, `kindergarten/types.ts`, `paperImport.ts`, `schemas.ts`, `QuestionForm.tsx`, `session.ts`, `questionValidator.ts`, `exams/[id]/print/page.tsx`, `quota-or-choice-regression.test.ts`, `QuestionView.tsx`, `generatePaperSectionWithGemini`, `presets.ts`, `subpartExtractor.ts`, `gemini.ts`, `custom.tsx`, `api.test.ts`, `officialTemplates.ts`, `PaperSheets.tsx`, `multiset.ts`, `gemini.ts`, `PrintableSheet.tsx`, `BlueprintTemplate`, `dto.ts`, `registry.ts`, `PreviewBox`, `sectionTypes.ts`, `worksheetPack.ts`, `TableModal`, `exams/types.ts`, `schoolPatterns.ts`, `ref_node_fs`, `numberGrid.tsx`, `paperAutogen.ts`, `WorksheetCanvas.tsx`, `seed-vs-scheme.test.ts`, `ExamCalendar.tsx`, `curriculumContract.ts`, `library.ts`, `paperCompletenessEngine.ts`, `Phase 1 — Exams, date sheet, calendar, print tracking`, `constants.ts`, `printZoomFor`, `external-type-formats.test.ts`, `worksheet.ts`, `QuestionDto`, `countItems.tsx`, `BookFigureModal.tsx`, `lib/types.ts`, `drawForNumber.tsx`, `paperDocx.ts`, `sequenceChain.tsx`, `answerPositions.ts`, `sync.ts`, `questions/[id]/route.ts`, `lucide-react`, `registry.ts`, `QuestionPicker.tsx`, `answerKeyFill.ts`, `englishTitles.ts`, `api/questions/route.ts`, `KeyDisputesBanner.tsx`, `orIdentity.ts`, `useWorksheet`, `numberNeighbours.tsx`, `captureSessions.ts`, `autoDrawFigures`, `normalizeQuestionType`, `grid.ts`, `figureGraph.ts`, `print-logistics.ts`, `verticalSum.tsx`, `detectPaperLanguage`, `sentenceBlank.tsx`, `ai-coverage/route.ts`?**
  _High betweenness centrality (0.204) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `HttpError` (e.g. with `Task 1: Capture Session Store & API Routes` and `Task 4: Library storage and API`) actually correct?**
  _`HttpError` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `@tailwindcss/turbopack`, `@types/katex`, `@types/node` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0798076923076923 - nodes in this community are weakly interconnected._
- **Why does `react` connect `lib/types.ts` to `index.tsx`, `FigureInspectors.tsx`, `blueprintImport.ts`, `react`, `package.json`, `schoolProfile.ts`, `downscaleToJpeg`, `verticalSum.tsx`, `presets/page.tsx`, `detectPaperLanguage`, `vitest`, `ai-coverage/route.ts`, `users/page.tsx`, `SubjectWorkspaceDrawer.tsx`, `lucide-react`, `curriculumTemplates.ts`, `papers.ts`, `kindergarten/types.ts`, `BlueprintTemplate`, `QuestionForm.tsx`, `exams/[id]/print/page.tsx`, `ui.tsx`, `QuestionView.tsx`, `generatePaperSectionWithGemini`, `custom.tsx`, `PaperSheets.tsx`, `PrintableSheet.tsx`, `PreviewBox`, `MathRichEditor`, `exams/types.ts`, `AppShell.tsx`, `numberGrid.tsx`, `WorksheetCanvas.tsx`, `ExamCalendar.tsx`, `QuestionDto`, `countItems.tsx`, `BookFigureModal.tsx`, `FourLineGuide.tsx`, `lib/types.ts`, `FigureInspectors.tsx`, `drawForNumber.tsx`, `sequenceChain.tsx`, `lucide-react`, `QuestionPicker.tsx`, `KeyDisputesBanner.tsx`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `api()` (e.g. with `Task 4: Client cache, matching hook and usage tags` and `Constraints`) actually correct?**
  _`api()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `FigureInspectors.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07155399473222125 - nodes in this community are weakly interconnected._