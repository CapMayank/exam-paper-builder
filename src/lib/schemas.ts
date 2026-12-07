import { z } from "zod";
import { COGNITIVE_LEVELS } from "./questionTagging";
import {
  DEFAULT_ACADEMIC_SESSION,
  DEFAULT_MARKS_STYLE,
  DEFAULT_NUMBERING_STYLE,
  DEFAULT_PRINT_DENSITY,
  DIFFICULTIES,
  EXAM_TYPES,
  LAYOUTS,
  MARKS_STYLES,
  MAX_OPTIONS,
  MIN_OPTIONS,
  NUMBERING_STYLES,
  retiredNumberingStyle,
  PRINT_DENSITIES,
  QUESTION_TYPES,
  USER_ROLES,
} from "./constants";

const text = (max = 200) => z.string().trim().min(1, "required").max(max);

export const registerSchema = z.object({
  name: text(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "at least 8 characters").max(100),
  schoolCode: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

/** One class a teacher looks after; subject "" = Class In-charge. */
export const classAssignmentSchema = z.object({
  className: z.string().trim().min(1).max(60),
  subject: z.string().trim().max(80).default(""),
});
const assignmentList = z.array(classAssignmentSchema).max(60);

export const userCreateSchema = z.object({
  name: text(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6, "at least 6 characters").max(100),
  role: z.enum(USER_ROLES).default("TEACHER"),
  assignments: assignmentList.default([]),
});

export const userUpdateSchema = z.object({
  name: text(80).optional(),
  role: z.enum(USER_ROLES).optional(),
  /** Replaces the whole set when present. */
  assignments: assignmentList.optional(),
  active: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(6, "New password must be at least 6 characters").max(100),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export const userProfileUpdateSchema = z.object({
  name: text(80).optional(),
});


export const sectionDetailSchema = z.object({
  name: z.string().trim().min(1).max(20),
  studentCount: z.number().int().min(1).max(500).default(40),
});

export const sectionItemSchema = z.union([
  z.string().trim().min(1).max(20),
  sectionDetailSchema,
]);

export const academicClassSchema = z.object({
  name: text(40),
  displayOrder: z.number().int().min(-10).max(100).optional(),
  stream: z.string().trim().max(40).optional().default(""),
  academicSession: z.string().trim().max(40).optional().default(DEFAULT_ACADEMIC_SESSION),
  sections: z.array(sectionItemSchema).optional().default(["A"]),
  subjects: z
    .array(
      z.object({
        name: text(80),
        code: z.string().trim().max(40).optional().default(""),
      })
    )
    .optional(),
});

export const classSubjectSchema = z.object({
  name: text(80),
  code: z.string().trim().max(40).optional().default(""),
});

export const patchClassSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  stream: z.string().trim().max(40).optional(),
  sections: z.array(sectionItemSchema).optional(),
  addSubject: classSubjectSchema.optional(),
  updateSubject: z
    .object({
      id: z.string().min(1),
      name: z.string().trim().min(1).max(80),
      code: z.string().trim().max(40).optional().default(""),
    })
    .optional(),
  removeSubjectId: z.string().min(1).optional(),
});

export const bookSchema = z.object({
  title: text(),
  subject: text(80),
  className: text(40),
  academicSession: z.string().trim().max(40).optional().default(DEFAULT_ACADEMIC_SESSION),
});
export const chapterSchema = z.object({ number: z.number().int().min(1).max(999), title: text() });

export type SubPartInput = {
  id?: string;
  label: string;
  text: string;
  marks: number;
  answer?: string;
  options?: string[];
  subparts?: SubPartInput[];
};

export const subPartSchema: z.ZodType<SubPartInput> = z.lazy(() =>
  z.object({
    id: z.string().optional(),
    label: z.string().trim().min(1, "Subpart label required (e.g. (a), (i))").max(20),
    text: z.string().trim().min(1, "Subpart text required").max(3000),
    // parts of a small question share its marks: four blanks in a 2-mark question carry ½ each
    marks: z.number().min(0.25, "Marks must be at least ¼").max(50).multipleOf(0.25, "Marks go in steps of ¼"),
    answer: z.string().trim().max(3000).optional().default(""),
    options: z.array(z.string().trim().min(1).max(500)).max(MAX_OPTIONS).optional().default([]),
    subparts: z.array(subPartSchema).optional().default([]),
  })
);

/** The stored name of an uploaded figure (a UUID plus image extension), never a path. */
const imageFileName = z.string().regex(/^[a-f0-9-]{36}\.(png|jpg|jpeg|webp|gif|svg)$/);

export const questionSchema = z
  .object({
    bookId: z.string().min(1),
    chapterId: z.string().min(1),
    type: z.enum(QUESTION_TYPES),
    text: text(5000),
    options: z.array(z.string().max(60000)).default([]),
    subparts: z.array(subPartSchema).optional().default([]),
    attemptCount: z.number().int().min(1).max(100).optional(),
    answer: z.string().max(5000).default(""),
    difficulty: z.enum(DIFFICULTIES).default("MEDIUM"),
    /** Skill of the school grid (Knowledge / Understanding / Applying / HOTS), stored as a Bloom level. */
    cognitiveLevel: z.enum(COGNITIVE_LEVELS).nullable().optional(),
    imagePath: imageFileName.nullable().default(null),
    spaceMm: z.number().int().min(0).max(250).default(0),
    showGrid: z.boolean().default(false),
    /** Shared id for the sub-questions of one passage; they can only be placed in a passage section. */
    passageGroupId: z.string().trim().min(1).max(64).nullable().optional(),
  })
  .superRefine((q, ctx) => {
    if (q.type === "MCQ" || q.type === "ASSERTION_REASON") {
      if (q.options.length < MIN_OPTIONS) {
        ctx.addIssue({ code: "custom", path: ["options"], message: `MCQ needs at least ${MIN_OPTIONS} options` });
      }
      if (q.options.length > MAX_OPTIONS) {
        ctx.addIssue({ code: "custom", path: ["options"], message: `MCQ cannot have more than ${MAX_OPTIONS} options` });
      }
    }
    if (q.type === "MATCH_COLUMN" && q.options.length < MIN_OPTIONS) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: `Match the column needs at least ${MIN_OPTIONS} matching pairs`,
      });
    }
  });

