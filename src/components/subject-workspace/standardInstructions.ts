export interface InstructionPreset {
  id: string;
  title: string;
  category: "GENERAL" | "MATHEMATICS" | "SCIENCE" | "LANGUAGES" | "SOCIAL_SCIENCE";
  text: string;
}

export const STANDARD_INSTRUCTION_PRESETS: InstructionPreset[] = [
  {
    id: "mpbse-science-9-10",
    title: "MP Board Science IX/X (75 marks, 2026-27 pattern)",
    category: "SCIENCE",
    text: `1. All questions are compulsory. Marks for each question are shown against it.
2. Questions 1 to 5 are objective questions (MCQ, fill in the blanks, true/false, match the columns, one-word answers) of 1 mark each.
3. Questions 6 to 17 carry 2 marks each (about 30 words).
4. Questions 18 to 20 carry 3 marks each (about 75 words) and Questions 21 to 23 carry 4 marks each (about 120 words).
5. Internal choice marked "OR" is provided in Questions 6 to 23 (Class 10) / Questions 18 to 23 (Class 9). Attempt ONLY ONE of the two alternatives of such a question.
6. Draw a neat, well-labelled diagram wherever a question asks for one; a diagram is part of the answer and carries marks.
7. In numerical questions write the formula, the substitution with units and the final answer with the correct SI unit.`,
  },
  {
    id: "mpbse-science-9-10-hi",
    title: "म.प्र. बोर्ड विज्ञान IX/X — सामान्य निर्देश (75 अंक)",
    category: "SCIENCE",
    text: `1. सभी प्रश्न अनिवार्य हैं। प्रत्येक प्रश्न के अंक उसके सम्मुख अंकित हैं।
2. प्रश्न क्रमांक 1 से 5 तक वस्तुनिष्ठ प्रश्न हैं (प्रत्येक 1 अंक)।
3. प्रश्न क्रमांक 6 से 17 तक प्रत्येक प्रश्न 2 अंक का है (लगभग 30 शब्द)।
4. प्रश्न क्रमांक 18 से 20 तक प्रत्येक प्रश्न 3 अंक (लगभग 75 शब्द) तथा 21 से 23 तक प्रत्येक प्रश्न 4 अंक (लगभग 120 शब्द) का है।
5. प्रश्न क्रमांक 6 से 23 (कक्षा 10) / 18 से 23 (कक्षा 9) तक "अथवा" के रूप में आंतरिक विकल्प दिया गया है। ऐसे प्रश्न के दोनों विकल्पों में से केवल एक का ही उत्तर लिखिए।
6. जहाँ प्रश्न में चित्र बनाने को कहा गया है, वहाँ स्वच्छ एवं नामांकित चित्र बनाइए; चित्र के अंक निर्धारित हैं।
7. आंकिक प्रश्नों में सूत्र, इकाई सहित मान प्रतिस्थापन तथा सही SI इकाई के साथ अंतिम उत्तर लिखिए।`,
  },
  {
    id: "mpbse-sst-9-10",
    title: "MP Board Social Science IX/X (75 marks, with map)",
    category: "SOCIAL_SCIENCE",
    text: `1. All questions are compulsory. Marks for each question are shown against it.
2. Questions 1 to 5 are objective questions of 1 mark each.
3. Questions 6 to 17 carry 2 marks each (about 30 words).
4. Questions 18 to 20 carry 3 marks each (about 75 words) and Questions 21 to 22 carry 4 marks each (about 120 words). Internal choice marked "OR" is provided in Questions 6 to 22 (Class 10) / Questions 18 to 22 (Class 9): attempt ONLY ONE of the two alternatives.
5. Question 23 is a map question of 4 marks. Mark the answers on the outline map of India provided and attach it to the answer book.
6. Where a question asks for a number of points, write exactly that many points.`,
  },
  {
    id: "mpbse-sst-9-10-hi",
    title: "म.प्र. बोर्ड सामाजिक विज्ञान IX/X — सामान्य निर्देश (मानचित्र सहित)",
    category: "SOCIAL_SCIENCE",
    text: `1. सभी प्रश्न अनिवार्य हैं। प्रत्येक प्रश्न के अंक उसके सम्मुख अंकित हैं।
2. प्रश्न क्रमांक 1 से 5 तक वस्तुनिष्ठ प्रश्न हैं (प्रत्येक 1 अंक)।
3. प्रश्न क्रमांक 6 से 17 तक प्रत्येक प्रश्न 2 अंक का है (लगभग 30 शब्द)।
4. प्रश्न क्रमांक 18 से 20 तक प्रत्येक प्रश्न 3 अंक (लगभग 75 शब्द) तथा 21 से 22 तक प्रत्येक प्रश्न 4 अंक (लगभग 120 शब्द) का है। प्रश्न क्रमांक 6 से 22 (कक्षा 10) / 18 से 22 (कक्षा 9) तक "अथवा" के रूप में आंतरिक विकल्प है — दोनों में से केवल एक का उत्तर लिखिए।
5. प्रश्न क्रमांक 23 मानचित्र संबंधी प्रश्न (4 अंक) है। दिए गए भारत के रेखा-मानचित्र पर उत्तर अंकित कर उसे उत्तर-पुस्तिका के साथ संलग्न कीजिए।
6. जहाँ निश्चित संख्या में बिंदु पूछे गए हों, वहाँ उतने ही बिंदु लिखिए।`,
  },
  {
    id: "cbse-general-standard",
    title: "CBSE Standard General Instructions (15 min reading)",
    category: "GENERAL",
    text: `1. This question paper contains 5 sections: A, B, C, D, and E.
2. Section A comprises 20 Multiple Choice Questions (MCQs) of 1 mark each.
3. Section B comprises 6 Very Short Answer (VSA) questions of 2 marks each.
4. Section C comprises 7 Short Answer (SA) questions of 3 marks each.
5. Section D comprises 3 Long Answer (LA) questions of 5 marks each.
6. Section E comprises 3 Case-Based integrated units of assessment of 4 marks each with sub-parts.
7. All Questions are compulsory. However, an internal choice in 2 Qs of 2 marks, 2 Qs of 3 marks, and 2 Qs of 5 marks has been provided.
8. Use of calculators or electronic devices is strictly prohibited.
9. An additional 15 minutes has been allotted to read this question paper thoroughly before writing begins.`,
  },
  {
    id: "math-step-marking",
    title: "Mathematics Exam Instructions (Formulas & Steps)",
    category: "MATHEMATICS",
    text: `1. All questions are compulsory. Internal choice is provided where indicated.
2. Write neat and legible mathematical steps. Step-wise marks will be awarded for all working and formulas.
3. Wherever applicable, take $\\pi = \\frac{22}{7}$ unless specified otherwise.
4. Use of mathematical tables or calculators is not permitted. Rough work must be done in the designated margin or sheet.`,
  },
  {
    id: "science-diagrams",
    title: "Science Exam Instructions (Units & Neat Diagrams)",
    category: "SCIENCE",
    text: `1. Read the questions carefully and answer precisely according to mark allocation.
2. Wherever required, draw neat, proportionally accurate, and well-labelled diagrams with pencil.
3. In numerical problems, always write the core formula, step-by-step substitution, and final answer with correct SI units.
4. Where a question has an "OR" alternative, attempt only one of the two.`,
  },
  {
    id: "hindi-general",
    title: "सामान्य हिन्दी निर्देश (स्वच्छता एवं वर्तनी)",
    category: "LANGUAGES",
    text: `1. इस प्रश्न-पत्र में दो खंड हैं - खंड 'अ' (वस्तुनिष्ठ प्रश्न) एवं खंड 'ब' (वर्णनात्मक प्रश्न)।
2. सभी प्रश्न अनिवार्य हैं। प्रश्नों के अंक उनके सम्मुख अंकित हैं।
3. उत्तर पुस्तिका में उत्तर लिखते समय क्रम संख्या का विशेष ध्यान रखें।
4. वर्तनी की शुद्धता, स्पष्ट हस्तलेख एवं भाषा के सौन्दर्य पर विशेष ध्यान दें।`,
  },
  {
    id: "sanskrit-general-mpbse",
    title: "संस्कृतम् - सामान्यनिर्देशाः (म.प्र. बोर्ड / शेमुषी प्रतिरूपः)",
    category: "LANGUAGES",
    text: `1. सर्वे प्रश्नाः अनिवार्याः सन्ति।
2. प्रश्नानां सम्मुखे तेषां अङ्काः प्रदत्ताः।
3. प्रश्नक्रमाङ्कः 1 तः 5 पर्यन्तं वस्तुनिष्ठप्रश्नाः सन्ति (प्रत्येकं प्रश्नस्य 1 अङ्कः)।
4. प्रश्नक्रमाङ्कः 6 तः 17 पर्यन्तं लघूत्तरीयप्रश्नाः (प्रत्येकं प्रश्नस्य 2 अङ्काः, शब्दसीमा प्रायः 30 शब्दाः)।
5. प्रश्नक्रमाङ्कः 18 तः 20 पर्यन्तं 3 अङ्कानां प्रश्नाः (शब्दसीमा प्रायः 50-75 शब्दाः)।
6. प्रश्नक्रमाङ्कः 21 तः 23 पर्यन्तं दीर्घोत्तरीयप्रश्नाः (प्रत्येकं प्रश्नस्य 4 अङ्काः, शब्दसीमा प्रायः 100-120 शब्दाः)।
7. प्रश्नक्रमाङ्कः 6 तः 23 पर्यन्तं आन्तरिकविकल्पः प्रदत्तः अस्ति।
8. उत्तराणि शुद्धया संस्कृतभाषया देवनागरीलिप्या एव लेखनीयानि।`,
  },
  {
    id: "sanskrit-general-cbse",
    title: "संस्कृतम् - सामान्यनिर्देशाः (सीबीएसई प्रतिरूपः)",
    category: "LANGUAGES",
    text: `1. अस्मिन् प्रश्नपत्रे चत्वारः खण्डाः सन्ति —
   खण्डः 'क' : अपठित-अवबोधनम्
   खण्डः 'ख' : रचनात्मक-कार्यम्
   खण्डः 'ग' : अनुप्रयुक्त-व्याकरणम्
   खण्डः 'घ' : पठित-अवबोधनम्
2. सर्वे प्रश्नाः अनिवार्याः। उत्तराणि संस्कृतभाषया देवनागरीलिप्या एव लेखनीयानि।
3. उत्तरलेखनात् पूर्वं प्रश्नक्रमाङ्कः अवश्यमेव लेखनीयः।`,
  },
  {
    id: "english-literature",
    title: "English Language & Literature Instructions",
    category: "LANGUAGES",
    text: `1. The question paper is divided into three sections: Section A (Reading Skills), Section B (Writing Skills & Grammar), Section C (Language through Literature).
2. All questions of a particular section must be attempted in the correct sequential order.
3. Strictly adhere to the prescribed word limit for creative writing and descriptive answers.`,
  },
  {
    id: "social-science-map",
    title: "Social Science Instructions (Map Work Guidelines)",
    category: "SOCIAL_SCIENCE",
    text: `1. The question paper comprises six sections: A, B, C, D, E, and F.
2. Section F contains map-based questions carrying 5 marks (2 marks for History and 3 marks for Geography).
3. Attach the outline map securely in the middle of your answer sheet.
4. Answers should be brief and to the point. Word limit for 3-mark questions is 60–80 words; for 5-mark questions is 100–120 words.`,
  },
];

