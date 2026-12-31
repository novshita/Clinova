"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { isFullScreen, NAV } from "@/lib/nav";
import { unreadFor } from "@/lib/notifications";
import { patientId, useStore } from "@/lib/store";

// one line icon per screen; drawn inline so there is no icon package
const ICON: Record<string, React.ReactNode> = {
  "/": <path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />,
  "/book": <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></>,
  "/appointments": <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M8 15l3 3 5-6" /></>,
  "/track": <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  "/visits": <><path d="M6 3h9l4 4v14H6z" /><path d="M9 12h6M9 16h6M14 3v5h5" /></>,
  "/waitlist": <><path d="M5 3h14M5 21h14M7 3c0 7 10 7 10 14M17 3c0 7-10 7-10 14" /></>,
  "/notifications": <><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 20a2 2 0 0 0 4 0" /></>,
  "/reception": <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4M7 8h4M7 12h7" /></>,
  "/reception/schedule": <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M7 14h3M14 14h3M7 18h3" /></>,
  "/reception/billing": <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></>,
  "/reception/report": <><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></>,
  "/doctor": <><path d="M6 4v7a6 6 0 0 0 12 0V4" /><path d="M12 17v1a4 4 0 0 0 8 0v-2" /><circle cx="20" cy="13" r="2" /></>,
};

/** Left navigation on large screens. Small screens use the Menu in the header instead. */
export default function Sidebar() {
  const role = useStore((s) => s.role);
  const signedIn = useStore((s) => s.signedIn);
  const unread = useStore((s) => (s.data ? unreadFor(s.data, patientId).length : 0));
  const path = usePathname();
  const [slim, setSlim] = useState(() => typeof window !== "undefined" && localStorage.getItem("clinova:sidebar") === "slim");
  if (isFullScreen(path, signedIn)) return null;
  const toggle = () => { setSlim(!slim); localStorage.setItem("clinova:sidebar", slim ? "wide" : "slim"); };
  return (
    <aside className={`hidden shrink-0 border-r-[1.5px] border-slate-200 bg-surface transition-[width] motion-reduce:transition-none lg:block ${slim ? "w-[4.75rem]" : "w-64"}`}>
      <nav aria-label="Main" className="sticky top-0 flex flex-col gap-1 p-3">
        <button type="button" aria-expanded={!slim} aria-label={slim ? "Expand sidebar" : "Collapse sidebar"} onClick={toggle} className="mb-2 flex min-h-11 items-center gap-3 self-start rounded-xl px-3.5 font-semibold text-slate-600 hover:bg-slate-100">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /><path d={slim ? "M14 10l2 2-2 2" : "M17 10l-2 2 2 2"} /></svg>
          {!slim && <span className="text-sm">Collapse</span>}
        </button>
        <ul className="space-y-1">
          {NAV[role].map(([href, label]) => {
            const active = path === href;
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} title={slim ? label : undefined} className={`relative flex min-h-11 items-center rounded-xl px-3.5 font-semibold text-slate-900 hover:bg-slate-100 ${active ? "!bg-accent-tint font-bold !text-accent shadow-[inset_4px_0_0_var(--accent)]" : ""}`}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 opacity-80">{ICON[href]}</svg>
                  <span className={slim ? "sr-only" : "ml-3"}>{label}</span>
                  {href === "/notifications" && unread > 0 && <span className={`rounded-full bg-red-900 px-2 py-0.5 text-xs font-bold text-on-accent ${slim ? "absolute -right-1 -top-1" : "ml-auto"}`}>{unread}<span className="sr-only"> unread</span></span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