export const questionPatchSchema = z.object({
  text: text(5000).optional(),
  options: z.array(z.string().max(60000)).optional(),
  subparts: z.array(subPartSchema).optional(),
  attemptCount: z.number().int().min(1).max(100).optional(),
  answer: z.string().max(5000).optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  cognitiveLevel: z.enum(COGNITIVE_LEVELS).nullable().optional(),
  spaceMm: z.number().int().min(0).max(250).optional(),
  showGrid: z.boolean().optional(),
  passageGroupId: z.string().trim().min(1).max(64).nullable().optional(),
  /** The question's figure: an uploaded file name, or null to remove it. */
  imagePath: imageFileName.nullable().optional(),
  /** The figure was drawn by AI and still needs the teacher's check (false = "Looks right"). */
  figureAutoDrawn: z.boolean().optional(),
});

export const blueprintSchema = z.object({
  name: text(),
  bookId: z.string().min(1),
  academicSession: z.string().trim().max(40).optional().default(DEFAULT_ACADEMIC_SESSION),
  examType: z.enum(EXAM_TYPES),
  durationMin: z.number().int().min(5).max(600),
  subjectCode: z.string().trim().max(40).optional().default(""),
  language: z.enum(["en", "hi", "sa", "bilingual"]).optional().default("en"),
  curriculumMode: z.enum(["STANDARD_MPBSE", "CUSTOM_SCHOOL", "BLANK_CUSTOM"]).optional().default("BLANK_CUSTOM"),
  curriculumTemplateId: z.string().nullable().optional(),
  curriculumVariantId: z.string().nullable().optional(),
  verificationStatus: z.enum(["UNVERIFIED", "SOURCE_CITED"]).optional(),
  sourceRef: z.string().trim().max(500).optional(),
  textbookVariant: z.string().trim().max(200).optional(),
  blueprintVersion: z.string().trim().max(50).optional(),
  componentsJson: z.string().max(20000).optional(),
  chapters: z.array(z.object({ chapterId: z.string().min(1), marks: z.number().min(0).max(1000), unitKey: z.string().trim().max(60).optional().default(""), unitTitle: z.string().trim().max(200).optional().default("") })),
  sections: z
    .array(
      z.object({
        id: z.string().optional(),
        title: text(100),
        instructions: z.string().trim().max(500).default(""),
        type: z.enum(QUESTION_TYPES),
        count: z.number().int().min(1).max(100),
        marksEach: z.number().positive().max(100),
        orChoiceMode: z.enum(["BOARD_DEFAULT", "REQUIRED", "NOT_REQUIRED"]).default("BOARD_DEFAULT"),
        orAlternativeCount: z.number().int().min(0).max(5).default(1),
        orSlotsJson: z.string().default("[]"),
        allowedTypesJson: z.string().max(2000).default("[]"),
        slotPlanJson: z.string().max(4000).default("[]"),
        questionTitle: z.string().trim().max(300).default(""),
        role: z.enum(["STANDARD", "PASSAGE", "GRAMMAR", "WRITING", "LITERATURE"]).default("STANDARD"),
        groupKey: z.string().trim().max(100).default(""),
      }),
    )
    .max(50),
});

