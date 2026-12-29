# PulseDM — Instagram Auto-DM Studio

A full-stack web dashboard to connect your Instagram Professional account (Creator or Business) using the official **Instagram API with Instagram Login** (`graph.instagram.com/v26.0`) and automatically reply to comments, story replies, and DM keywords.

## Features
- **Official Instagram OAuth Connection** — Exchanges auth code for a 60-day long-lived token, syncs posts/reels, supports token refresh and disconnect.
- **Demo Mode & Webhook Simulator** — Test automation rules end-to-end immediately with zero Meta setup required.
- **Automation Rule Builder** — Comment-to-DM, DM Keyword, and Story Reply rules with live Instagram DM phone preview, `{{username}}` / `{{keyword}}` variables, optional public comment reply, and optional link CTA.
- **Meta Webhook Handler** — `GET /webhooks/instagram` challenge verification + `POST /webhooks/instagram` HMAC-SHA256 signature verification (`X-Hub-Signature-256`) and duplicate-event protection.
- **Activity Logs & Analytics** — Searchable event history, payload inspector, and 7-day DM volume chart.

## Quick Start

```bash
cd instagram-auto-dm
npm install
npm run dev
```

Open `http://localhost:5173`.

## Connecting a Real Instagram Account
1. Copy `.env.example` to `.env`.
2. Create an app at `https://developers.facebook.com/apps/` and add **Instagram API with Instagram Login**.
3. Fill in `META_APP_ID`, `META_APP_SECRET`, and `WEBHOOK_VERIFY_TOKEN` in `.env`.
4. Add `http://localhost:3001/api/auth/instagram/callback` as an OAuth Redirect URI.
5. Expose port `3001` via HTTPS (e.g. `ngrok http 3001`) and configure the Webhook Callback URL as `https://<your-domain>/webhooks/instagram`, subscribed to `comments` and `messages`.
6. Restart `npm run dev` and click **Connect with Instagram** inside the **Connect Account** page.
