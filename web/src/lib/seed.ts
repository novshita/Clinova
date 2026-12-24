import type { Data, Doctor, Schedule } from "./types";

export const DEMO_PATIENT_ID = "patient-demo";
export const DEMO_PATIENT_NAME = "Demo Patient";

export const SAMPLE_PATIENTS: [name: string, reason: string, allergies: string][] = [
  ["Ravi Kumar", "Fever for two days", ""],
  ["Sunita Devi", "Follow-up check", "Penicillin"],
  ["Arjun Singh", "Back pain", ""],
  ["Fatima Khan", "Skin rash", "Sulfa drugs"],
  ["Lakshmi Pillai", "Routine checkup", ""],
  ["Vikram Shah", "Persistent cough", ""],
];

const doctors: Doctor[] = [
  { id: "d1", name: "Dr. Asha Rao", specialty: "General Medicine", languages: ["English", "Hindi"], bio: "Family physician, 12 years of practice.", avgConsultMinutes: 12, fee: 500, status: "AVAILABLE" },
  { id: "d2", name: "Dr. Imran Qureshi", specialty: "Pediatrics", languages: ["English", "Hindi", "Urdu"], bio: "Child health and vaccinations.", avgConsultMinutes: 15, fee: 600, status: "AVAILABLE" },
  { id: "d3", name: "Dr. Meera Nair", specialty: "Dermatology", languages: ["English", "Malayalam"], bio: "Skin, hair and nail conditions.", avgConsultMinutes: 15, fee: 800, status: "AVAILABLE" },
  { id: "d4", name: "Dr. Rohan Mehta", specialty: "Cardiology", languages: ["English", "Gujarati"], bio: "Heart health and preventive care.", avgConsultMinutes: 20, fee: 1000, status: "AVAILABLE" },
  { id: "d5", name: "Dr. Kavya Iyer", specialty: "Gynecology", languages: ["English", "Tamil", "Hindi"], bio: "Women's health and prenatal care.", avgConsultMinutes: 20, fee: 900, status: "AVAILABLE" },
  { id: "d6", name: "Dr. Sameer Joshi", specialty: "Orthopedics", languages: ["English", "Marathi"], bio: "Joint, bone and sports injuries.", avgConsultMinutes: 15, fee: 700, status: "AVAILABLE" },
];

// Mon-Sat, morning and afternoon blocks. Doctor 6 works Mon/Wed/Fri only.
const schedules: Schedule[] = doctors.flatMap((d) =>
  [1, 2, 3, 4, 5, 6]
    .filter((wd) => d.id !== "d6" || [1, 3, 5].includes(wd))
    .flatMap((weekday) => [
      { doctorId: d.id, weekday, start: "09:00", end: "13:00", slotMinutes: d.avgConsultMinutes },
      { doctorId: d.id, weekday, start: "15:00", end: "18:00", slotMinutes: d.avgConsultMinutes },
    ]),
);

export const seedData = (): Data => ({ doctors, schedules, appointments: [], tokens: [], visits: [], prescriptions: [], audit: [], invoices: [], payments: [], waitlist: [], offers: [], notifications: [], profiles: {} });
