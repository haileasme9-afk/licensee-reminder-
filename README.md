# 🛡️ LicenseGuard

A license expiry monitoring app: track software subscriptions, see renewal dates on a dashboard, and get Telegram alerts before anything lapses.

Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Neon PostgreSQL** and the **Telegram Bot API**. Deploys to **Vercel** with a daily cron job.

---

## ✨ Features

- **Authentication** — email + password, bcrypt hashing, signed HTTP-only session cookies, middleware-protected routes.
- **Beautiful dashboard** — KPI cards (total / active / expiring / expired), six-month renewal chart, annual spend, "needs attention" list, live search, filters and sorting.
- **License management** — add, edit and delete licenses with product, vendor, key, seats, cost, purchase date, expiry date and notes. Admins can assign licenses to any member.
- **Admin console** — members list with roles, license counts, Telegram chat IDs, create/delete members, promote/demote admins, notification log and a manual expiry-check trigger.
- **Telegram notifications** — configure the bot token + chat ID from the UI (or env vars), send a test message, and receive a daily report for licenses inside your warning window (default 30 days).
- **Automation** — `/api/cron/check` protected by `CRON_SECRET`, scheduled daily at 09:00 UTC via `vercel.json`.
- **Per-user alerts** — each member can save their own Telegram chat ID from the dashboard.

---

## 🚀 Local development

Requirements: **Node.js 20+** and a Neon PostgreSQL database.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# then edit .env.local and paste your DATABASE_URL + secrets

# 3. Create tables + seed demo data
npm run db:init

# 4. Start the app
npm run dev
```

Open **http://localhost:3000**.

### Demo accounts

| Role  | Email                   | Password    |
| ----- | ----------------------- | ----------- |
| Admin | `admin@licenseguard.app` | `Admin123!` |
| User  | `demo@licenseguard.app`  | `Demo123!`  |
| User  | `priya@acme.io`          | `User1234!` |

> The login page has one-click demo buttons.

---

## 🔑 Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Neon pooled PostgreSQL connection string (`sslmode=require`). |
| `AUTH_SECRET` | ✅ | Secret used to sign session JWTs. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `CRON_SECRET` | ✅ | Bearer token that protects `/api/cron/check`. |
| `TELEGRAM_BOT_TOKEN` | — | Optional. Overrides the token saved in the admin UI. |
| `TELEGRAM_CHAT_ID` | — | Optional default chat ID. Overrides the admin UI value. |
| `NEXT_PUBLIC_APP_URL` | — | Public URL used in Telegram message links (e.g. `https://your-app.vercel.app`). |

`.env.local` is git-ignored. Never commit real credentials.

---

## 🤖 Telegram setup

1. Open Telegram, message **@BotFather** and send `/newbot`. Copy the HTTP API token.
2. Open your new bot and press **Start**.
3. Message **@userinfobot** to get your numeric chat ID.
4. Sign in as an admin → **Admin console** → **Telegram notifications**:
   - paste the bot token,
   - paste the default chat ID,
   - set the warning window (days before expiry),
   - click **Save settings**, then **Send test message**.
5. Each member can optionally paste their own chat ID on the dashboard so alerts go to them directly.
6. The daily cron sends one report per member with all licenses inside the warning window. Alerts are deduplicated per license per day.

---

## ☁️ Deploy to Vercel

### Option A — Vercel dashboard

1. Push this folder to GitHub/GitLab.
2. In Vercel: **Add New → Project**, import the repository.
3. Add the environment variables from the table above (use the **production** Neon connection string).
4. Deploy. Vercel detects Next.js automatically.
5. The daily cron defined in `vercel.json` is registered on deploy. On the Hobby plan, crons run once per day — `0 9 * * *` is valid.
6. After the first deploy, run the DB init script once against Neon:
   ```bash
   npm run db:init
   ```

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel login
vercel link
vercel env add DATABASE_URL
vercel env add AUTH_SECRET
vercel env add CRON_SECRET
vercel --prod
```

---

## 🔌 API overview

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | public | Sign in, sets session cookie. |
| `POST` | `/api/auth/register` | public | Self-service member signup. |
| `POST` | `/api/auth/logout` | user | Clear session. |
| `GET/POST` | `/api/licenses` | user | List / create licenses. |
| `PATCH/DELETE` | `/api/licenses/[id]` | owner or admin | Update / delete a license. |
| `PATCH` | `/api/account/telegram` | user | Save personal Telegram chat ID. |
| `POST` | `/api/admin/users` | admin | Create member. |
| `PATCH/DELETE` | `/api/admin/users/[id]` | admin | Role change / delete member. |
| `PATCH` | `/api/admin/settings` | admin | Telegram + notification settings. |
| `POST` | `/api/admin/telegram-test` | admin | Send a test message. |
| `POST` | `/api/admin/run-check` | admin | Run the expiry sweep manually. |
| `GET` | `/api/cron/check` | `CRON_SECRET` | Daily automated expiry sweep. |

---

## 🗄️ Database schema

- `users` — accounts, bcrypt password hash, role (`admin` / `user`), Telegram chat ID.
- `licenses` — product, vendor, key, seats, cost, currency, purchase/expiry dates, status, last notification timestamp.
- `notifications` — delivery audit log (`sent` / `failed` / `skipped`).
- `app_settings` — key/value store for the Telegram bot token, default chat ID and warning window.

Tables are created idempotently by `scripts/init-db.mjs` (safe to re-run; demo data is only seeded when the licenses table is empty).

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
- Admin-only routes verify the role from the database, not just the JWT.
- The cron endpoint requires the `CRON_SECRET` bearer token.
- **Rotate your Neon password if it was ever shared in plain text** (Neon dashboard → Project → Roles → Reset password), then update `DATABASE_URL` locally and in Vercel.
