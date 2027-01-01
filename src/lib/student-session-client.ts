const SESSION_TOKEN_KEY = "aifm_student_session_token";
const SUBMISSION_ID_KEY = "aifm_student_submission_id";

export function saveStudentSession(submissionId: string, sessionToken: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SUBMISSION_ID_KEY, submissionId);
    window.localStorage.setItem(SESSION_TOKEN_KEY, sessionToken);
  } catch {
    // Ignore storage quota errors; HTTP-only cookie is primary
  }
}

export function getStoredSessionToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredSubmissionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SUBMISSION_ID_KEY);
  } catch {
    return null;
  }
}

export function clearStoredStudentSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_TOKEN_KEY);
    window.localStorage.removeItem(SUBMISSION_ID_KEY);
  } catch {
    // Ignore
  }
}

export async function fetchStudentApi(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const token = getStoredSessionToken();
  const headers = new Headers(init.headers);
  if (token && !headers.has("x-aifm-session")) {
    headers.set("x-aifm-session", token);
  }
  return fetch(url, { ...init, headers });
}
