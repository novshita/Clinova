# Clinova

A real-time clinic flow demo that connects **patients**, **reception**, and **doctors** through one live view of bookings, tokens, doctor availability, prescriptions, billing, and a waitlist that fills cancelled slots.

> **Demo project.** Clinova uses synthetic data only. It is not a medical device and does not give medical advice. The medicine catalog and interaction rules are made up for the demo.

## Scope

Clinova is currently a **frontend-only** app. There is no server or database: all data lives in the browser (`localStorage`) and screens in different tabs of the same browser stay in sync. The backend and the AI helpers in [`docs/SPEC.md`](docs/SPEC.md) are deferred. Every state change goes through one small store layer, so a real API can replace it later without rewriting the screens.

## What works today

| Phase | Status | What it covers |
|---|---|---|
| 1. Booking | Done | Doctor search by specialty, language and date; slot picker with a 2-minute hold; pre-visit form; book, reschedule, cancel |
| 2. Live queue | Done | Walk-in, appointment and emergency tokens; priority ordering; call next; skip and recall; wait-time estimate; reception board, doctor screen, patient tracker, TV display |
| 3. Consultation | Done | Visit notes and vitals; medicine search with dose presets; allergy, interaction and duplicate warnings that must be acknowledged; immutable prescription versions; English and Hindi plain-language text; PDF with QR code; patient "My visits" |
| 4. Billing | Done | Invoice raised when a visit finishes; reception adds charges and takes cash, card or UPI (mock gateway with approve and decline); patient sees the bill; daily report |
| 5. Waitlist and notifications | Done | Waitlist for full days; a cancelled slot is offered to the first person waiting for 10 minutes, then the next; in-app inbox and toasts for confirmations, reminders (a day and an hour ahead), offers and wait-time changes over 15 minutes; reception appointments and waitlist manager |
| 6. Polish | Planned | Mobile layouts, accessibility pass, demo script and video |
| AI helpers | Deferred | Needs a backend |

## Tech stack

Next.js 16 (App Router, client-rendered screens), React 19, TypeScript, Tailwind CSS 4, Zustand, Zod. Tests: Vitest (unit) and Playwright (browser). PDF: jsPDF with `qrcode`.

## Getting started

Requires Node.js 20+.

```bash
cd web
npm install
npm run dev          # http://localhost:3000
```

### Try the demo

1. Open the app and use **Viewing as** in the header to switch between Patient, Reception and Doctor. The role is kept per tab, so open one tab per role.
2. **Reception:** click *Add sample patients*, or issue a walk-in token and tick *This is the demo patient*.
3. **Doctor:** *Call next patient*, then *Start consultation*, build a prescription, issue it, and finish the visit.
4. **Reception:** under *Billing*, take payment for the finished visit (card and UPI open a mock gateway where you pick approved or declined). *Daily report* shows totals.
5. **Patient:** *Live tracker* shows your position and wait range; *My visits* shows the prescription in English or Hindi, a PDF download and the bill.
6. **Waitlist demo:** as reception, open *Appointments & waitlist* and press *Fully book Dr. Asha Rao's next working day*. As the patient, open *Waitlist* and join that day. Back in reception, cancel the earliest appointment: the patient gets an offer (toast, inbox, and a 10-minute countdown on the Waitlist page).
7. Open **TV display** from the header for the waiting-room screen.

There are no logins: the role switcher replaces them. Everything is stored in your browser, so clearing site data resets the demo.

### Tests

```bash
npm test             # unit tests: booking, queue, prescriptions, billing, waitlist
npm run test:e2e     # browser tests; builds the app and starts it on port 3100
```

The first browser run needs Chromium: `npx playwright install chromium`.

## Repository layout

```
docs/SPEC.md           Product and technical specification (full-stack target)
web/
  src/app/             Screens: patient, reception, doctor, display, verify
  src/components/      Shared UI
  src/lib/
    booking.ts         Slot locking, booking, reschedule (pure functions)
    queue.ts           Token ordering, call/skip/recall, wait estimates
    rx.ts              Prescription warnings, versions, plain-language text
    billing.ts         Invoices, payments, daily report
    waitlist.ts        Waitlist, offers and expiry, slot release
    tick.ts            Time-driven work: reminders, offer expiry, wait alerts
    notifications.ts   In-app notifications
    store.ts           Browser store, cross-tab sync, action layer
  e2e/                 Playwright tests
```

The booking, queue and prescription rules are pure functions over one data object, which is why they are unit tested without a browser.

## Known limits

- "Real time" means tabs in one browser. Two devices do not sync.
- Double-booking is prevented within one browser's storage, using the Web Locks API across tabs. There is one demo patient identity, so two different patients racing is covered by a unit test, not a browser test.
- Notifications are in-app only (no SMS or WhatsApp). Reminders and offer expiry run only while a tab is open, because there is no server to run them.
- Money is in whole rupees, the 5% tax is a demo constant, and payments are simulated: no gateway is called.
- There are no real accounts, encryption, or server-side audit trail; the audit log is recorded but has no screen yet.
- The PDF is English only (its built-in fonts cannot draw Devanagari). The QR code opens a verification page that reads the same browser's data.
- The demo clock is real time: a queue only exists for today, and visits take seconds, so wait estimates are floored at 2 minutes once enough visits are completed.

## License

Not chosen yet.
