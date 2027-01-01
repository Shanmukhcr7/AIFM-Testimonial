const DB_NAME = "aifm_student_stories_db";
const DB_VERSION = 1;
const STORE_NAME = "recordings";

export interface StoredRecording {
  key: string;
  submissionId: string;
  questionNumber: number;
  blob: Blob;
  mimeType: string;
  durationSeconds: number;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export function makeRecordingKey(submissionId: string, questionNumber: number): string {
  return `${submissionId}_q${questionNumber}`;
}

export async function saveLocalRecording(
  submissionId: string,
  questionNumber: number,
  blob: Blob,
  mimeType: string,
  durationSeconds: number
): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const record: StoredRecording = {
      key: makeRecordingKey(submissionId, questionNumber),
      submissionId,
      questionNumber,
      blob,
      mimeType,
      durationSeconds,
      updatedAt: Date.now(),
    };
    store.put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to save local recording."));
    };
  });
}

export async function getLocalRecording(
  submissionId: string,
  questionNumber: number
): Promise<StoredRecording | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(makeRecordingKey(submissionId, questionNumber));
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredRecording | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error("Failed to read local recording."));
    };
  });
}

export async function deleteLocalRecording(
  submissionId: string,
  questionNumber: number
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(makeRecordingKey(submissionId, questionNumber));
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore cleanup errors
  }
}

export async function clearSubmissionRecordings(submissionId: string): Promise<void> {
  for (let q = 1; q <= 5; q++) {
    await deleteLocalRecording(submissionId, q);
  }
}
