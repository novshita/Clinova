"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef } from "react";
import { unreadFor } from "@/lib/notifications";
import { actions, patientId, useStore, type Role } from "@/lib/store";

const NAV: Record<Role, [href: string, label: string][]> = {
  patient: [["/", "Find a doctor"], ["/appointments", "My appointments"], ["/track", "Live tracker"], ["/visits", "My visits"], ["/waitlist", "Waitlist"], ["/notifications", "Notifications"]],
  reception: [["/reception", "Clinic board"], ["/reception/schedule", "Appointments & waitlist"], ["/reception/billing", "Billing"], ["/reception/report", "Daily report"]],
  doctor: [["/doctor", "My queue"]],
};
const HOME: Record<Role, string> = { patient: "/", reception: "/reception", doctor: "/doctor" };

const linkCls = "text-sm text-slate-700 hover:text-teal-700";

export default function Header() {
  const role = useStore((s) => s.role);
  const unread = useStore((s) => (s.data ? unreadFor(s.data, patientId).length : 0));
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  if (usePathname() === "/display") return null; // the TV screen is full-screen

  const badge = (n: number) => <span className="ml-1.5 rounded-full bg-teal-700 px-1.5 py-0.5 text-xs text-white">{n}<span className="sr-only"> unread</span></span>;
  const links = NAV[role].map(([href, label]) => (
    <li key={href}>
      <Link href={href} className={`${linkCls} block py-1.5 sm:py-0`} onClick={() => menu.current?.removeAttribute("open")}>
        {label}
        {href === "/notifications" && unread > 0 && badge(unread)}
      </Link>
    </li>
  ));

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
        <Link href={HOME[role]} className="font-semibold text-teal-700 text-lg">Clinova</Link>
        <ul className="hidden sm:flex flex-wrap items-center gap-x-6 gap-y-2">{links}</ul>
        <div className="ml-auto flex items-center gap-4 text-sm">
          <a href="/display" target="_blank" rel="noreferrer" className={`${linkCls} hidden sm:inline`}>TV display ↗<span className="sr-only"> (opens in a new tab)</span></a>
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
        {/* on a phone the links fold into a menu instead of taking three rows */}
        <details ref={menu} className="sm:hidden basis-full">
          <summary className="cursor-pointer select-none py-1.5 text-sm font-medium text-slate-800">
            Menu{role === "patient" && unread > 0 && badge(unread)}
          </summary>
          <ul className="flex flex-col pt-1">
            {links}
            <li><a href="/display" target="_blank" rel="noreferrer" className={`${linkCls} block py-1.5`}>TV display ↗<span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
        </details>
      </nav>
    </header>
  );
}
