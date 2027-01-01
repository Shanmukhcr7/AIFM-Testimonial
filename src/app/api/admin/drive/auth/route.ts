import crypto from "crypto";
import { NextResponse } from "next/server";
import { getGoogleAuthUrl, isGoogleOAuthConfigured } from "@/lib/google-drive";

export async function GET() {
  try {
    if (!isGoogleOAuthConfigured()) {
      return NextResponse.json(
        {
          error:
            "Google OAuth 2.0 client credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI) are not configured.",
        },
        { status: 503 }
      );
    }

    const state = crypto.randomBytes(16).toString("hex");
    const authUrl = getGoogleAuthUrl(state);

    const response = NextResponse.json({ authUrl });
    response.cookies.set("aifm_drive_oauth_state", state, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });

    return response;
  } catch (err) {
    console.error("GET /api/admin/drive/auth error:", err);
    return NextResponse.json(
      { error: "Failed to generate Google OAuth URL." },
      { status: 500 }
    );
  }
}
