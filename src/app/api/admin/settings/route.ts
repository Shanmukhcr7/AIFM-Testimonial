import { NextResponse } from "next/server";
import { checkDriveConnectionStatus } from "@/lib/google-drive";
import { BRAND } from "@/lib/constants";

export async function GET() {
  try {
    const driveStatus = await checkDriveConnectionStatus();
    const whatsappNumber = process.env.WHATSAPP_NUMBER ?? "";

    return NextResponse.json({
      whatsappNumber: whatsappNumber || "Not configured",
      googleDrive: {
        status: driveStatus.status,
        connectedEmail: driveStatus.email ?? null,
        destinationFolder: BRAND.driveMainFolder,
        parentFolderIdSet: Boolean(process.env.GOOGLE_DRIVE_PARENT_FOLDER_ID),
        error: driveStatus.error ?? null,
      },
      storage: {
        status: "CONNECTED",
        engine: "Local JSON Store (data/db.json)",
      },
      app: {
        name: BRAND.platform,
        brand: BRAND.name,
        version: "1.0.0",
        environment: process.env.NODE_ENV ?? "development",
      },
    });
  } catch (err) {
    console.error("GET /api/admin/settings error:", err);
    return NextResponse.json(
      { error: "Failed to load settings." },
      { status: 500 }
    );
  }
}
