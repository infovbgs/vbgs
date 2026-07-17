# Trust — Charity Platform

A full-stack platform for a charitable trust: public-facing site (projects, stories, gallery, donations) plus an admin dashboard for managing content and operations.

## Stack

- **Frontend** — [Next.js](frontend) 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, React Hook Form + Zod, Tiptap rich text editor.
- **Backend** — [NestJS](backend) 11, Prisma ORM, JWT auth (Passport), Razorpay (donations/subscriptions), Cloudinary (media), Nodemailer.
- **Database** — PostgreSQL (via Docker Compose) for production/dev parity; SQLite (`dev.db`) as the local Prisma default.

## Project structure

```
trust/
├── frontend/    Next.js app (public site + admin dashboard)
├── backend/     NestJS API (auth, donations, projects, gallery, blog, newsletter, ...)
└── docker-compose.yml   Postgres service for local development
```

## Backend features

Auth, audit logging, blog, donations (one-time + monthly via Razorpay), gallery, mail, newsletter, notifications, project management, reviews, stats, and contact/support intake — see [backend/src](backend/src) for individual modules.

## Getting started

### 1. Database

```bash
docker compose up -d
```

Starts a Postgres container (`charity_db`) on port `5432`. Alternatively, the backend defaults to a local SQLite file (`backend/dev.db`) if you don't need Postgres for your workflow.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in required values, see below
npx prisma migrate dev
npm run start:dev
```

Required environment variables (see [backend/.env.example](backend/.env.example)):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Prisma connection string |
| `JWT_SECRET` | Signs/verifies auth JWTs — app refuses to start without it |
| `FRONTEND_URL` | Must match the deployed frontend origin(s); used for CORS and email links |
| `SMTP_*`, `MAIL_FROM` | Outgoing email (newsletters, digests) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Required for all donation flows |
| `GOOGLE_SHEET_WEBHOOK_URL` | Optional — forwards contact/newsletter leads to a Google Sheet |

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs at `http://localhost:3000` by default.

## Notes

- `frontend/AGENTS.md` flags that this project pins a Next.js version with breaking changes from the training-data baseline — check `frontend/node_modules/next/dist/docs/` before relying on familiar Next.js APIs/conventions.
- Donation endpoints (`/donate/order`, `/donate/verify`, `/donate/subscribe`) will error until Razorpay credentials are configured; the rest of the app is unaffected.
