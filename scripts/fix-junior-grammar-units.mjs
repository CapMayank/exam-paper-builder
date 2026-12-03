// One-off: the reading, writing and grammar units of every Class 1-8 English and Hindi book were added with one
// list for all classes, often the Class 9-12 board list (अलंकार, संधि, note making, posters... even in Class 1),
// and every blueprint prints those titles. This renames each unit to what that class studies (the lists in
// src/lib/syllabusImport.ts). Only titles the app generated are touched, never a chapter a teacher typed; the
// chapter keeps its id, so blueprint marks and questions stay as they are.
//
//   node scripts/fix-junior-grammar-units.mjs           dry run: lists what would change
//   node scripts/fix-junior-grammar-units.mjs --apply   renames
import { PrismaClient } from "@prisma/client";

const ENGLISH_GRAMMAR = {
  1: "Naming Words, Action Words, a / an, One and Many, Opposites",
  2: "Naming Words, Action Words, Describing Words, a / an / the, One and Many, Opposites",
  3: "Nouns, Pronouns, Verbs, Adjectives, Articles, Singular and Plural, Gender, Opposites",
  4: "Nouns, Pronouns, Verbs, Adjectives, Articles, Prepositions, Gender, Number, Simple Present and Past",
  5: "Parts of Speech, Articles, Prepositions, Simple Tenses, Degrees of Comparison, Homophones",
  6: "Parts of Speech, Tenses, Articles, Prepositions, Conjunctions, Homophones, Sentence Making",
  7: "Tenses, Verb Forms, Modals, Adverbs, Prepositions, Conjunctions, Homophones, Sentence Making",
  8: "Tenses, Verb Forms, Modals, Active and Passive Voice, Prepositions, Conjunctions, Homophones, Sentence Making",
};
const HINDI_GRAMMAR = {
  1: "वर्णमाला, मात्राएँ, शब्द बनाना, एक-अनेक, विलोम शब्द",
  2: "मात्राएँ, संज्ञा, एक-अनेक, लिंग, विलोम शब्द, वाक्य बनाना",
  3: "संज्ञा, सर्वनाम, क्रिया, विशेषण, लिंग, वचन, विलोम, पर्यायवाची शब्द",
  4: "संज्ञा, सर्वनाम, क्रिया, विशेषण, लिंग, वचन, विलोम, पर्यायवाची शब्द, मुहावरे",
  5: "संज्ञा, सर्वनाम, क्रिया, विशेषण, लिंग, वचन, पर्यायवाची, विलोम, वर्तनी, मुहावरे",
  6: "संज्ञा के भेद, विशेषण, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, मुहावरे",
  7: "संधि, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, मुहावरे-लोकोक्तियाँ",
  8: "संधि, समास, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, अलंकार, मुहावरे",
};
const ENGLISH_WRITING = {
  1: "Picture Description, Writing Simple Sentences",
  2: "Picture Description, Sentences on a Topic",
  3: "Picture Composition, Paragraph of 5-6 Sentences",
  4: "Picture Composition, Paragraph, Leave Application",
  5: "Leave Application, Paragraph, Story Completion",
  6: "Application, Informal Letter, Paragraph, Story Writing",
  7: "Application, Letter, Paragraph, Story Writing, Notice",
  8: "Application, Formal and Informal Letter, Paragraph, Story Writing, Notice",
};
const HINDI_WRITING = {
  1: "चित्र देखकर शब्द और वाक्य लिखना",
  2: "चित्र वर्णन, सरल वाक्य लिखना",
  3: "चित्र वर्णन, 5-6 वाक्यों में किसी विषय पर लिखना",
  4: "चित्र वर्णन, अवकाश हेतु प्रार्थना पत्र, अनुच्छेद",
  5: "प्रार्थना पत्र, अनुच्छेद, कहानी पूरी करना",
  6: "प्रार्थना पत्र, पत्र लेखन, अनुच्छेद, निबंध",
  7: "पत्र लेखन (औपचारिक-अनौपचारिक), अनुच्छेद, निबंध, संवाद लेखन",
  8: "पत्र लेखन (औपचारिक-अनौपचारिक), निबंध, अनुच्छेद, संवाद लेखन",
};

