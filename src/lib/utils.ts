import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sanitizeForFileName(input: string): string {
  return input
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 60) || "Student";
}

export function getExtensionFromMimeType(mimeType: string): string {
  const normalized = mimeType.toLowerCase().split(";")[0].trim();
  if (normalized === "video/mp4") return "mp4";
  if (normalized === "video/quicktime") return "mov";
  if (normalized === "video/webm") return "webm";
  return "webm";
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function buildWhatsAppUrl(
  destinationNumber: string,
  studentName: string,
  submissionId: string
): string {
  const cleanNumber = destinationNumber.replace(/[^0-9]/g, "");
  const message = `Hello AIFM! I have successfully completed all five testimonial recordings for AIFM Student Stories.\n\nName: ${studentName}\nSubmission ID: ${submissionId}\n\nPlease review my testimonial.\n\nThank you!`;
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

export function buildAdminWhatsAppStudentUrl(
  countryCode: string,
  whatsappNumber: string,
  studentName: string,
  submissionId: string
): string {
  const cleanCode = countryCode.replace(/[^0-9]/g, "");
  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, "");
  const fullNumber = cleanPhone.startsWith(cleanCode)
    ? cleanPhone
    : `${cleanCode}${cleanPhone}`;
  const message = `Hello ${studentName}! This is the AIFM team regarding your Student Stories submission (${submissionId}). Thank you for sharing your AI filmmaking journey with us!`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}
