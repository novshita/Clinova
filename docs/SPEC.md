# Clinova: Product and Technical Specification

Version 0.1 (draft)

> **Scope note.** This specification describes the full-stack target. The current repository implements the frontend only, with browser storage standing in for the API, database, Redis and WebSocket layers (sections 5.4, 6, 7 and parts of 11), and with the AI helpers (section 10) deferred. See the README for what is built.

---

## 1. Overview

Clinova is a real-time clinic flow system with three connected role-based interfaces (patient, reception, doctor) plus a waiting-room display. All views share one live state for appointments, tokens, and doctor availability.

### Goals
1. Let patients book and track their turn without phone calls.
2. Give reception a single live board for doctors, queues, and billing.
3. Give doctors a fast consultation workflow with prescriptions.
4. Keep every screen consistent in real time.

### Non-goals
- Real patient data, insurance integration, or regulatory compliance (HIPAA, etc.)
- Diagnosis or autonomous prescribing by AI
- Multi-clinic or hospital-scale management (possible later)

---

## 2. Roles and permissions

| Capability | Patient | Receptionist | Doctor | Admin |
|---|---|---|---|---|
| View doctor availability | Yes | Yes | Own | Yes |
| Book / cancel own appointment | Yes | Any | No | Any |
| Issue walk-in or emergency token | No | Yes | No | Yes |
| Change own status (busy / break) | No | No | Yes | Yes |
| Call next patient | No | Yes | Yes | Yes |
| View patient history | Own | Limited (no clinical notes) | Own patients | Audit only |
| Create prescription | No | No | Yes | No |
| View prescription | Own | No | Own | No |
| Create invoice, record payment | No | Yes | No | Yes |
| Manage doctors and schedules | No | Limited | Own schedule | Yes |
| View audit logs | No | No | No | Yes |

---

## 3. Core user flows

### 3.1 Patient books an appointment
1. Patient searches by specialty, date, and language.
2. System shows doctors with live open slots.
3. Patient selects a slot; system places a **temporary lock** (2 minutes).
4. Patient completes the pre-visit form and confirms.
5. System converts the lock to a confirmed appointment and sends confirmation.
6. On the day, the appointment becomes a token in the doctor's queue.

### 3.2 Walk-in
1. Reception (or QR check-in) creates a walk-in token for a chosen doctor.
2. Token enters the queue based on priority rules (section 5).
3. Patient receives a live tracker link by SMS or QR.

### 3.3 Consultation
1. Doctor presses **Call next**; token status becomes `CALLED`, then `IN_CONSULTATION`.
2. Display screen and patient tracker update immediately.
3. Doctor reviews history and allergies, adds notes, builds a prescription.
4. Doctor finishes; token becomes `COMPLETED`; the system records consultation duration.
5. Invoice is generated; reception collects payment; prescription is delivered to the patient.

### 3.4 Cancellation and backfill
1. A cancelled slot is released.
2. The first matching waitlist patient receives an offer valid for 10 minutes.
3. If accepted, a booking is created; if not, the offer moves to the next patient.

### 3.5 Doctor delay
1. If the doctor's average consultation time exceeds the plan, estimated waits are recalculated.
2. Affected patients are notified when their estimate shifts by more than 15 minutes.

---

## 4. Data model

### Core entities

```
User            id, role, name, email, phone, password_hash, language, created_at
Patient         id, user_id, date_of_birth, gender, blood_group, allergies[], conditions[]
Doctor          id, user_id, specialty, languages[], bio, avg_consult_minutes, status
Schedule        id, doctor_id, weekday, start_time, end_time, slot_minutes
Leave           id, doctor_id, start_at, end_at, reason
Appointment     id, patient_id, doctor_id, slot_start, slot_end, status, source, created_at
Token           id, doctor_id, patient_id, appointment_id?, date, number, type, priority,
                status, issued_at, called_at, started_at, completed_at
Visit           id, token_id, patient_id, doctor_id, symptoms, notes, vitals(json), follow_up_date
Medicine        id, name, generic_name, form, strengths[], interaction_tags[]
Prescription    id, visit_id, doctor_id, status(DRAFT|ISSUED), issued_at, pdf_url
PrescriptionItem id, prescription_id, medicine_id, dose, frequency, duration_days,
                 instructions, plain_language_text
Invoice         id, visit_id, total, tax, status, issued_at
InvoiceLine     id, invoice_id, description, quantity, unit_price
Payment         id, invoice_id, method, amount, status, reference, paid_at
WaitlistEntry   id, patient_id, doctor_id, date_range, status
Notification    id, user_id, channel, template, payload, status, sent_at
AuditLog        id, actor_id, action, entity, entity_id, metadata(json), created_at
AiActionLog     id, actor_id, tool, input(json), output(json), approved_by?, created_at
```

