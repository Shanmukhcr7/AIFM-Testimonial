# AIFM Student Stories

**Tagline:** *YOUR IMAGINATION. YOUR FILM. YOUR STORY.*

AIFM Student Stories is a production-ready video testimonial collection platform built for **AIFM**. Students record five individual video responses directly in their browser, with automatic chunked resumable uploads to private Google Drive folders, IndexedDB local recovery, local server-side JSON persistence (`data/db.json`), WhatsApp Click-to-Chat notification, and an Admin Studio dashboard with direct access (no login required).

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` (development) or `.env` (production) and fill in all values:

| Variable | Visibility | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | Base URL of your app (e.g. `https://stories.aifm.studio`) |
| `DATA_DIR` | Server-only | Optional path for `db.json` storage (defaults to `./data`) |
| `GOOGLE_CLIENT_ID` | Server-only | Google OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Server-only | Google OAuth 2.0 Client Secret |
| `GOOGLE_REDIRECT_URI` | Server-only | Must match `<APP_URL>/api/admin/drive/callback` |
| `GOOGLE_REFRESH_TOKEN` | Server-only | Optional initial refresh token (or connect via `/admin/settings`) |
| `GOOGLE_DRIVE_PARENT_FOLDER_ID` | Server-only | Optional existing Drive folder ID (auto-creates `AIFM STUDENT TESTIMONIALS` if blank) |
| `WHATSAPP_NUMBER` | Server-only | Destination WhatsApp number without `+` (e.g. `919876543210`) |
| `SESSION_SECRET` | Server-only | 64-char hex secret (`openssl rand -hex 32`) |

---

## 2. Google Drive OAuth 2.0 Guide

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select your project.
2. Enable the **Google Drive API**.
3. Configure **OAuth Consent Screen** (External or Internal; add your Google account as a Test User if in Testing mode).
4. Go to **Credentials -> Create Credentials -> OAuth client ID** (Web application):
   - Authorized redirect URIs:
     - Local: `http://localhost:3000/api/admin/drive/callback`
     - Production: `https://your-domain.com/api/admin/drive/callback`
5. Copy Client ID and Client Secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
6. Start the app, open `/admin/settings`, and click **Connect Google Drive** to authorize and store your refresh token.

---

## 3. Local Development

```bash
npm install
cp .env.example .env.local
# Fill in .env.local
npm run dev
```

Open `http://localhost:3000` in your browser. Note that `getUserMedia()` requires `localhost` or `HTTPS`.

---

## 4. Hostinger KVM VPS Deployment

1. **Provision VPS**: Ubuntu 22.04/24.04 with Node.js 20+, Nginx, and Certbot (SSL is mandatory for browser camera/mic access).
2. **Build Standalone Production Bundle**:
   ```bash
   npm ci
   npm run build
   ```
   Copy `.next/standalone`, `.next/static`, `public`, and `.env` to your VPS (e.g. `/var/www/aifm-stories`).
3. **Run with PM2**:
   ```bash
   npm install -g pm2
   PORT=3000 pm2 start server.js --name aifm-stories
   pm2 save && pm2 startup
   ```
4. **Configure Nginx Reverse Proxy + SSL**:
   ```nginx
   server {
       server_name stories.yourdomain.com;
       client_max_body_size 10M; # Videos upload in 2MB resumable chunks

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_read_timeout 300s;
       }
   }
   ```
   Run `sudo certbot --nginx -d stories.yourdomain.com` to enable HTTPS.
