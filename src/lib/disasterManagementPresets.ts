import type { StandardCurriculumPreset } from "./syllabusImport";

/**
 * Disaster Management (आपदा प्रबंधन) topic books for Class 10 and Class 12.
 * MPBSE's 2026-27 documents print no Disaster Management syllabus or paper (see officialTemplates.ts), so these
 * topic lists follow the NCERT/CBSE disaster-management material ("Together, Towards a Safer India") and the
 * NDMA framework, with Madhya Pradesh examples. They pair with the school's 50-mark DM blueprint and are editable
 * in Books & syllabus.
 */
const BOARD = "School topics (no MPBSE syllabus)";
const SUBJECT = "Disaster Management";

const CLASS_10: string[] = [
  "Introduction to Disaster Management – Hazard, Vulnerability, Risk and Capacity (आपदा प्रबंधन का परिचय – संकट, सुभेद्यता, जोखिम एवं क्षमता)",
  "Earthquake, Tsunami and Landslide – Causes, Effects and Safety (भूकंप, सुनामी एवं भूस्खलन – कारण, प्रभाव एवं सुरक्षा)",
  "Flood, Cyclone and Drought – Causes, Effects and Safety (बाढ़, चक्रवात एवं सूखा – कारण, प्रभाव एवं सुरक्षा)",
  "Heat Wave, Cold Wave, Lightning and Forest Fire (लू, शीत लहर, आकाशीय बिजली एवं वनाग्नि)",
  "Man-made Disasters – Fire, Industrial and Chemical Accidents, Road and Rail Accidents (मानवजनित आपदाएँ – अग्नि, औद्योगिक एवं रासायनिक दुर्घटनाएँ, सड़क एवं रेल दुर्घटनाएँ)",
  "Biological Disasters – Epidemics, Pandemics and Their Prevention (जैविक आपदाएँ – महामारी एवं उनसे बचाव)",
  "Mitigation and Preparedness – Family and School Disaster Plans (न्यूनीकरण एवं तैयारी – परिवार एवं विद्यालय आपदा योजना)",
  "Safe Construction Practices (सुरक्षित भवन निर्माण पद्धतियाँ)",
  "Survival Skills – First Aid, Search and Rescue (उत्तरजीविता कौशल – प्राथमिक चिकित्सा, खोज एवं बचाव)",
  "Early Warning and Alternate Communication Systems (पूर्व चेतावनी एवं वैकल्पिक संचार व्यवस्था)",
  "Community-Based Disaster Management and Disasters in Madhya Pradesh (समुदाय आधारित आपदा प्रबंधन एवं मध्यप्रदेश की आपदाएँ)",
];

const CLASS_12: string[] = [
  "Disaster Management – Concepts, Terminology and Classification of Disasters (आपदा प्रबंधन – अवधारणा, शब्दावली एवं आपदाओं का वर्गीकरण)",
  "Disaster Management Cycle – Prevention, Mitigation, Preparedness, Response, Recovery (आपदा प्रबंधन चक्र – रोकथाम, न्यूनीकरण, तैयारी, प्रतिक्रिया, पुनर्प्राप्ति)",
  "Geological Disasters – Earthquake, Tsunami, Landslide and Volcano (भूगर्भीय आपदाएँ – भूकंप, सुनामी, भूस्खलन एवं ज्वालामुखी)",
  "Hydro-meteorological Disasters – Flood, Cyclone, Drought, Cloudburst, Heat and Cold Waves (जल-मौसम संबंधी आपदाएँ – बाढ़, चक्रवात, सूखा, बादल फटना, लू एवं शीत लहर)",
  "Man-made Disasters – Industrial, Chemical, Nuclear, Fire and Stampede; Bhopal Gas Tragedy 1984 (मानवजनित आपदाएँ – औद्योगिक, रासायनिक, नाभिकीय, अग्नि एवं भगदड़; भोपाल गैस त्रासदी 1984)",
  "Biological Disasters – Epidemics, Pandemics and Public Health Response (जैविक आपदाएँ – महामारी एवं जन स्वास्थ्य प्रतिक्रिया)",
  "Climate Change, Environment and Disaster Risk (जलवायु परिवर्तन, पर्यावरण एवं आपदा जोखिम)",
  "Disaster Management Act 2005 and Institutional Framework – NDMA, NDRF, NIDM, SDMA, DDMA (आपदा प्रबंधन अधिनियम 2005 एवं संस्थागत ढाँचा)",
  "National Policy, National Disaster Management Plan and Sendai Framework 2015-2030 (राष्ट्रीय नीति, राष्ट्रीय आपदा प्रबंधन योजना एवं सेंडाई फ्रेमवर्क)",
  "Technology in Disaster Management – Early Warning, Remote Sensing, GIS and Communication (आपदा प्रबंधन में तकनीक – पूर्व चेतावनी, सुदूर संवेदन, जीआईएस एवं संचार)",
  "Disaster Response – First Aid, Search and Rescue, Relief and Psychosocial Support (आपदा प्रतिक्रिया – प्राथमिक चिकित्सा, खोज एवं बचाव, राहत एवं मनो-सामाजिक सहायता)",
  "Rehabilitation, Reconstruction and Community Participation – Role of Youth, NCC, NSS, Media and NGOs (पुनर्वास, पुनर्निर्माण एवं सामुदायिक भागीदारी – युवा, एनसीसी, एनएसएस, मीडिया एवं स्वयंसेवी संस्थाएँ)",
];

function preset(level: 10 | 12, topics: string[]): StandardCurriculumPreset {
  return {
    id: `school-disaster-management-class-${level}`,
    title: `Disaster Management (आपदा प्रबंधन) – Class ${level} (school topics)`,
    className: `Class ${level}`,
    subject: SUBJECT,
    board: BOARD,
    description: `Disaster Management topics for Class ${level}, for the school's 50-mark paper. MPBSE prints no syllabus for this subject: edit the topics to match what is taught.`,
    chapters: topics.map((title, i) => ({ number: i + 1, title })),
  };
}

export const DISASTER_MANAGEMENT_BOOK_PRESETS: StandardCurriculumPreset[] = [preset(10, CLASS_10), preset(12, CLASS_12)];
