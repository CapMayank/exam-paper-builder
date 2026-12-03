// One-off: the grammar unit of every Class 1-8 English and Hindi book was added with one list for all classes
// (अलंकार, संधि, modals... even in Class 1), and every blueprint prints that title. This renames the unit to the
// grammar that class studies (the lists in src/lib/syllabusImport.ts). Only the generated titles are touched, never
// a chapter a teacher typed; the chapter keeps its id, so blueprint marks and questions stay as they are.
//
//   node scripts/fix-junior-grammar-units.mjs           dry run: lists what would change
//   node scripts/fix-junior-grammar-units.mjs --apply   renames
import { PrismaClient } from "@prisma/client";

const ENGLISH = {
  1: "Naming Words, Action Words, a / an, One and Many, Opposites",
  2: "Naming Words, Action Words, Describing Words, a / an / the, One and Many, Opposites",
  3: "Nouns, Pronouns, Verbs, Adjectives, Articles, Singular and Plural, Gender, Opposites",
  4: "Nouns, Pronouns, Verbs, Adjectives, Articles, Prepositions, Gender, Number, Simple Present and Past",
  5: "Parts of Speech, Articles, Prepositions, Simple Tenses, Degrees of Comparison, Homophones",
  6: "Parts of Speech, Tenses, Articles, Prepositions, Conjunctions, Homophones, Sentence Making",
  7: "Tenses, Verb Forms, Modals, Adverbs, Prepositions, Conjunctions, Homophones, Sentence Making",
  8: "Tenses, Verb Forms, Modals, Active and Passive Voice, Prepositions, Conjunctions, Homophones, Sentence Making",
};
const HINDI = {
  1: "वर्णमाला, मात्राएँ, शब्द बनाना, एक-अनेक, विलोम शब्द",
  2: "मात्राएँ, संज्ञा, एक-अनेक, लिंग, विलोम शब्द, वाक्य बनाना",
  3: "संज्ञा, सर्वनाम, क्रिया, विशेषण, लिंग, वचन, विलोम, पर्यायवाची शब्द",
  4: "संज्ञा, सर्वनाम, क्रिया, विशेषण, लिंग, वचन, विलोम, पर्यायवाची शब्द, मुहावरे",
  5: "संज्ञा, सर्वनाम, क्रिया, विशेषण, लिंग, वचन, पर्यायवाची, विलोम, वर्तनी, मुहावरे",
  6: "संज्ञा के भेद, विशेषण, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, मुहावरे",
  7: "संधि, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, मुहावरे-लोकोक्तियाँ",
  8: "संधि, समास, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, अलंकार, मुहावरे",
};

// titles the app generated before (junior list, and the senior one used before Classes 1-8 had their own)
const OLD_ENGLISH = new Set([
  "Grammar: Parts of Speech, Tenses, Verb Forms, Modals, Articles, Prepositions, Sentence Making",
  "Section C: Grammar (Tenses, Modals, Voice, Narration, Clauses, Gap Filling & Do as Directed)",
]);
const OLD_HINDI = new Set([
  "व्याकरण: संधि, उपसर्ग-प्रत्यय, पर्यायवाची, विलोम, अनेकार्थी शब्द, वर्तनी, अलंकार, मुहावरे (Grammar)",
  "खंड ग: व्यावहारिक व्याकरण (संधि, समास, रस, छंद, अलंकार, मुहावरे, वाक्य भेद / Grammar)",
]);

const isHindi = (s) => /hindi|हिंदी|हिन्दी/i.test(s);
const isEnglish = (s) => /english|angrezi|अंग्रेजी/i.test(s);

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();
try {
  const books = await prisma.book.findMany({ select: { id: true, subject: true, className: true, academicSession: true, chapters: { select: { id: true, title: true } } } });
  const changes = [];
  const skipped = [];
  for (const b of books) {
    const level = parseInt(String(b.className).replace(/\D/g, ""), 10);
    if (!(level >= 1 && level <= 8)) continue;
    const hi = isHindi(b.subject);
    const en = !hi && isEnglish(b.subject);
    if (!hi && !en) continue;
    for (const c of b.chapters) {
      if (!(hi ? OLD_HINDI : OLD_ENGLISH).has(c.title.trim())) {
        if (/grammar|व्याकरण/i.test(c.title)) skipped.push(`${b.className} ${b.subject}: ${c.title}`);
        continue;
      }
      const title = hi ? `व्याकरण: ${HINDI[level]} (Grammar)` : `Grammar: ${ENGLISH[level]}`;
      changes.push({ book: `${b.className} ${b.subject} (${b.academicSession})`, id: c.id, from: c.title, to: title });
    }
  }
  for (const ch of changes) console.log(`${ch.book}\n  - ${ch.from}\n  + ${ch.to}`);
  if (skipped.length) console.log(`\nLeft as they are (not a title the app generated):\n  ${skipped.join("\n  ")}`);
  if (!apply) {
    console.log(`\nDry run: ${changes.length} grammar unit(s) would be renamed. Run again with --apply.`);
  } else {
    await prisma.$transaction(async (tx) => {
      for (const ch of changes) {
        await tx.chapter.update({ where: { id: ch.id }, data: { title: ch.to } });
        // a blueprint row may carry the unit's title as its own
        await tx.blueprintChapter.updateMany({ where: { chapterId: ch.id, unitTitle: ch.from }, data: { unitTitle: ch.to } });
      }
    });
    console.log(`\nRenamed ${changes.length} grammar unit(s).`);
  }
} finally {
  await prisma.$disconnect();
}
