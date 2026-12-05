# 🛡️ AsmeTech

A certificate expiry monitoring app: track issuers, validity dates and ownership, and get Telegram alerts before certificates lapse.

Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Neon PostgreSQL** and the **Telegram Bot API**. Deploys to **Vercel** with a daily cron job.

---

## ✨ Features

- **Authentication** — email + password, bcrypt hashing, signed HTTP-only session cookies, middleware-protected routes.
- **Certificate dashboard** — validity summaries, a six-month expiry forecast, certificate health chart, and upcoming/expired certificates.
- **Certificate management** — add, edit, renew, archive and delete certificates with issuer, type, serial/domain, validity dates and notes. Renewals update the validity period and restart expiry reminders. Admins can assign certificates to any member.
- **Admin console** — create, rename and assign roles; configure each role's workspace page access; manage passwords, Telegram chat IDs, notifications and expiry checks.
- **Telegram notifications** — configure the bot token + chat ID from the UI (or env vars), send a test message, and receive expiry alerts during your warning window (default 30 days).
- **Automation** — `/api/cron/check` protected by `CRON_SECRET`, scheduled daily at 09:00 UTC on Vercel via `vercel.json`. Local development requires running the expiry check manually from the Admin Console.
- **Daily reminders** — certificates in the warning window are reported every day with the current countdown (for example, 7 days remaining today and 6 tomorrow). Admins manage each member's Telegram chat ID in the Admin Console.

---

## 🚀 Local development

Requirements: **Node.js 20.9+**, npm and a Neon PostgreSQL database.

Run these commands in PowerShell from the project folder:

```powershell
# 1. Install dependencies
npm install

# 2. Create and edit your local environment file
Copy-Item .env.example .env.local
notepad .env.local
# Set DATABASE_URL to your Neon pooled connection string.
# Generate separate AUTH_SECRET and CRON_SECRET values with:
node -p "require('node:crypto').randomBytes(32).toString('hex')"

# 3. Create tables and seed local demo data
npm run db:init

# 4. Start the app
npm run dev
```

Open **http://localhost:3000** to go directly to the sign-in page. In local development, the sign-in form is prefilled with the demo admin credentials below. Keep `SEED_DEMO_DATA="true"` only when `DATABASE_URL` points to a local/development database. `.env.local` is ignored by Git.

### Local admin sign-in

| Username | Password |
| -------- | -------- |
| `admin`  | `admin`  |

These defaults are created only when you initialize a local development database with `SEED_DEMO_DATA="true"`. They are prefilled only in local development and are rejected in production. For Vercel, initialize the database with a unique password of at least 12 characters as described below.

### Password recovery

The sign-in page can send an 8-digit, 10-minute password reset code to the Telegram chat already linked to the account in **Settings**. Users must start the workspace bot and save their numeric chat ID before they need recovery. The app does not send reset codes to arbitrary Telegram usernames. Requests are rate limited, codes can be used once, and a successful reset signs out existing sessions.

---

## 🔑 Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Neon pooled PostgreSQL connection string (`sslmode=require`). |
| `AUTH_SECRET` | ✅ | Secret used to sign session JWTs. Generate with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. |
| `CRON_SECRET` | ✅ | Bearer token that protects `/api/cron/check`; use a separate random value. |
| `SEED_DEMO_DATA` | Local only | Set to `true` for demo accounts/data on a development database. Leave unset or set to `false` for production. |
| `INITIAL_ADMIN_NAME` | DB setup only | Name for the first production admin; use when `SEED_DEMO_DATA` is not `true`. |
| `INITIAL_ADMIN_EMAIL` | DB setup only | Email for the first production admin. |
| `INITIAL_ADMIN_USERNAME` | DB setup only | Username for the first production admin; defaults to `admin`. |
| `INITIAL_ADMIN_PASSWORD` | DB setup only | First admin password, at least 12 characters. Do not add these bootstrap values to Vercel. |
| `TELEGRAM_BOT_TOKEN` | — | Optional. Overrides the token saved in the admin UI. |
| `TELEGRAM_CHAT_ID` | — | Optional default chat ID. Overrides the admin UI value. |
| `NEXT_PUBLIC_APP_URL` | — | Optional public URL used in Telegram message links (e.g. `https://your-app.vercel.app`). Vercel provides a URL automatically if omitted. |

`.env.local` is git-ignored. Never commit real credentials.

---

## 🤖 Telegram setup

1. Open Telegram, message **@BotFather** and send `/newbot`. Copy the HTTP API token.
2. Open your new bot and press **Start**.
3. Message **@userinfobot** to get your numeric chat ID.
4. Sign in as an admin → **Admin console** → **Telegram notifications**:
   - paste the bot token,
   - paste the default chat ID,
   - set the warning window (days before expiry; alerts repeat daily and recalculate the remaining days),
   - click **Save settings**, then **Send test message**.
5. In **Admin console → Team members**, edit a member's Telegram chat ID so daily alerts and password recovery codes go to their linked chat. The workspace default chat ID is used for expiry alerts when a member has no personal chat ID.
6. The daily cron sends certificate expiry alerts for records inside the warning window. Successful alerts are deduplicated per certificate per day, with remaining days recalculated on each run.

---

## ☁️ Deploy to Vercel

### Option A — Vercel dashboard

