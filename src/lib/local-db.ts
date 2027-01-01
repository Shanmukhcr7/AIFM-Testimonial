import fs from "fs/promises";
import path from "path";
import type { SubmissionRecord } from "@/types/submission";

export interface UploadSessionMeta {
  submissionId: string;
  questionNumber: number;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadUri: string;
  previousDriveFileId: string | null;
  createdAt: string;
}

export interface GoogleDriveStoredConfig {
  refreshToken: string;
  connectedEmail: string | null;
  updatedAt: string;
}

export interface LocalDatabaseSchema {
  counters: Record<string, number>;
  submissions: Record<string, SubmissionRecord>;
  uploadSessions: Record<string, UploadSessionMeta>;
  googleDrive: GoogleDriveStoredConfig | null;
}

const DEFAULT_DB: LocalDatabaseSchema = {
  counters: {},
  submissions: {},
  uploadSessions: {},
  googleDrive: null,
};

function getDbFilePath(): string {
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(process.cwd(), "data");
  return path.join(dataDir, "db.json");
}

let lockChain: Promise<void> = Promise.resolve();

async function ensureDbFile(): Promise<string> {
  const dbPath = getDbFilePath();
  await fs.mkdir(path.dirname(dbPath), { recursive: true });
  try {
    await fs.access(dbPath);
  } catch {
    await fs.writeFile(dbPath, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
  }
  return dbPath;
}

export async function readDb(): Promise<LocalDatabaseSchema> {
  const dbPath = await ensureDbFile();
  const raw = await fs.readFile(dbPath, "utf8");
  try {
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseSchema>;
    return {
      counters: parsed.counters ?? {},
      submissions: parsed.submissions ?? {},
      uploadSessions: parsed.uploadSessions ?? {},
      googleDrive: parsed.googleDrive ?? null,
    };
  } catch {
    return { ...DEFAULT_DB };
  }
}

export async function mutateDb<T>(
  fn: (db: LocalDatabaseSchema) => Promise<T> | T
): Promise<T> {
  const previous = lockChain;
  let release!: () => void;
  lockChain = new Promise<void>((resolve) => {
    release = resolve;
  });

  await previous;
  try {
    const dbPath = await ensureDbFile();
    const db = await readDb();
    const result = await fn(db);
    const tmpPath = `${dbPath}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmpPath, dbPath);
    return result;
  } finally {
    release();
  }
}
