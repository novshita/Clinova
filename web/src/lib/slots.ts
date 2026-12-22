import type { Schedule } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const fromMin = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export const localDate = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const localSlot = (ms: number) =>
  `${localDate(ms)}T${fromMin(new Date(ms).getHours() * 60 + new Date(ms).getMinutes())}`;

export const weekdayOf = (date: string) => new Date(`${date}T00:00`).getDay();

export const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00`);
  d.setDate(d.getDate() + n);
  return localDate(d.getTime());
};

export type RawSlot = { start: string; end: string };

// shortcut: no doctor leaves yet, add a Leave filter here when leave management lands
export function generateSlots(schedules: Schedule[], date: string): RawSlot[] {
  const wd = weekdayOf(date);
  return schedules
    .filter((s) => s.weekday === wd)
    .flatMap((s) => {
      const out: RawSlot[] = [];
      for (let t = toMin(s.start); t + s.slotMinutes <= toMin(s.end); t += s.slotMinutes) {
        out.push({ start: `${date}T${fromMin(t)}`, end: `${date}T${fromMin(t + s.slotMinutes)}` });
      }
      return out;
    })
    .sort((a, b) => a.start.localeCompare(b.start));
}
