export type StaffAccount = { email: string; role: "reception" | "doctor"; doctorId?: string };

// shortcut: staff accounts and their shared demo password live in the browser bundle, so this is not real security.
// A real clinic issues these from management and checks them on a server.
export const STAFF_PASSWORD = "Clinova@2026";
export const STAFF: StaffAccount[] = [
  { email: "frontdesk@clinova.example", role: "reception" },
  { email: "asha.rao@clinova.example", role: "doctor", doctorId: "d1" },
  { email: "imran.qureshi@clinova.example", role: "doctor", doctorId: "d2" },
  { email: "meera.nair@clinova.example", role: "doctor", doctorId: "d3" },
  { email: "rohan.mehta@clinova.example", role: "doctor", doctorId: "d4" },
  { email: "kavya.iyer@clinova.example", role: "doctor", doctorId: "d5" },
  { email: "sameer.joshi@clinova.example", role: "doctor", doctorId: "d6" },
];

export function findStaff(email: string, password: string): StaffAccount | undefined {
  const e = email.trim().toLowerCase();
  return password === STAFF_PASSWORD ? STAFF.find((s) => s.email === e) : undefined;
}
