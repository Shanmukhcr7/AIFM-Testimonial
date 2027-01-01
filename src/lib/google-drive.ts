import { google, type drive_v3 } from "googleapis";
import { BRAND } from "./constants";
import { sanitizeForFileName } from "./utils";
import { mutateDb, readDb } from "./local-db";

const DRIVE_SCOPES = ["https://www.googleapis.com/auth/drive.file"];

export function isGoogleOAuthConfigured(): boolean {
  const id = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  const redirect = process.env.GOOGLE_REDIRECT_URI;
  return Boolean(
    id &&
      secret &&
      redirect &&
      !id.startsWith("your_") &&
      !secret.startsWith("your_")
  );
}

export function createOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Google OAuth 2.0 credentials are not configured.");
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function getGoogleAuthUrl(state: string): string {
  const oauth2Client = createOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: DRIVE_SCOPES,
    state,
  });
}

async function getStoredRefreshToken(): Promise<string | null> {
  try {
    const db = await readDb();
    if (db.googleDrive?.refreshToken) {
      return db.googleDrive.refreshToken;
    }
  } catch {
    // Fall back to env var
  }

  const envToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (envToken && !envToken.startsWith("your_")) {
    return envToken;
  }
  return null;
}

export async function saveRefreshToken(refreshToken: string, email?: string) {
  await mutateDb((db) => {
    db.googleDrive = {
      refreshToken,
      connectedEmail: email ?? null,
      updatedAt: new Date().toISOString(),
    };
  });
}

export async function getAuthorizedDriveClient(): Promise<{
  drive: drive_v3.Drive;
  oauth2Client: InstanceType<typeof google.auth.OAuth2>;
}> {
  const refreshToken = await getStoredRefreshToken();
  if (!refreshToken) {
    throw new Error("Google Drive is not connected. Authorization is required in /admin/settings.");
  }

  const oauth2Client = createOAuth2Client();
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const drive = google.drive({ version: "v3", auth: oauth2Client });
  return { drive, oauth2Client };
}

export async function checkDriveConnectionStatus(): Promise<{
  status: "CONNECTED" | "NOT CONNECTED" | "ACTION REQUIRED";
  email?: string;
  folderName?: string;
  error?: string;
}> {
  if (!isGoogleOAuthConfigured()) {
    return { status: "NOT CONNECTED", error: "Google OAuth client credentials missing." };
  }

  const refreshToken = await getStoredRefreshToken();
  if (!refreshToken) {
    return { status: "ACTION REQUIRED", error: "Google Drive authorization required." };
  }

  try {
    const { drive } = await getAuthorizedDriveClient();
    const about = await drive.about.get({ fields: "user(emailAddress)" });
    return {
      status: "CONNECTED",
      email: about.data.user?.emailAddress ?? undefined,
      folderName: BRAND.driveMainFolder,
    };
  } catch (err) {
    return {
      status: "ACTION REQUIRED",
      error: err instanceof Error ? err.message : "Failed to verify Google Drive token.",
    };
  }
}

export async function ensureMainFolder(drive: drive_v3.Drive): Promise<string> {
  const configuredId = process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID?.trim();
  if (configuredId) {
    try {
      const existing = await drive.files.get({
        fileId: configuredId,
        fields: "id, trashed",
      });
      if (existing.data.id && !existing.data.trashed) {
        return existing.data.id;
      }
    } catch {
      // Fall through to search/create by name
    }
  }

  const query = `name = '${BRAND.driveMainFolder}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const list = await drive.files.list({
    q: query,
    fields: "files(id, name)",
    spaces: "drive",
  });

  if (list.data.files && list.data.files.length > 0 && list.data.files[0].id) {
    return list.data.files[0].id;
  }

  const created = await drive.files.create({
    requestBody: {
      name: BRAND.driveMainFolder,
      mimeType: "application/vnd.google-apps.folder",
    },
    fields: "id",
  });

  if (!created.data.id) {
    throw new Error("Failed to create main AIFM Google Drive folder.");
  }
  return created.data.id;
}

export async function ensureStudentFolder(
  drive: drive_v3.Drive,
  studentName: string,
  submissionId: string
): Promise<{ folderId: string; folderUrl: string }> {
  const parentId = await ensureMainFolder(drive);
  const folderName = `${sanitizeForFileName(studentName)}_${submissionId}`;

  const query = `name = '${folderName}' and '${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const list = await drive.files.list({
    q: query,
    fields: "files(id, webViewLink)",
    spaces: "drive",
  });

  if (list.data.files && list.data.files.length > 0 && list.data.files[0].id) {
    const id = list.data.files[0].id;
    return {
      folderId: id,
      folderUrl:
        list.data.files[0].webViewLink ?? `https://drive.google.com/drive/folders/${id}`,
    };
  }

  const created = await drive.files.create({
    requestBody: {
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentId],
    },
    fields: "id, webViewLink",
  });

  if (!created.data.id) {
    throw new Error("Failed to create student Google Drive folder.");
  }

  return {
    folderId: created.data.id,
    folderUrl:
      created.data.webViewLink ??
      `https://drive.google.com/drive/folders/${created.data.id}`,
  };
}

export async function initiateDriveResumableUpload(params: {
  folderId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}): Promise<string> {
  const { oauth2Client } = await getAuthorizedDriveClient();
  const { token } = await oauth2Client.getAccessToken();
  if (!token) {
    throw new Error("Unable to obtain Google Drive access token.");
  }

  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,mimeType",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": params.mimeType,
        "X-Upload-Content-Length": String(params.fileSize),
      },
      body: JSON.stringify({
        name: params.fileName,
        parents: [params.folderId],
      }),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to initiate Google Drive upload (${response.status}): ${text}`);
  }

  const uploadUrl = response.headers.get("location");
  if (!uploadUrl) {
    throw new Error("Google Drive did not return a resumable upload location.");
  }
  return uploadUrl;
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  try {
    const { drive } = await getAuthorizedDriveClient();
    await drive.files.delete({ fileId });
  } catch {
    // Best-effort cleanup if old file was already removed
  }
}

export async function verifyDriveFile(fileId: string): Promise<{
  id: string;
  name: string;
  size: number;
  mimeType: string;
} | null> {
  try {
    const { drive } = await getAuthorizedDriveClient();
    const res = await drive.files.get({
      fileId,
      fields: "id, name, size, mimeType, trashed",
    });
    if (!res.data.id || res.data.trashed) return null;
    return {
      id: res.data.id,
      name: res.data.name ?? "",
      size: Number(res.data.size ?? 0),
      mimeType: res.data.mimeType ?? "video/webm",
    };
  } catch {
    return null;
  }
}
