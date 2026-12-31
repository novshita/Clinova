"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getProfile } from "@/lib/profile";
import { actions, useStore } from "@/lib/store";

/** The user icon at the top right: opens a small menu with Profile, Settings and Log out. */
export default function AccountMenu({ path }: { path: string }) {
  const router = useRouter();
  // select primitives: a fresh object each time would loop the store subscription
  const name = useStore((s) => (s.data ? getProfile(s.data, s.role, s.doctorId).name : ""));
  const email = useStore((s) => (s.data ? getProfile(s.data, s.role, s.doctorId).email : ""));
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const here = path === "/profile" || path === "/settings";
  const item = "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left font-semibold hover:bg-slate-100";
  return (
    <div
      ref={box}
      className="relative max-sm:order-2 max-sm:ml-auto"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        id="account-trigger"
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`Account menu${name ? `, ${name}` : ""}`}
        onClick={() => setOpen(!open)}
        className={`grid size-11 flex-none place-items-center rounded-full bg-accent-tint text-accent ${here || open ? "ring-[3px] ring-accent" : "hover:ring-[3px] hover:ring-accent/40"}`}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
      </button>
      {open && (
        <div id="account-menu" role="group" aria-label="Account" className="absolute right-0 z-30 mt-2 w-64 rounded-xl border-2 border-accent bg-surface p-2 shadow-lg">
          <div className="border-b-[1.5px] border-slate-200 px-3 pb-2 pt-1">
            <p className="font-bold">{name}</p>
            <p className="truncate text-sm text-slate-600">{email || "No email on file"}</p>
          </div>
          <Link href="/profile" aria-current={path === "/profile" ? "page" : undefined} className={`${item} mt-1`} onClick={() => setOpen(false)}><span aria-hidden>👤</span>Profile</Link>
          <Link href="/settings" aria-current={path === "/settings" ? "page" : undefined} className={item} onClick={() => setOpen(false)}><span aria-hidden>⚙</span>Settings</Link>
          <button type="button" className={`${item} text-red-900`} onClick={() => { actions.signOut(); router.push("/login"); }}><span aria-hidden>↪</span>Log out</button>
        </div>
      )}
    </div>
  );
}
