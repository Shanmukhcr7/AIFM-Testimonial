export interface TestimonialQuestion {
  number: 1 | 2 | 3 | 4 | 5;
  shortTitle: string;
  title: string;
  prompt: string;
  hint: string;
  recommendedDuration: string;
  driveFileBaseName: string;
}

export const BRAND = {
  name: "AIFM",
  platform: "AIFM Student Stories",
  tagline: "YOUR IMAGINATION. YOUR FILM. YOUR STORY.",
  driveMainFolder: "AIFM STUDENT TESTIMONIALS",
} as const;

export const TESTIMONIAL_QUESTIONS: TestimonialQuestion[] = [
  {
    number: 1,
    shortTitle: "Intro",
    title: "QUESTION 01 — INTRODUCTION",
    prompt:
      "Introduce yourself — your name, where you're from, and your creative interests.",
    hint: "30–45 sec",
    recommendedDuration: "30–45s",
    driveFileBaseName: "01_Introduction",
  },
  {
    number: 2,
    shortTitle: "Before AIFM",
    title: "QUESTION 02 — BEFORE AIFM",
    prompt:
      "Before joining AIFM, what did you know or think about AI filmmaking?",
    hint: "30–45 sec",
    recommendedDuration: "30–45s",
    driveFileBaseName: "02_Before_Joining",
  },
  {
    number: 3,
    shortTitle: "Experience",
    title: "QUESTION 03 — LEARNING EXPERIENCE",
    prompt:
      "How was your learning experience at AIFM, and which tools or workflows did you enjoy most?",
    hint: "45–60 sec",
    recommendedDuration: "45–60s",
    driveFileBaseName: "03_Learning_Experience",
  },
  {
    number: 4,
    shortTitle: "Creations",
    title: "QUESTION 04 — YOUR CREATIONS",
    prompt:
      "Tell us about the AI films, ads, or animations you created during the course.",
    hint: "45–60 sec",
    recommendedDuration: "45–60s",
    driveFileBaseName: "04_Projects",
  },
  {
    number: 5,
    shortTitle: "Overall",
    title: "QUESTION 05 — OVERALL EXPERIENCE",
    prompt:
      "How has AIFM changed how you see filmmaking, and would you recommend it?",
    hint: "45–60 sec",
    recommendedDuration: "45–60s",
    driveFileBaseName: "05_Overall_Experience",
  },
];

export const COUNTRY_CODES = [
  { code: "+91", country: "India", flag: "IN" },
  { code: "+1", country: "United States / Canada", flag: "US" },
  { code: "+44", country: "United Kingdom", flag: "GB" },
  { code: "+971", country: "UAE", flag: "AE" },
  { code: "+65", country: "Singapore", flag: "SG" },
  { code: "+61", country: "Australia", flag: "AU" },
  { code: "+49", country: "Germany", flag: "DE" },
  { code: "+33", country: "France", flag: "FR" },
  { code: "+81", country: "Japan", flag: "JP" },
  { code: "+966", country: "Saudi Arabia", flag: "SA" },
  { code: "+974", country: "Qatar", flag: "QA" },
  { code: "+60", country: "Malaysia", flag: "MY" },
  { code: "+62", country: "Indonesia", flag: "ID" },
  { code: "+63", country: "Philippines", flag: "PH" },
  { code: "+92", country: "Pakistan", flag: "PK" },
  { code: "+880", country: "Bangladesh", flag: "BD" },
  { code: "+94", country: "Sri Lanka", flag: "LK" },
  { code: "+977", country: "Nepal", flag: "NP" },
  { code: "+27", country: "South Africa", flag: "ZA" },
  { code: "+234", country: "Nigeria", flag: "NG" },
] as const;

export const MAX_VIDEO_SIZE_BYTES = 250 * 1024 * 1024; // 250 MB per video
export const ALLOWED_VIDEO_MIME_PREFIXES = ["video/webm", "video/mp4", "video/quicktime"];