1. Push this folder to GitHub/GitLab.
2. In Vercel: **Add New → Project**, import the repository.
3. In **Settings → Environment Variables**, add `DATABASE_URL`, `AUTH_SECRET`, and `CRON_SECRET` for Production. Use a separate Neon database for Preview deployments if you enable them. Add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` only if you want environment-level Telegram defaults.
4. Generate separate, long random values for `AUTH_SECRET` and `CRON_SECRET`; never use the demo credentials or commit secrets.
5. Deploy. Vercel detects Next.js automatically. Select **Node.js 20.x** in the project settings.
6. Initialize the production database once, from your local machine, without demo records. This also applies member page-permission updates, removes the retired Settings permission, and preserves access for accounts that had only that permission:
   ```powershell
   vercel login
   vercel link
   vercel env pull .env.production.local --environment=production
   notepad .env.production.local
   ```
   Add `SEED_DEMO_DATA="false"` and temporary values for `INITIAL_ADMIN_NAME="Asmelash Haile"`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_USERNAME="admin"`, and a unique `INITIAL_ADMIN_PASSWORD` of at least 12 characters to `.env.production.local`. Then run:
   ```powershell
   node --env-file=.env.production.local scripts/init-db.mjs
   node --env-file=.env.production.local scripts/check-db.mjs
   ```
   Remove the temporary `INITIAL_ADMIN_*` lines from `.env.production.local` after initialization; the file is Git-ignored. Do not use the development database or enable `SEED_DEMO_DATA` for this step.
   If this database already contains the published demo accounts, change or remove their passwords before making the deployment public; initialization does not delete existing accounts.
7. Redeploy if you changed any Vercel environment variables after the initial deployment.

For an existing production database, run `scripts/init-db.mjs` against its environment before deploying an app update that adds schema changes. The script applies idempotent migrations and keeps the existing admin credentials unchanged when `INITIAL_ADMIN_*` values are omitted. Never set `SEED_DEMO_DATA="true"` for production.
8. The daily cron in `vercel.json` runs at 09:00 UTC. Vercel sends the `CRON_SECRET` as a bearer token. Hobby supports daily schedules.

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel login
vercel link
vercel env add DATABASE_URL production
vercel env add AUTH_SECRET production
vercel env add CRON_SECRET production
vercel --prod
```

To test a production build locally, keep `.env.local` pointed at your development database, then run `npm run build` followed by `npm run start`. Never point local development at your production database.

---

## 🔌 API overview

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | public | Sign in with username and password; sets session cookie. |
| `POST` | `/api/auth/logout` | user | Clear session. |
| `POST` | `/api/auth/password-reset/request` | public | Send a one-time reset code to the account's linked Telegram chat. |
| `POST` | `/api/auth/password-reset/verify` | public | Verify a reset code and set a new password. |
| `GET/POST` | `/api/certificates` | page permission | List / create certificates; inventory and add permissions are checked separately. |
| `PATCH/DELETE` | `/api/certificates/[id]` | inventory permission + owner or admin | Update / delete a certificate. |
| `POST` | `/api/certificates/[id]/renew` | inventory permission + owner or admin | Renew an active certificate's validity period. |
| `POST` | `/api/admin/users` | admin | Create account and assign a role. |
| `PATCH/DELETE` | `/api/admin/users/[id]` | admin | Change role, password or Telegram chat ID / delete member. |
| `POST` | `/api/admin/roles` | admin | Create a role with workspace page access. |
| `PATCH/DELETE` | `/api/admin/roles/[id]` | admin | Edit a role or delete an unused custom role. |
| `PATCH` | `/api/admin/settings` | admin | Telegram + notification settings. |
| `POST` | `/api/admin/telegram-test` | admin | Send a test message. |
| `POST` | `/api/admin/run-check` | admin | Run the expiry sweep manually. |
| `GET` | `/api/cron/check` | `CRON_SECRET` | Daily automated expiry sweep. |

---

## 🗄️ Database schema

- `users` — accounts, unique username, email, bcrypt password hash, assigned role, legacy per-user page permissions, Telegram chat ID, session version.
- `app_roles` — built-in and custom roles, their workspace page permissions, and protected Admin Console privilege.
- `password_reset_requests` — short-lived, hashed reset codes and rate-limit records.
- `certificates` — owner, name, issuer, type, serial/domain, validity dates, status, last notification timestamp.
- `notifications` — delivery audit log (`sent` / `failed` / `skipped`).
- `app_settings` — key/value store for Telegram settings and the warning window.
- `licenses` — legacy records are retained for existing databases; the current tracker uses `certificates`.

Tables are created idempotently by `scripts/init-db.mjs`. Run `npm run db:init` after deploying schema changes so existing databases receive the `app_roles` table and role migration. Set `SEED_DEMO_DATA="true"` only for a local development database to seed local accounts and sample data. This creates the local `admin` / `admin` account. Otherwise, provide `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and a unique `INITIAL_ADMIN_PASSWORD` (at least 12 characters) to create or reset the initial admin; the username defaults to `admin`. Do not store these bootstrap values in Vercel's runtime environment. Existing accounts are not automatically removed.

---

## 🧪 Useful scripts

```bash
npm run dev       # local dev server
npm run build     # production build
npm run start     # serve the production build
npm run db:init   # create tables + seed demo data
npm run db:check  # print row counts per table
```

---

## 🔒 Security notes

- Session cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- Every API route re-checks the session and resource ownership server-side.
- Page permissions are checked on both page routes and APIs. Admin Console remains restricted to the Admin role; there is no member Settings page.
- Admin-only routes verify the role from the database, not just the JWT.
- The cron endpoint requires the `CRON_SECRET` bearer token.
- **Rotate your Neon password if it was ever shared in plain text** (Neon dashboard → Project → Roles → Reset password), then update `DATABASE_URL` locally and in Vercel.