export const paperCreateSchema = z.object({
  title: text(),
  blueprintId: z.string().min(1),
  examType: z.enum(EXAM_TYPES).optional(),
  layout: z.enum(LAYOUTS),
  schoolName: text(120),
  examDate: z.string().max(40).default(""),
  paperSet: z.string().max(40).default(""),
  subjectCode: z.string().max(40).default(""),
  language: z.enum(["en", "hi", "sa", "bilingual"]).optional().default("en"),
  generalInstructions: z.string().max(5000).default(""),
  academicSession: z.string().max(40).default(DEFAULT_ACADEMIC_SESSION),
  schoolLogo: z.string().nullable().optional().default(null),
  logoPath: z.string().nullable().optional().default(null),
  printDensity: z.enum(PRINT_DENSITIES).default(DEFAULT_PRINT_DENSITY),
  twoColumn: z.boolean().default(false),
  targetPages: z.number().int().min(1).max(100).nullable().optional().default(null),
  numberingStyle: z.preprocess(retiredNumberingStyle, z.enum(NUMBERING_STYLES).default(DEFAULT_NUMBERING_STYLE)),
  marksStyle: z.enum(MARKS_STYLES).default(DEFAULT_MARKS_STYLE),
  showCandidateDetails: z.boolean().default(true),
  showSignatures: z.boolean().default(false),
  securityWatermark: z.boolean().default(false),
  watermarkText: z.string().max(100).default(""),
});

export const paperUpdateSchema = z
  .object({
    title: text(),
    examType: z.enum(EXAM_TYPES),
    layout: z.enum(LAYOUTS),
    schoolName: text(120),
    examDate: z.string().max(40),
    paperSet: z.string().max(40),
    subjectCode: z.string().max(40),
    language: z.enum(["en", "hi", "sa", "bilingual"]),
    generalInstructions: z.string().max(5000),
    status: z.enum(["DRAFT", "FINAL"]),
    academicSession: z.string().max(40),
    schoolLogo: z.string().nullable(),
    logoPath: z.string().nullable(),
    printDensity: z.enum(PRINT_DENSITIES),
    twoColumn: z.boolean(),
    targetPages: z.number().int().min(1).max(100).nullable(),
    numberingStyle: z.preprocess(retiredNumberingStyle, z.enum(NUMBERING_STYLES)),
    marksStyle: z.enum(MARKS_STYLES),
    showCandidateDetails: z.boolean(),
    showSignatures: z.boolean(),
    securityWatermark: z.boolean(),
    watermarkText: z.string().max(100),
    autoArrange: z.boolean(),
  })
  .partial();

export const snapshotCreateSchema = z.object({
  name: z.string().trim().min(1, "Snapshot name is required").max(100),
});

export const snapshotPayloadSchema = z.object({
  paperId: z.string().min(1),
  title: z.string().min(1),
  layout: z.enum(LAYOUTS),
  schoolName: z.string().min(1),
  examDate: z.string(),
  paperSet: z.string(),
  subjectCode: z.string(),
  language: z.enum(["en", "hi", "sa", "bilingual"]).optional().default("en"),
  generalInstructions: z.string(),
  academicSession: z.string(),
  logoPath: z.string().nullable().optional(),
  schoolLogo: z.string().nullable().optional(),
  printDensity: z.enum(PRINT_DENSITIES),
  twoColumn: z.boolean(),
  targetPages: z.number().int().min(1).max(100).nullable().optional(),
  numberingStyle: z.preprocess(retiredNumberingStyle, z.enum(NUMBERING_STYLES)),
  marksStyle: z.enum(MARKS_STYLES),
  showCandidateDetails: z.boolean(),
  showSignatures: z.boolean(),
  items: z.array(
    z.object({
      sectionId: z.string().min(1),
      position: z.number().int().min(0),
      questionId: z.string().min(1),
      orQuestionId: z.string().nullable().optional(),
    }),
  ),
  timestamp: z.string(),
});

