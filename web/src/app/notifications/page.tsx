"use client";
import PageTitle from "@/components/PageTitle";
import Link from "next/link";
import { btn } from "@/components/queue-ui";
import { actions, patientId, useStore } from "@/lib/store";

export default function Notifications() {
  const data = useStore((s) => s.data);
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const mine = data.notifications.filter((n) => n.userId === patientId).sort((a, b) => b.createdAt - a.createdAt);
  const unread = mine.filter((n) => !n.read).length;
  return (
    <div className="space-y-6 max-w-2xl">
      <PageTitle>Notifications</PageTitle>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        <button className={btn} disabled={!unread} onClick={() => actions.markAllRead()}>Mark all read</button>
      </div>
      <p className="text-sm text-slate-600">In-app only. SMS and WhatsApp would need a backend.</p>
      {mine.length === 0 && <p className="text-slate-600">Nothing yet. Bookings, reminders, waitlist offers and wait-time changes show up here.</p>}
      <ul className="space-y-2">
        {mine.map((n) => (
          <li key={n.id} className={`rounded-xl border p-3 ${n.read ? "border-slate-200 bg-white" : "border-teal-300 bg-teal-50"}`}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-semibold text-sm">{!n.read && <span className="text-teal-800">● New · </span>}{n.title}</p>
              <time className="text-xs text-slate-600" dateTime={new Date(n.createdAt).toISOString()}>{new Date(n.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
            </div>
            <p className="text-sm text-slate-700">{n.body}</p>
            {n.link && <Link href={n.link} className="text-sm underline">Open</Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}
