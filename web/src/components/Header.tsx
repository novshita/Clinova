"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { unreadFor } from "@/lib/notifications";
import AccountMenu from "@/components/AccountMenu";
import { isFullScreen, NAV } from "@/lib/nav";
import { HOME } from "@/lib/roles";
import { patientId, useStore } from "@/lib/store";

const linkCls = "inline-flex whitespace-nowrap min-h-11 items-center rounded-xl px-3.5 font-semibold text-slate-900 hover:bg-slate-100";

export default function Header() {
  const role = useStore((s) => s.role);
  const signedIn = useStore((s) => s.signedIn);
  const unread = useStore((s) => (s.data ? unreadFor(s.data, patientId).length : 0));
  const menu = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { document.documentElement.dataset.role = role; }, [role]);
  if (isFullScreen(path, signedIn)) return null;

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
      <nav aria-label="Account and menu" className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 sm:gap-x-5 sm:px-6">
        <Link href={role === "patient" ? "/welcome" : HOME[role]} aria-label={role === "patient" ? "Clinova website" : "Clinova home"} className="flex items-center gap-2 font-display text-2xl font-extrabold text-accent">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#0b5f5f" /><path d="M16 8v16M8 16h16" stroke="#f6b93b" strokeWidth="4" strokeLinecap="round" /></svg>
          Clinova
        </Link>
        <div className="ml-auto flex items-center gap-3 text-[15px] max-lg:order-3 max-lg:basis-full">
          {role !== "patient" && <a href="/display" target="_blank" rel="noreferrer" className={`${linkCls} hidden lg:inline-flex`}>TV display ↗<span className="sr-only"> (opens in a new tab)</span></a>}
        </div>
        <AccountMenu path={path} />
        {/* on a phone the links fold into a menu instead of taking three rows */}
        <details ref={menu} className="lg:hidden basis-full max-lg:order-4">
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
