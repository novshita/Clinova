"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { unreadFor } from "@/lib/notifications";
import AccountMenu from "@/components/AccountMenu";
import { HOME } from "@/lib/roles";
import { patientId, useStore, type Role } from "@/lib/store";

const NAV: Record<Role, [href: string, label: string][]> = {
  patient: [["/", "Home"], ["/book", "Book an appointment"], ["/appointments", "My appointments"], ["/track", "Live tracker"], ["/visits", "My visits"], ["/waitlist", "Waitlist"], ["/notifications", "Notifications"]],
  reception: [["/reception", "Clinic board"], ["/reception/schedule", "Appointments & waitlist"], ["/reception/billing", "Billing"], ["/reception/report", "Daily report"]],
  doctor: [["/doctor", "My queue"]],
};

const linkCls = "inline-flex whitespace-nowrap min-h-11 items-center rounded-xl px-3.5 font-semibold text-slate-900 hover:bg-slate-100";

export default function Header() {
  const role = useStore((s) => s.role);
  const signedIn = useStore((s) => s.signedIn);
  const unread = useStore((s) => (s.data ? unreadFor(s.data, patientId).length : 0));
  const menu = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { document.documentElement.dataset.role = role; }, [role]);
  if (path === "/display" || path === "/login" || (path === "/" && !signedIn)) return null; // the TV screen is full-screen

  const badge = (n: number) => <span className="ml-2 rounded-full bg-red-900 px-2 py-0.5 text-xs font-bold text-on-accent">{n}<span className="sr-only"> unread</span></span>;
  const links = NAV[role].map(([href, label]) => {
    const active = path === href;
    return (
    <li key={href}>
      <Link href={href} aria-current={active ? "page" : undefined} className={`${linkCls} ${active ? "!bg-accent-tint font-bold !text-accent shadow-[inset_0_-3px_0_var(--accent)]" : ""}`} onClick={() => menu.current?.removeAttribute("open")}>
        {label}
        {href === "/notifications" && unread > 0 && badge(unread)}
      </Link>
    </li>
    );
  });

  return (
    <header className="app-header border-b-[1.5px] border-slate-200 bg-surface">
      <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 sm:gap-x-5 sm:px-6">
        <Link href={HOME[role]} className="flex items-center gap-2 font-display text-2xl font-extrabold text-accent">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0b5f5f" /><path d="M16 8v16M8 16h16" stroke="#f6b93b" strokeWidth="4" strokeLinecap="round" /></svg>
          Clinova
        </Link>
        <ul className="hidden sm:flex flex-1 flex-wrap items-center gap-1">{links}</ul>
        <div className="ml-auto flex items-center gap-3 text-[15px] max-sm:order-3 max-sm:basis-full">
          {role !== "patient" && <a href="/display" target="_blank" rel="noreferrer" className={`${linkCls} hidden sm:inline-flex`}>TV display ↗<span className="sr-only"> (opens in a new tab)</span></a>}
        </div>
        <AccountMenu path={path} />
        {/* on a phone the links fold into a menu instead of taking three rows */}
        <details ref={menu} className="sm:hidden basis-full max-sm:order-4">
          <summary className="flex min-h-11 cursor-pointer select-none items-center font-bold text-slate-900">
            Menu{role === "patient" && unread > 0 && badge(unread)}
          </summary>
          <ul className="flex flex-col pt-1">
            {links}
            <li><a href="/display" target="_blank" rel="noreferrer" className={linkCls}>TV display ↗<span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
        </details>
      </nav>
    </header>
  );
}