export const addItemSchema = z.object({
  sectionId: z.string().min(1),
  questionId: z.string().min(1),
  orQuestionId: z.string().nullable().optional(),
  /** match question in a class 8 and below one-mark section: marks per pair, 1 or 0.5 */
  pairMarks: z.number().optional(),
});
export const moveItemSchema = z.object({ direction: z.enum(["up", "down"]) });
export const replaceItemSchema = z.object({
  replaceWithQuestionId: z.string().min(1),
  orQuestionId: z.string().nullable().optional(),
});
export const editPaperItemSchema = z.object({
  mode: z.enum(["UPDATE_MASTER", "FORK_COPY"]),
  /** Which question of the slot is edited: the main one, or its internal-choice alternative (OR / अथवा). */
  target: z.enum(["primary", "or"]).default("primary"),
  question: questionSchema,
});

/** A YYYY-MM-DD that is a real calendar date (rejects 2026-13-45 and 2026-02-30). */
const realDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const examDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD")
  .refine(realDate, "Not a real calendar date")
  .refine((v) => Number(v.slice(0, 4)) >= 2000 && Number(v.slice(0, 4)) <= 2100, "Check the year of that date");
/** "2026-27" and "2026–27" are the same session; the database uses the en dash. */
const examSession = z
  .string()
  .trim()
  .regex(/^\d{4}\s*[-–]\s*(\d{2}|\d{4})$/, "Session looks like 2026–27")
  .transform((v) => {
    const [start, end] = v.split(/\s*[-–]\s*/);
    return `${start}–${end.slice(-2)}`;
  });

export const examCreateSchema = z.object({
  name: text(160),
  examType: z.enum(EXAM_TYPES),
  academicSession: examSession,
  /** Also make it the school's current exam. */
  makeCurrent: z.boolean().optional().default(false),
});

export const currentExamSchema = z.object({ examId: z.string().min(1).nullable() });

/** Copy a blueprint into an exam: its type and year, on that year's book of the same class and subject. */
export const copyBlueprintToExamSchema = z.object({
  examType: z.enum(EXAM_TYPES),
  academicSession: examSession,
  bookId: z.string().min(1),
});

export const examUpdateSchema = z
  .object({
    name: text(160),
    examType: z.enum(EXAM_TYPES),
    academicSession: examSession,
    status: z.enum(["DRAFT", "CIRCULATED"]),
    signatureMode: z.enum(["SIGNED", "BLANK"]),
    showInstructions: z.boolean(),
    instructions: z.string().max(2000),
  })
  .partial();

export const examBlockCreateSchema = z.object({
  title: text(120),
  timeText: z.string().trim().max(80).default("11:00 am to 02:00 pm"),
});

/** One change to a block per request. */
export const examBlockPatchSchema = z.union([
  z.object({ title: text(120) }).strict(),
  z.object({ timeText: z.string().trim().max(80) }).strict(),
  z.object({ position: z.number().int().min(0).max(50) }).strict(),
  z.object({ addDate: examDate }).strict(),
  z.object({ removeDate: examDate }).strict(),
  z.object({ moveDate: z.object({ from: examDate, to: examDate }) }).strict(),
  z.object({ addClass: text(60) }).strict(),
  z.object({ removeClass: text(60) }).strict(),
]);

/** One cell: `subjects` (none, one, or two papers sharing the day); the older `subject` (one or null) still works. */
export const examCellSchema = z
  .object({
    blockId: z.string().min(1),
    className: text(60),
    date: examDate,
    subjects: z.array(z.string().trim().min(1).max(80)).max(5).optional(),
    subject: z.string().trim().min(1).max(80).nullable().optional(),
  })
  .refine((v) => v.subjects !== undefined || v.subject !== undefined, "Give the cell's subjects")
  .transform(({ subject, subjects, ...rest }) => ({ ...rest, subjects: subjects ?? (subject ? [subject] : []) }));

