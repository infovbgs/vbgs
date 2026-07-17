# VBGS Charitable Trust — Charity Platform

A production-ready full-stack platform for a charitable trust featuring a beautiful, public-facing portal (campaigns, impact stories, gallery, donations) and a secure administrative dashboard for managing trust operations.

---

## Technical Stack

* **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Vanilla CSS + Tailwind CSS 4, TanStack Query, React Hook Form + Zod validation, Framer Motion, and Lucide icons.
* **Backend**: NestJS 11, Prisma ORM, JWT Passport Authentication, Helmet Security, Rate Limiter (NestJS Throttler), Razorpay Payment Gateway, Cloudinary Media Engine, and Nodemailer.
* **Database**: PostgreSQL (via Docker Compose for production/dev parity) with fallback SQLite support.

---

## Project Structure

```
trust/
├── frontend/          Next.js app (public landing pages + donor/admin portals)
├── backend/           NestJS REST API (auth, donations, newsletter, support, etc.)
├── docker-compose.yml Postgres DB container definition
└── README.md          Project guidelines and setup instructions
```

---

## Features

### Public Portal
* **Projects & Campaigns**: Browse ongoing trust initiatives, view funding targets, tracking progress bars, and filter active campaigns.
* **Stories & Impact Blogs**: Read rich editorial articles showing operations direct from the field. Dynamic routing fetches details by slug with payload-optimized listings.
* **Responsive Donations**: One-time contributions and monthly recurring pledges integrated with Razorpay. Handles automatic 80G tax-exemption receipts generation in PDF format.
* **Interactive Media Gallery**: Grid views of ground activities.
* **Self-Serve Unsubscriptions**: Legal-compliance newsletter unsubscribes via a one-click landing page verifying subscriber status.

### Security & Hardening
* **Passwordless OTP Sign In**: Tabbed email OTP login supporting focus-shifting inputs.
* **Brute-Force Protection**: 15-minute account lockouts on emails hitting 5 failed consecutive OTP entries. Enforced on both request and verification endpoints.
* **Submit Debouncing**: Frontend handlers filter double submits on rapid clicks.
* **HTTP Header Security**: Integration of Helmet middleware shielding against XSS, clickjacking, and MIME-sniffing.
* **Proxy Trust Integration**: Configured Express proxy trust settings allowing rate limiters to read client IP addresses correctly over HTTPS.
* **Aligned Form Validation**: Standardized min-length validation schemas across client forms and backend database DTOs.

### Administrative Panel
* **Campaign Manager**: Create and update fundraising goals, descriptions, and banner images.
* **Story Composer**: Rich Tiptap editing canvas for publishing editorial stories.
* **Donor & Subscriber Ledgers**: View comprehensive transaction logs, active pledges, and contact submissions.
* **Broadcast Engine**: Compose custom HTML email announcements to all active subscribers.

---

## Getting Started

### 1. Database Provisioning
Ensure Docker is installed and run:
```bash
docker compose up -d
```
Starts a PostgreSQL service (`charity_db`) on port `5432`. Alternatively, if you do not use Docker, the NestJS API falls back to a local SQLite database file (`dev.db`).

### 2. Backend API Setup
```bash
cd backend
npm install
cp .env.example .env
# Open .env and adjust variables (see table below)
npx prisma migrate dev
npm run start:dev
```

#### Required Environment Variables (`backend/.env`):
| Variable | Purpose / Notes |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (defaults to SQLite if blank). |
| `JWT_SECRET` | Secret key used to sign session cookies. |
| `FRONTEND_URL` | Allowed CORS origin (must match frontend live URL). |
| `SMTP_HOST` / `SMTP_PORT` | Details for outgoing transactional mail delivery. |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Required for donations processing (Razorpay Dashboard). |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook verification signature to confirm payment completion. |

### 3. Frontend Portal Setup
```bash
cd frontend
npm install
npm run dev
```
Launches the Next.js development server at `http://localhost:3000`.

---

## Production Verification & Builds

Ensure code integrity by running the compilation check inside both workspaces before committing/deploying:

### Backend Checks
```bash
cd backend
npx tsc --noEmit
npm run build
```

### Frontend Checks
```bash
cd frontend
npx tsc --noEmit
npm run build
```
