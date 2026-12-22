# Clinova

A real-time clinic flow system that connects **patients**, **reception**, and **doctors** through one live view of bookings, tokens, doctor availability, prescriptions, and billing.

> **Demo project.** Clinova uses synthetic data only. It is not a medical device and does not give medical advice. AI features never diagnose or prescribe; every prescription requires a doctor's explicit approval.

---

## Why this exists

Clinics lose time and patience on the same daily problems:

- Patients cannot see which doctors are free, so they call or queue blindly.
- Waiting times are a guess, so people arrive too early or miss their turn.
- Receptionists juggle phone calls, walk-ins, billing, and reschedules at once.
- Doctors lack a quick view of the queue, patient history, and allergies.
- Prescriptions are hard to read, and patients forget doses and follow-ups.

Clinova gives each role one screen that stays in sync with the others.

---

## Core features

### Patient
- Search doctors by specialty, language, and live availability
- Book, reschedule, or cancel; or take a digital walk-in token
- Live token tracker with estimated wait range
- Pre-visit form (symptoms, allergies, current medicines)
- Prescriptions, bills, and follow-up dates in one place
- Plain-language prescription view with medicine reminders

### Reception
- Live board of all doctors: status, queue length, delays
- Issue tokens for walk-ins, handle emergencies and no-shows
- Waitlist backfill when a slot is cancelled
- One-click billing and daily report
- Waiting-room display mode (TV screen)

### Doctor
- Today's queue with reason for visit and allergy flags
- Status control: Available, In consultation, Break, Emergency, Off
- "Call next patient" button that updates every screen
- Consultation view: history, notes, prescription builder
- Medicine search with dose presets plus allergy and interaction warnings
- Prescription PDF with QR code

### AI helpers (optional phase)
- Patient assistant that books and reschedules through tool calls, with confirmation
- Doctor scribe that drafts a prescription from short notes, pending doctor approval
- Reception assistant that answers questions from live data

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS, Framer Motion, TanStack Query, Zustand |
| Backend | NestJS (or FastAPI), REST plus WebSockets |
| Database | PostgreSQL with Prisma (or SQLAlchemy) |
| Cache and locks | Redis (slot locks, queue state, pub/sub) |
| Real time | Socket.io |
| Documents | PDF generation for prescriptions and invoices |
| Notifications | Twilio or WhatsApp sandbox |
| Payments | Razorpay or Stripe in test mode |
| Testing | Vitest/Jest, Playwright |
| CI/CD | GitHub Actions |

---

## Repository structure

```
clinova/
  apps/
    web/              # Next.js: patient, reception, doctor, display screens
    api/              # NestJS API and WebSocket gateway
  packages/
    ui/               # Shared components and design tokens
    types/            # Shared TypeScript types and validation schemas
  docs/
    SPEC.md           # Full specification
  docker-compose.yml  # Postgres and Redis
  README.md
```

---

## Getting started

### Prerequisites
- Node.js 20+
- Docker (for PostgreSQL and Redis)
- pnpm

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. Start database and cache
docker compose up -d

# 3. Configure environment
cp .env.example .env

# 4. Run migrations and seed synthetic data
pnpm --filter api prisma migrate dev
pnpm --filter api seed

# 5. Start everything
pnpm dev
```

The web app runs at `http://localhost:3000` and the API at `http://localhost:4000`.

### Demo accounts (created by the seed script)

| Role | Email | Password |
|---|---|---|
| Patient | patient@demo.test | demo1234 |
| Receptionist | reception@demo.test | demo1234 |
| Doctor | doctor@demo.test | demo1234 |
| Admin | admin@demo.test | demo1234 |

---

## Build phases

| Phase | Goal | Done when |
|---|---|---|
| 1. Foundation | Auth, roles, doctors, schedules, booking | No double-booking possible under concurrent requests |
| 2. Token engine | Queues, priorities, doctor status, live updates, display screen | Queue state matches on all open screens within 1 second |
| 3. Doctor workflow | Consultation view, prescription builder, PDF | A doctor can finish a visit and issue a prescription end to end |
| 4. Billing | Invoices, test-mode payment | Visit generates an invoice and payment updates status |
| 5. Notifications | Reminders, waitlist backfill | Cancelled slot is offered to the waitlist automatically |
| 6. AI helpers | Patient assistant, doctor scribe | All AI actions are logged and gated by approval |
| 7. Polish | Mobile, accessibility, seed data, demo video | Lighthouse accessibility 95+, demo script runs cleanly |

Start with phases 1 to 3. They already make a complete, demoable product.

---

## Safety and privacy

- Synthetic data only; no real patient information
- Role-based access control (patient, receptionist, doctor, admin)
- Encrypted sensitive fields and audit logs for every read or write of clinical data
- AI never diagnoses, never prescribes autonomously, and escalates emergency keywords
- Clear on-screen disclaimer that this is a demo

---

## Documentation

See [`docs/SPEC.md`](docs/SPEC.md) for the full specification: roles and permissions, data model, token algorithm, API surface, real-time events, AI tool definitions, and acceptance criteria.

---

## License

MIT (adjust as needed).