export const examSlotPatchSchema = z.union([
  z.object({ paperId: z.string().min(1).nullable() }).strict(),
  z.object({ printed: z.boolean() }).strict(),
]);

export const signatureSettingSchema = z.object({
  fileName: z.string().regex(/^[\w-]+\.(png|jpg|webp)$/, "Upload a PNG, JPEG or WebP image").nullable(),
});

export const classSectionInputSchema = z.object({
  name: z.string().trim().min(1).max(50),
  count: z.number().int().min(1).max(500),
});

export const setDistributionSchema = z.object({
  set: z.string().trim().min(1).max(50),
  count: z.number().int().min(0).max(5000),
});

export const syllabusImportSchema = z.object({
  format: z.enum(["preset", "text", "csv", "json", "ai_scan", "custom"]),
  content: z.string().optional().default(""),
  targetBookId: z.string().nullable().optional(),
  defaults: z
    .object({
      defaultTitle: z.string().optional(),
      defaultClass: z.string().optional(),
      defaultSubject: z.string().optional(),
      academicSession: z.string().optional(),
    })
    .optional(),
  customBooks: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        className: z.string().trim().min(1),
        subject: z.string().trim().min(1),
        academicSession: z.string().optional(),
        chapters: z.array(
          z.object({
            number: z.number().int().min(1),
            title: z.string().trim().min(1),
          })
        ),
      })
    )
    .optional(),
  dryRun: z.boolean().optional().default(false),
  upsert: z.boolean().optional().default(true),
  /** Final chapter titles (as returned by a dry run) to add; omitted = every new chapter. */
  onlyChapters: z.array(z.string()).optional(),
});

export const combineBooksSchema = z.object({
  bookIds: z.array(z.string().min(1)).min(2, "Select at least 2 books to combine"),
  compositeTitle: text(120),
  className: text(40),
  subject: text(80),
  academicSession: z.string().trim().max(40).optional().default(DEFAULT_ACADEMIC_SESSION),
  keepOriginals: z.boolean().default(true),
});

export const rolloverBlueprintsSchema = z.object({
  sourceBlueprintIds: z.array(z.string().min(1)).min(1, "Select at least one blueprint to roll over"),
  targetAcademicSession: z.string().trim().min(1, "Target academic session is required"),
  namePrefix: z.string().optional().default(""),
  targetBookIdMap: z.record(z.string(), z.string()).optional(),
});

export const rolloverBookSchema = z.object({
  sourceBookId: z.string().min(1, "Source book required"),
  targetAcademicSession: z.string().trim().min(1, "Target session required"),
  title: z.string().trim().min(1, "Book title required"),
  chapters: z.array(z.object({ number: z.number().int().min(1), title: z.string().trim().min(1) })).optional(),
  selectedChapterIds: z.array(z.string()).optional(),
  includeQuestions: z.boolean().optional().default(false),
});

export const unifiedRolloverSchema = z.object({
  sourceSession: z.string().trim().min(1, "Source session required"),
  targetSession: z.string().trim().min(1, "Target session required"),
  includeClasses: z.boolean().default(true),
  includeBooks: z.boolean().default(true),
  includeBlueprints: z.boolean().default(true),
});



// ---- Exam seating ----
const seatingRoll = z.string().regex(/^\d{1,12}$/, "roll numbers must be 1 to 12 digits");
const seatingClassRange = z.object({
  className: text(80),
  from: seatingRoll,
  to: seatingRoll,
  excluded: z.array(seatingRoll).max(500).default([]),
  extra: z.array(seatingRoll).max(500).default([]),
});
export const seatingEnrolmentSchema = z.object({ classes: z.array(seatingClassRange).max(60) });
export const seatingEnrolmentPrefillSchema = z.object({ fromExamId: text(60) });