export interface FormulaSnippet {
  category: string;
  name: string;
  latex: string;
}

export const COMMON_FORMULA_SNIPPETS: FormulaSnippet[] = [
  { category: "Algebra", name: "Quadratic Formula", latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" },
  { category: "Algebra", name: "Binomial Expansion", latex: "(a + b)^2 = a^2 + 2ab + b^2" },
  { category: "Trigonometry", name: "Pythagorean Identity", latex: "\\sin^2\\theta + \\cos^2\\theta = 1" },
  { category: "Trigonometry", name: "Tan Identity", latex: "1 + \\tan^2\\theta = \\sec^2\\theta" },
  { category: "Mensuration", name: "Sphere Volume", latex: "V = \\frac{4}{3}\\pi r^3" },
  { category: "Mensuration", name: "Cylinder Area", latex: "A = 2\\pi r h + 2\\pi r^2" },
  { category: "Physics", name: "Ohm's Law", latex: "V = IR" },
  { category: "Physics", name: "Newton's Second Law", latex: "F = ma = m\\frac{dv}{dt}" },
  { category: "Physics", name: "Kinetic Energy", latex: "E_k = \\frac{1}{2}mv^2" },
  { category: "Chemistry", name: "Ideal Gas Law", latex: "PV = nRT" },
  { category: "Chemistry", name: "Photosynthesis Equation", latex: "6CO_2 + 6H_2O \\xrightarrow{h\\nu} C_6H_{12}O_6 + 6O_2" },
];
