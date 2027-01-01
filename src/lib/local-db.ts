import fs from "fs/promises";
import path from "path";
import { google } from "googleapis";
import type { SubmissionRecord } from "@/types/submission";
import { BRAND } from "./constants";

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

function isVercel(): boolean {
  return process.env.VERCEL === "1";
}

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

async function getVercelDriveClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !redirectUri || !refreshToken) {
    throw new Error(
      "On Vercel, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, and GOOGLE_REFRESH_TOKEN must be set."
    );
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return google.drive({ version: "v3", auth: oauth2Client });
}

async function getOrCreateDriveDbFileId(): Promise<{
  drive: ReturnType<typeof google.drive>;
  fileId: string;
}> {
  const drive = await getVercelDriveClient();
  let parentId = process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID?.trim();

  if (!parentId) {
    const folderQuery = `name = '${BRAND.driveMainFolder}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const folders = await drive.files.list({
      q: folderQuery,
      fields: "files(id)",
      spaces: "drive",
    });
    if (folders.data.files?.[0]?.id) {
      parentId = folders.data.files[0].id;
    } else {
      const createdFolder = await drive.files.create({
        requestBody: {
          name: BRAND.driveMainFolder,
          mimeType: "application/vnd.google-apps.folder",
        },
        fields: "id",
      });
      parentId = createdFolder.data.id ?? undefined;
    }
  }

  if (!parentId) {
    throw new Error("Unable to locate or create AIFM Drive folder.");
  }

  const dbQuery = `name = 'AIFM_DB.json' and '${parentId}' in parents and trashed = false`;
  const files = await drive.files.list({
    q: dbQuery,
    fields: "files(id)",
    spaces: "drive",
  });

  if (files.data.files?.[0]?.id) {
    return { drive, fileId: files.data.files[0].id };
  }

  const created = await drive.files.create({
    requestBody: {
      name: "AIFM_DB.json",
      parents: [parentId],
      mimeType: "application/json",
    },
    media: {
      mimeType: "application/json",
      body: JSON.stringify(DEFAULT_DB, null, 2),
    },
    fields: "id",
  });

  if (!created.data.id) {
    throw new Error("Failed to create AIFM_DB.json in Google Drive.");
  }

  return { drive, fileId: created.data.id };
}

export async function readDb(): Promise<LocalDatabaseSchema> {
  if (isVercel()) {
    try {
      const { drive, fileId } = await getOrCreateDriveDbFileId();
      const res = await drive.files.get(
        { fileId, alt: "media" },
        { responseType: "text" }
      );
      const raw = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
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
    if (isVercel()) {
      const { drive, fileId } = await getOrCreateDriveDbFileId();
      const db = await readDb();
      const result = await fn(db);
      await drive.files.update({
        fileId,
        media: {
          mimeType: "application/json",
          body: JSON.stringify(db, null, 2),
        },
      });
      return result;
    }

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
