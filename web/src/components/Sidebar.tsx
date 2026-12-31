"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isFullScreen, NAV } from "@/lib/nav";
import { unreadFor } from "@/lib/notifications";
import { patientId, useStore } from "@/lib/store";

/** Left navigation on large screens. Small screens use the Menu in the header instead. */
export default function Sidebar() {
  const role = useStore((s) => s.role);
  const signedIn = useStore((s) => s.signedIn);
  const unread = useStore((s) => (s.data ? unreadFor(s.data, patientId).length : 0));
  const path = usePathname();
  if (isFullScreen(path, signedIn)) return null;
  return (
    <aside className="hidden w-64 shrink-0 border-r-[1.5px] border-slate-200 bg-surface lg:block">
      <nav aria-label="Main" className="sticky top-0 p-4">
        <ul className="space-y-1">
          {NAV[role].map(([href, label]) => {
            const active = path === href;
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center rounded-xl px-3.5 font-semibold text-slate-900 hover:bg-slate-100 ${active ? "!bg-accent-tint font-bold !text-accent shadow-[inset_4px_0_0_var(--accent)]" : ""}`}>
                  {label}
                  {href === "/notifications" && unread > 0 && <span className="ml-auto rounded-full bg-red-900 px-2 py-0.5 text-xs font-bold text-on-accent">{unread}<span className="sr-only"> unread</span></span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