### Enumerations
- `Doctor.status`: `AVAILABLE`, `IN_CONSULTATION`, `BREAK`, `EMERGENCY`, `OFF`
- `Token.type`: `APPOINTMENT`, `WALK_IN`, `FOLLOW_UP`, `EMERGENCY`
- `Token.status`: `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `SKIPPED`, `NO_SHOW`, `CANCELLED`
- `Appointment.status`: `LOCKED`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `NO_SHOW`

### Constraints and indexes
- Unique `(doctor_id, slot_start)` on confirmed appointments, to prevent double-booking.
- Unique `(doctor_id, date, number)` on tokens.
- Index on `(doctor_id, date, status)` for queue queries.
- Allergy and clinical fields encrypted at rest.

---

## 5. Token and queue engine

### 5.1 Ordering rules
Tokens are ordered by:
1. **Emergency** first, always.
2. **Called or in-consultation** stays fixed.
3. **Appointments** by scheduled slot time, with a **15-minute grace window** after the slot.
4. **Follow-ups** by arrival time, placed alongside appointments.
5. **Walk-ins** fill gaps; otherwise by issue time.

A late appointment past its grace window is demoted to the walk-in order rather than cancelled.

### 5.2 Skipped and recall
- A called patient who does not appear within 3 minutes is marked `SKIPPED` and placed in a **recall list**.
- Recall patients can be re-inserted once, after the next two tokens.
- A second miss marks the token `NO_SHOW`.

### 5.3 Wait-time estimate
```
position       = number of active tokens ahead of this one
avg_minutes    = doctor's rolling average consult time (last 20 completed visits, minimum 5)
estimate       = position * avg_minutes
spread         = position * std_dev(consult_minutes) (capped)
displayed      = "about {estimate} min, likely {estimate - spread} to {estimate + spread}"
```
Fall back to the doctor's configured default duration when fewer than 5 visits exist.

### 5.4 Concurrency
- Slot booking uses a Redis lock plus a database unique constraint as the final guard.
- Token issuing and "call next" run inside a transaction with row-level locking on the doctor's queue.
- All state changes publish an event after the database commit succeeds.

---

## 6. Real-time events (WebSocket)

Channels: `doctor:{id}`, `patient:{id}`, `clinic:board`, `display:{clinicId}`

| Event | Payload (summary) | Consumers |
|---|---|---|
| `doctor.status_changed` | doctor_id, status, at | Reception, display, patients in queue |
| `token.issued` | token, position | Reception, doctor, display |
| `token.called` | token, doctor_id | Display, patient, doctor, reception |
| `token.updated` | token_id, status | All subscribers |
| `queue.estimate_changed` | doctor_id, estimates[] | Patients in queue |
| `slot.released` | doctor_id, slot | Reception, waitlist service |
| `waitlist.offer` | patient_id, slot, expires_at | Patient |
| `invoice.paid` | invoice_id | Reception, patient |

Clients must handle reconnects by refetching current state, then applying new events.

---

## 7. API surface (REST)

Base path `/api/v1`. All endpoints require authentication except login and registration.

### Auth
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`

### Doctors and availability
- `GET /doctors?specialty=&language=&date=`
- `GET /doctors/:id/slots?date=`
- `PATCH /doctors/:id/status` (doctor, admin)
- `POST /doctors/:id/leaves`