// the title each class should have, by language and unit
const TARGET = {
  en: {
    reading: () => "Reading Skills: Unseen Passage",
    writing: (l) => `Writing Skills: ${ENGLISH_WRITING[l]}`,
    grammar: (l) => `Grammar: ${ENGLISH_GRAMMAR[l]}`,
  },
  hi: {
    reading: () => "अपठित गद्यांश (Unseen Passage)",
    writing: (l) => `रचनात्मक लेखन: ${HINDI_WRITING[l]} (Writing Skills)`,
    grammar: (l) => `व्याकरण: ${HINDI_GRAMMAR[l]} (Grammar)`,
  },
};

// titles the app generated before (the senior board list, and the one junior list for every class)
const OLD = {
  en: {
    reading: ["Section A: Reading Skills (Unseen Comprehension Passage & Note Making)"],
    writing: [
      "Section B: Writing Skills (Notice, Advertisement, Poster, Letter, Article & Report Writing)",
      "Writing Skills: Application, Letter, Paragraph, Story, Notice",
    ],
    grammar: [
      "Grammar: Parts of Speech, Tenses, Verb Forms, Modals, Articles, Prepositions, Sentence Making",
      "Section C: Grammar (Tenses, Modals, Voice, Narration, Clauses, Gap Filling & Do as Directed)",
    ],
  },
  hi: {
    reading: ["खंड क: अपठित बोध (अपठित गद्यांश एवं पद्यांश / Unseen Comprehension)"],
    writing: [
      "खंड ख: रचनात्मक लेखन एवं अभिव्यक्ति (निबंध, पत्र, विज्ञापन, संदेश, संवाद, अनुच्छेद लेखन / Writing Skills)",
      "रचनात्मक लेखन: पत्र लेखन, निबंध, अनुच्छेद (Writing Skills)",
    ],
    grammar: [
      "व्याकरण: संधि, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, अलंकार, मुहावरे (Grammar)",
      "खंड ग: व्यावहारिक व्याकरण (संधि, समास, रस, छंद, अलंकार, मुहावरे, वाक्य भेद / Grammar)",
    ],
  },
};

const isHindi = (s) => /hindi|हिंदी|हिन्दी/i.test(s);
const isEnglish = (s) => /english|angrezi|अंग्रेजी/i.test(s);
const LOOKS_LIKE_UNIT = /grammar|व्याकरण|writing|लेखन|reading|अपठित/i;

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();
try {
  const books = await prisma.book.findMany({ select: { id: true, subject: true, className: true, academicSession: true, chapters: { select: { id: true, title: true } } } });
  const changes = [];
  const skipped = [];
  for (const b of books) {
    const level = parseInt(String(b.className).replace(/\D/g, ""), 10);
    if (!(level >= 1 && level <= 8)) continue;
    const lang = isHindi(b.subject) ? "hi" : isEnglish(b.subject) ? "en" : null;
    if (!lang) continue;
    const targets = Object.values(TARGET[lang]).map((f) => f(level));
    for (const c of b.chapters) {
      const title = c.title.trim();
      const domain = Object.keys(OLD[lang]).find((d) => OLD[lang][d].includes(title));
      if (!domain) {
        if (LOOKS_LIKE_UNIT.test(title) && !targets.includes(title)) skipped.push(`${b.className} ${b.subject}: ${title}`);
        continue;
      }
      changes.push({ book: `${b.className} ${b.subject} (${b.academicSession})`, id: c.id, from: c.title, to: TARGET[lang][domain](level) });
    }
  }
  for (const ch of changes) console.log(`${ch.book}\n  - ${ch.from}\n  + ${ch.to}`);
  if (skipped.length) console.log(`\nLeft as they are (not a title the app generated):\n  ${skipped.join("\n  ")}`);
  if (!apply) {
    console.log(`\nDry run: ${changes.length} unit(s) would be renamed. Run again with --apply.`);
  } else {
    await prisma.$transaction(async (tx) => {
      for (const ch of changes) {
        await tx.chapter.update({ where: { id: ch.id }, data: { title: ch.to } });
        // a blueprint row may carry the unit's title as its own
        await tx.blueprintChapter.updateMany({ where: { chapterId: ch.id, unitTitle: ch.from }, data: { unitTitle: ch.to } });
      }
    });
    console.log(`\nRenamed ${changes.length} unit(s).`);
  }
} finally {
  await prisma.$disconnect();
}
