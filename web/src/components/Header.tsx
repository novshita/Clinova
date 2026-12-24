"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { unreadFor } from "@/lib/notifications";
import { actions, patientId, useStore, type Role } from "@/lib/store";

const NAV: Record<Role, [href: string, label: string][]> = {
  patient: [["/", "Find a doctor"], ["/appointments", "My appointments"], ["/track", "Live tracker"], ["/visits", "My visits"], ["/waitlist", "Waitlist"], ["/notifications", "Notifications"]],
  reception: [["/reception", "Clinic board"], ["/reception/schedule", "Appointments & waitlist"], ["/reception/billing", "Billing"], ["/reception/report", "Daily report"]],
  doctor: [["/doctor", "My queue"]],
};
const HOME: Record<Role, string> = { patient: "/", reception: "/reception", doctor: "/doctor" };

export default function Header() {
  const role = useStore((s) => s.role);
  const unread = useStore((s) => (s.data ? unreadFor(s.data, patientId).length : 0));
  const router = useRouter();
  if (usePathname() === "/display") return null; // the TV screen is full-screen
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav aria-label="Main" className="mx-auto max-w-6xl flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href={HOME[role]} className="font-semibold text-teal-700 text-lg">Clinova</Link>
        {NAV[role].map(([href, label]) => (
          <Link key={href} href={href} className="text-sm text-slate-700 hover:text-teal-700">
            {label}
            {href === "/notifications" && unread > 0 && <span className="ml-1.5 rounded-full bg-teal-700 px-1.5 py-0.5 text-xs text-white">{unread}<span className="sr-only"> unread</span></span>}
          </Link>
        ))}
        <div className="ml-auto flex items-center gap-4 text-sm">
          <a href="/display" target="_blank" rel="noreferrer" className="text-slate-700 hover:text-teal-700">TV display ↗</a>
          <label className="flex items-center gap-2">
            Viewing as
            <select
              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
              value={role}
              onChange={(e) => {
                const r = e.target.value as Role;
                actions.setRole(r);
                router.push(HOME[r]);
              }}
            >
              <option value="patient">Patient</option>
              <option value="reception">Reception</option>
              <option value="doctor">Doctor</option>
            </select>
          </label>
        </div>
      </nav>
    </header>
  );
}