### Appointments
- `POST /appointments/lock` returns a lock for 2 minutes
- `POST /appointments` confirms a lock
- `PATCH /appointments/:id` reschedules
- `DELETE /appointments/:id` cancels

### Tokens and queue
- `POST /tokens` walk-in or emergency (reception, admin)
- `GET /queues/:doctorId?date=`
- `POST /queues/:doctorId/call-next`
- `POST /tokens/:id/skip`, `POST /tokens/:id/complete`, `POST /tokens/:id/recall`

### Visits and prescriptions
- `GET /patients/:id/history` (doctor of record, patient)
- `POST /visits` and `PATCH /visits/:id`
- `GET /medicines?q=` search the mock catalog
- `POST /prescriptions/check` returns allergy and interaction warnings
- `POST /prescriptions` creates a draft
- `POST /prescriptions/:id/issue` (doctor only)
- `GET /prescriptions/:id/pdf`

### Billing
- `POST /invoices`, `GET /invoices/:id`
- `POST /payments` and a payment webhook endpoint (test mode)

### Waitlist and notifications
- `POST /waitlist`, `POST /waitlist/offers/:id/accept`
- `GET /notifications`

### Admin
- `GET /audit-logs`, `GET /reports/daily`

### Conventions
- JSON bodies validated by shared schemas (Zod).
- Consistent error shape: `{ code, message, details? }`.
- Pagination: `?page=&pageSize=` for list endpoints.

---

## 8. Screens

### Patient
1. Home and doctor search (filters, live slot chips)
2. Doctor profile and slot picker
3. Pre-visit form and booking confirmation
4. Live token tracker (position, wait range, doctor status)
5. My visits: prescriptions, bills, follow-ups
6. Assistant chat (phase 6)

### Reception
1. Live clinic board (all doctors, status, queue length, delay)
2. Doctor queue detail with drag-to-reorder for exceptions
3. Walk-in and emergency token form
4. Billing and payment screen
5. Waitlist manager
6. Daily report

### Doctor
1. Today's queue with allergy flags and visit reasons
2. Status switcher (persistent top bar)
3. Consultation screen: history, notes, vitals, prescription builder
4. Prescription preview and issue
5. Schedule and leave management

### Display
- Full-screen waiting-room view: now serving, next tokens, doctor statuses.

### Design principles
- One primary action per screen; keyboard shortcuts for doctor and reception.
- Status colors never carry meaning alone (use icons and labels).
- Mobile first for patient; desktop first for reception and doctor.
- Target WCAG 2.2 AA.

---

## 9. Prescription logic

