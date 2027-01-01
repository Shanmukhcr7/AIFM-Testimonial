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
    shortTitle: "Introduction",
    title: "QUESTION 01 — INTRODUCTION",
    prompt:
      "Please introduce yourself. Tell us your name, where you're from, and a little about your creative interests.",
    hint: "Tell us a little about yourself and what interests you about filmmaking and creativity.",
    recommendedDuration: "30–45 seconds",
    driveFileBaseName: "01_Introduction",
  },
  {
    number: 2,
    shortTitle: "Before Joining",
    title: "QUESTION 02 — BEFORE LEARNING AI FILM MAKING",
    prompt:
      "Before joining AIFM, did you know how AI could be used to create films, cinematic videos, advertisements or animations? What did you think about AI filmmaking?",
    hint: "Share what you knew about AI filmmaking before starting this journey.",
    recommendedDuration: "30–45 seconds",
    driveFileBaseName: "02_Before_Joining",
  },
  {
    number: 3,
    shortTitle: "Learning Experience",
    title: "QUESTION 03 — LEARNING EXPERIENCE",
    prompt:
      "How has your experience been learning AI filmmaking at AIFM? What tools, techniques or creative workflows did you enjoy learning the most?",
    hint: "Talk about your learning experience, favourite tools and the creative techniques you discovered.",
    recommendedDuration: "45–60 seconds",
    driveFileBaseName: "03_Learning_Experience",
  },
  {
    number: 4,
    shortTitle: "Your Creations",
    title: "QUESTION 04 — YOUR CREATIONS",
    prompt:
      "Tell us about the AI films, advertisements, animations, micro dramas or other creative projects you have made during the course. How did it feel to turn your imagination into actual videos using AI?",
    hint: "Share your favourite project and explain what you created.",
    recommendedDuration: "45–60 seconds",
    driveFileBaseName: "04_Projects",
  },
  {
    number: 5,
    shortTitle: "Overall Experience",
    title: "QUESTION 05 — OVERALL EXPERIENCE",
    prompt:
      "How has AIFM changed the way you think about filmmaking and creativity? Would you recommend this AI filmmaking journey to someone who wants to become an AI filmmaker? Why?",
    hint: "Share your overall experience and what you would tell someone considering joining AIFM.",
    recommendedDuration: "45–60 seconds",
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
