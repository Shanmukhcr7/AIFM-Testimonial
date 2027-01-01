import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { createOAuth2Client, saveRefreshToken } from "@/lib/google-drive";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const expectedState = req.cookies.get("aifm_drive_oauth_state")?.value;

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/admin/settings?drive=error&reason=${encodeURIComponent(error)}`
    );
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      `${baseUrl}/admin/settings?drive=error&reason=invalid_state`
    );
  }

  try {
    const oauth2Client = createOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      return NextResponse.redirect(
        `${baseUrl}/admin/settings?drive=error&reason=no_refresh_token`
      );
    }

    oauth2Client.setCredentials(tokens);
    const drive = google.drive({ version: "v3", auth: oauth2Client });
    const about = await drive.about.get({ fields: "user(emailAddress)" });

    await saveRefreshToken(
      tokens.refresh_token,
      about.data.user?.emailAddress ?? undefined
    );

    const response = NextResponse.redirect(
      `${baseUrl}/admin/settings?drive=connected`
    );
    response.cookies.delete("aifm_drive_oauth_state");
    return response;
  } catch (err) {
    console.error("Google Drive OAuth callback error:", err);
    return NextResponse.redirect(
      `${baseUrl}/admin/settings?drive=error&reason=token_exchange_failed`
    );
  }
}