- Medicines come from a **mock catalog** with generic names, forms, strengths, and interaction tags.
- Dose, frequency, and duration use selectable presets, with free text allowed.
- `POST /prescriptions/check` returns:
  - **Allergy warnings** (patient allergy vs. medicine ingredient tags)
  - **Interaction warnings** (between prescribed items and the patient's current medicines)
  - **Duplicate therapy warnings**
- Warnings do not block issue, but the doctor must acknowledge each one; the acknowledgment is logged.
- Each item produces a **plain-language line** (for example, "Take 1 tablet after food, morning and night, for 5 days"), translated into the patient's preferred language.
- Issued prescriptions are immutable; edits create a new version.

---

## 10. AI helpers (phase 6)

### Principles
- AI is an assistant with narrow tools, never an autonomous decision maker.
- Every tool call is logged in `AiActionLog`.
- State-changing actions require explicit user confirmation.
- No diagnosis. Emergency terms (for example, chest pain, difficulty breathing) trigger an immediate message to seek urgent care and an escalation to a human.

### Patient assistant tools
| Tool | Purpose | Confirmation |
|---|---|---|
| `search_doctors(specialty, date, language)` | Find doctors | No |
| `get_slots(doctor_id, date)` | List open slots | No |
| `book_appointment(slot_id)` | Book | Yes |
| `reschedule_appointment(id, slot_id)` | Move | Yes |
| `cancel_appointment(id)` | Cancel | Yes |
| `get_my_queue_status()` | Token position and wait | No |
| `escalate_to_human(reason)` | Hand off to reception | No |

### Doctor scribe
- Input: the doctor's short notes and the patient's record.
- Output: a **draft** prescription and visit summary.
- The draft stays `DRAFT` until the doctor edits and issues it. The audit log records the AI draft and the final version.

### Reception assistant
- Read-only queries over live data, such as "who is free soonest for a pediatric slot?"

### Evaluation
- Keep a test set of 50 or more scripted conversations; track booking success rate, wrong-action rate (target: 0), and escalation correctness.

---

## 11. Security and privacy

- Synthetic data only; banner on every screen: "Demo. Not a medical device."
- Password hashing (argon2 or bcrypt), short-lived sessions, CSRF protection.
- Role-based access checks in the API layer for every endpoint, plus row-level checks (a patient can read only their own records).
- Field-level encryption for allergies, notes, and conditions.
- Audit log entry for every read or write of clinical data.
- Rate limiting on auth, booking, and AI endpoints.
- Input validation on all endpoints; output encoding to prevent XSS.
- Secrets only in environment variables; none committed.

---

## 12. Non-functional requirements

| Area | Target |
|---|---|
| Real-time latency | State change visible on other screens within 1 second |
| Booking correctness | Zero double-bookings under 50 concurrent attempts for one slot |
| API latency | p95 under 300 ms for reads in the demo environment |
| Availability of display screen | Auto-reconnect and state resync after network loss |
| Accessibility | WCAG 2.2 AA; Lighthouse accessibility 95+ |
| Test coverage | 80%+ on queue engine and booking logic |

---

## 13. Testing plan

- **Unit:** token ordering, wait-time estimate, slot generation, prescription warnings.
- **Integration:** booking with concurrent requests, call-next transactions, waitlist backfill.
- **End to end (Playwright):** book, check in, be called, consult, prescribe, pay.
- **Load check:** a simple script that simulates 20 doctors and 500 patients in a day.
- **AI evaluation:** scripted conversations and tool-call assertions.

---

## 14. Milestones and acceptance criteria

### Milestone 1: Booking foundation
- Patients can search doctors and book slots.
- Concurrent booking test passes with no duplicates.

### Milestone 2: Live queue
- Reception can issue walk-in and emergency tokens.
- Doctor can change status and call next; all open screens update within 1 second.
- Display screen shows correct current and next tokens.

### Milestone 3: Consultation and prescriptions
- Doctor can complete a visit, build a prescription with warnings, and issue a PDF.
- Patient sees the prescription with the plain-language version.

### Milestone 4: Billing
- Visit generates an invoice; test-mode payment updates its status.

### Milestone 5: Notifications and waitlist
- Reminders send; a cancelled slot is offered to the waitlist and can be accepted.

### Milestone 6: AI helpers
- Patient assistant completes booking, rescheduling, and cancellation with confirmation.
- Doctor scribe drafts prescriptions that cannot be issued without doctor approval.
- All AI actions appear in the log.

### Milestone 7: Release polish
- Mobile layouts, accessibility pass, seeded demo data, a recorded demo, and a written case study with measured results.

---

## 15. Success metrics for the portfolio case study

- Average booking time (before: simulated phone booking; after: Clinova)
- Reception actions per patient
- Wait-time estimate accuracy (estimated vs. actual)
- Double-booking incidents under load (target: 0)
- AI assistant task success rate and wrong-action rate

---

## 16. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope too large | Ship milestones 1 to 3 first; treat AI helpers as optional |
| Real-time inconsistencies | Event-after-commit, refetch on reconnect, state version numbers |
| Unsafe AI behavior | Narrow tools, confirmations, emergency escalation, full logging |
| Perception of handling real medical data | Synthetic data, visible demo banner, clear disclaimer |

---

## 17. Open questions

1. Single clinic or multi-clinic from the start? (Recommendation: single clinic.)
2. Which languages for plain-language prescriptions? (Suggest English plus one regional language.)
3. Payments: test-mode gateway only, or a mock payment screen?
4. Notification channel for the demo: SMS, WhatsApp sandbox, or in-app only?
