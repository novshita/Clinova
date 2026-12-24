import type { Data, Notification } from "./types";

type New = Pick<Notification, "userId" | "template" | "title" | "body"> & { link?: string; key?: string };

/** Adds an in-app notification. A repeated `key` is ignored and the same data object comes back. */
export function notify(d: Data, n: New, now: number): Data {
  if (n.key && d.notifications.some((x) => x.key === n.key)) return d;
  return { ...d, notifications: [...d.notifications, { id: crypto.randomUUID(), channel: "IN_APP", read: false, createdAt: now, ...n }] };
}

export const unreadFor = (d: Data, userId: string) => d.notifications.filter((n) => n.userId === userId && !n.read);

export const markAllRead = (d: Data, userId: string): Data => ({
  ...d,
  notifications: d.notifications.map((n) => (n.userId === userId && !n.read ? { ...n, read: true } : n)),
});
