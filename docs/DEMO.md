# Clinova demo script

A 6 to 8 minute walkthrough that touches every role. Everything runs in one browser. Each role signs in separately, and the login is kept per tab, so open one tab per role and watch them stay in sync.

## Before you start
1. Run the app: `cd web && npm run dev`, then open http://localhost:3000. Signed out, you see the public landing page; press **Try the live demo** (or Menu, then Log in) to reach the log-in page.
2. Log in as the patient: **Patient → Continue as the demo patient**. That also loads the demo data (and reloads it every time you use that button, so sign the patient back in with **Continue with Google** and any email if you want to keep what you have done). The Google button is simulated: any email works. This gives a clinic mid-morning: three days of history, a live queue, a doctor on break, a doctor off, bills waiting, upcoming bookings, and one fully booked day for the waitlist.
3. Staff tabs: **Clinic staff** on the log-in page. Reception is `frontdesk@clinova.example`, and each doctor has their own account (`asha.rao@`, `imran.qureshi@`, `meera.nair@`, `rohan.mehta@`, `kavya.iyer@`, `sameer.joshi@clinova.example`). The password for all is `Clinova@2026`, and the form lists them. Staff accounts come from the clinic's management; patients use Google.
4. Optional: open **TV display** (top bar, staff only) in a second window and keep it visible.
5. The main links sit in the left sidebar on a laptop, and fold into **Menu** on a phone. Each screen leads with one coloured card: the thing that matters right now.

To start over at any point, press **Reset all data** or **Load demo data** again.

## 1. The patient finds a doctor (1 min)
*Logged in as the patient.*
- **Home** leads with the big coloured card: today's token, today's appointment, or "No visit today" with the next date. Beside it: next appointment, notifications and the emergency line. Below: last visit and the details doctors will see (age, blood group, allergies). Open **Profile** from the user icon, fill in date of birth, blood group and allergies, and save.
- **Book an appointment.** Pick a date and filter by specialty or language in the toolbar; every doctor card shows live open slots. Point out that Dr. Kavya Iyer shows no slots (on break today) while others show counts.
- Open **Dr. Asha Rao**, pick a slot. A **2-minute hold** starts with a countdown. Fill the reason and confirm. Open **My appointments** to see it, and **Notifications** for the confirmation.

> Point to make: two people cannot take the same slot. The hold and a cross-tab lock make that impossible, and a test proves it with 50 simultaneous attempts.

## 2. Reception issues a walk-in (1 min)
*Logged in as reception (`frontdesk@clinova.example`).*
- **Clinic board** leads with totals (waiting, with a doctor, called, to check in), then the walk-in form, then every doctor with status, queue length and a wait estimate for a new arrival. Dr. Zoya's emergency token (E) sits first in Dr. Imran Qureshi's queue.
- Issue a walk-in: doctor **Dr. Meera Nair**, tick **This is the demo patient** (their age, blood group and allergies appear and the allergies pre-fill), reason "Sore throat", allergies "Penicillin". Press **Issue token**.

## 3. The patient tracks the queue (30 sec)
*Patient tab → Live tracker.*
- The token fills the coloured card, with people ahead and a range such as "about 15 min, likely 12 to 18 min".
- On the **TV display**, Dr. Meera Nair already has a patient called ("please come in").

## 4. The doctor runs the visit (2 min)
*Logged in as Dr. Meera Nair (`meera.nair@clinova.example`).* The coloured card is the patient in the room; queue rows below show each patient's age, gender and blood group.
- **Start consultation** for the patient who was called, then **Save and finish visit**.
- **Call next patient**: the demo patient is called. Watch the tracker, the TV and reception update at once (under a second).
- **Start consultation** → **Open consultation**. Note the **Patient details** card (age, blood group, phone, emergency contact), the history panel, vitals and notes.
- Search "amox" and add **Amoxicillin**, then add **Cetirizine**. An **allergy warning** appears because of the penicillin allergy. **Issue prescription** stays disabled until the warning is acknowledged.
- Tick the warning, set a follow-up date, **Issue prescription**. The prescription locks (versions are immutable). Show **Download PDF** (with QR code) and **Revise (new version)**.
- **Save and finish visit.** An invoice is created automatically.

> Point to make: the AI never decides anything here. Warnings are plain rules over a mock medicine catalog, and every acknowledgement is logged.

## 5. The patient reads the prescription (30 sec)
*Patient tab → My visits.*
- The new prescription in plain language. Press **हिंदी** for the Hindi version. The bill shows as unpaid, with "Pay at the reception desk".

## 6. Reception collects payment (1 min)
*Reception tab → Billing.*
- Add a charge if you like, then **Card → Continue → Simulate declined**: the attempt is recorded, the invoice stays unpaid. Try again with **Simulate approved**: it flips to **Paid**.
- Switch to the patient tab: the bill is already **Paid**.
- **Daily report** shows patients seen, invoiced, collected, outstanding, and the per-doctor table.

## 7. The waitlist fills a cancelled slot (1.5 min)
- *Patient → Waitlist.* Join **Dr. Meera Nair** for the fully booked day (the date is shown under *Reception → Appointments & waitlist*, filter by her name).
- *Reception → Appointments & waitlist.* Cancel the earliest of her appointments on that day.
- *Patient.* A toast appears, the Notifications badge counts up, and the Waitlist page shows the offer with a 10-minute countdown. Press **Accept and book**: it appears in **My appointments**.

## Closing points
- One shared live state; every role sees the same truth within a second.
- Rules (booking, queue ordering, warnings, billing) are pure functions with unit tests; the browser tests run this whole script.
- It is a frontend-only demo: no server, synthetic data, in-app notifications only.