const seatsCount = z.number().int().min(1, "a table has 1 to 6 seats").max(6, "a table has 1 to 6 seats");
const seatingTable = z
  .object({
    id: text(40),
    x: z.number().finite(),
    y: z.number().finite(),
    rot: z.union([z.literal(0), z.literal(90)]),
    seats: seatsCount,
    examSeats: z.number().int().min(0).max(6),
    blocked: z.array(z.number().int().min(0).max(5)).max(6),
  })
  .refine((t) => t.examSeats <= t.seats, { message: "examSeats cannot be more than seats", path: ["examSeats"] })
  .refine((t) => t.blocked.every((i) => i < t.seats), { message: "a blocked seat must be one of the table's seats", path: ["blocked"] });
const seatingRowTable = z
  .object({ seats: seatsCount, examSeats: z.number().int().min(0).max(6).optional() })
  .refine((t) => t.examSeats === undefined || t.examSeats <= t.seats, { message: "examSeats cannot be more than seats", path: ["examSeats"] });
const seatingLayout = z.object({
  mode: z.enum(["rows", "free"]),
  rows: z.array(z.object({ tables: z.array(seatingRowTable).max(30) })).max(40),
  tables: z.array(seatingTable).max(300),
}).refine((l) => new Set(l.tables.map((t) => t.id)).size === l.tables.length, { message: "two tables have the same id", path: ["tables"] });
const side = z.enum(["top", "bottom", "left", "right"]);
export const seatingRoomSchema = z.union([
  z.object({ copyFromExamId: text(60) }).strict(),
  z.object({ name: text(80), boardSide: side.default("top"), doorSide: z.string().trim().max(40).nullable().default(null), layout: seatingLayout.optional() }),
]);
export const seatingRoomPatchSchema = z
  .object({ name: text(80), boardSide: side, doorSide: z.string().trim().max(40).nullable(), layout: seatingLayout })
  .partial()
  .strict();

const seatRef = z.string().min(1).max(60);
const seatingPin = z.object({ roll: seatingRoll, roomId: text(60), seat: seatRef });
export const seatingArrangementCreateSchema = z.object({
  name: text(120),
  blockId: z.string().max(60).nullable().optional(),
  classes: z.array(text(80)).max(60).default([]),
});
export const seatingArrangementPatchSchema = z
  .object({
    name: text(120),
    blockId: z.string().max(60).nullable(),
    classes: z.array(text(80)).max(60),
    roomIds: z.array(text(60)).max(60),
    sameTimeAs: z.array(text(60)).max(60),
    pins: z.array(seatingPin).max(2000),
    keepApart: z.array(z.tuple([seatingRoll, seatingRoll])).max(2000),
  })
  .partial()
  .strict();

const rollOrder = z.object({
  walk: z.enum(["row", "rowSnake", "col", "colSnake", "table"]),
  corner: z.enum(["frontLeft", "frontRight", "backLeft", "backRight"]),
  descending: z.boolean(),
});
const seatingOptions = z.object({
  lanes: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  pairing: z.union([z.literal("auto"), z.array(z.array(z.string().max(80)).max(60)).max(4)]),
  order: rollOrder,
  classOrder: z.record(z.string(), rollOrder.partial()),
  placement: z.record(z.string(), z.object({ mode: z.enum(["inOrder", "spread", "onlyRooms"]), roomIds: z.array(z.string().max(60)).max(60) })),
  roomRules: z.record(
    z.string(),
    z.object({ allowedClasses: z.array(z.string().max(80)).nullable(), maxSeats: z.number().int().min(0).nullable(), skip: z.boolean() }),
  ),
  roomOrder: z.array(z.string().max(60)).max(60),
  leftover: z.enum(["onePerTable", "gapSeat", "allowSame"]),
  startClass: z.string().max(80).nullable(),
  mix: z.number().int().min(0).max(2 ** 32).optional(),
});
export const seatingRevisionSeatsSchema = z.object({ seats: z.record(z.string(), z.record(z.string(), seatingRoll)) });
export const seatingRevisionSchema = seatingRevisionSeatsSchema.extend({ options: seatingOptions });
export const seatingRevisionActionSchema = z.object({ makeCurrent: z.literal(true) });

// manual seating sheets: free text is checked by manualProblems, so the schema only bounds sizes
const manualText = (n: number) => z.string().trim().max(n);
export const seatingManualSheetSchema = z.object({
  name: text(120),
  rows: z
    .array(z.object({ room: manualText(80), className: manualText(80), from: manualText(12), to: manualText(12), leaveOut: z.array(manualText(12)).max(2000) }))
    .max(500),
});
