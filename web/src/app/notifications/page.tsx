"use client";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { Hero, heroSolid } from "@/components/Hero";
import { actions, patientId, useStore } from "@/lib/store";

export default function Notifications() {
  const data = useStore((s) => s.data);
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const mine = data.notifications.filter((n) => n.userId === patientId).sort((a, b) => b.createdAt - a.createdAt);
  const unread = mine.filter((n) => !n.read).length;
  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" lead="In-app only. SMS and WhatsApp would need a backend." />
      <Hero eyebrow="Inbox" title={unread > 0 ? `${unread} unread` : "All caught up"} sub={mine.length ? `${mine.length} in all: confirmations, reminders, waitlist offers and wait-time changes.` : "Bookings, reminders, waitlist offers and wait-time changes show up here."}
        actions={unread > 0 && <button className={heroSolid} onClick={() => actions.markAllRead()}>Mark all read</button>} />
      {mine.length === 0 && <p className="text-slate-600">Nothing yet. Bookings, reminders, waitlist offers and wait-time changes show up here.</p>}
      <ul className="space-y-2">
        {mine.map((n) => (
          <li key={n.id} className={`rounded-xl border p-4 ${n.read ? "border-slate-200 bg-surface" : "border-teal-300 bg-teal-50 shadow-[inset_4px_0_0_var(--accent)]"}`}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-bold">{!n.read && <span className="text-accent">● New · </span>}{n.title}</p>
              <time className="text-xs text-slate-600" dateTime={new Date(n.createdAt).toISOString()}>{new Date(n.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
            </div>
            <p className="text-sm text-slate-700">{n.body}</p>
            {n.link && <Link href={n.link} className="text-sm font-semibold underline">Open</Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}
