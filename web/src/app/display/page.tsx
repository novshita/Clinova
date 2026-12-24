"use client";
import PageTitle from "@/components/PageTitle";
import { StatusBadge } from "@/components/queue-ui";
import { queueFor, tokenLabel } from "@/lib/queue";
import { localDate } from "@/lib/slots";
import { useStore } from "@/lib/store";

export default function Display() {
  const { data, now } = useStore();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const today = localDate(now);
  const clock = new Date(now).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return (
    <div role="region" aria-label="Now serving board" tabIndex={0} className="fixed inset-0 z-40 overflow-auto bg-[#0c1a1d] p-6 text-white sm:p-10">
      <PageTitle>Now serving</PageTitle>
      <div className="mb-8 flex items-center justify-between gap-3 border-b-2 border-[#1f3338] pb-5">
        <h1 className="flex items-center gap-3 text-3xl font-extrabold sm:text-6xl">
          <svg className="size-9 sm:size-14" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#f6b93b" /><path d="M16 8v16M8 16h16" stroke="#14262b" strokeWidth="4" strokeLinecap="round" /></svg>
          Now serving
        </h1>
        <p className="whitespace-nowrap font-display text-2xl font-extrabold sm:text-6xl">{clock}</p>
      </div>
      {(() => {
        const rows = data.doctors.map((doc) => {
          const queue = queueFor(data, doc.id, today, now);
          const room = queue.find((t) => t.status === "CALLED" || t.status === "IN_CONSULTATION");
          const next = queue.filter((t) => t.status === "WAITING");
          return { doc, room, next };
        });
        // the big panel follows whoever is being called, else an emergency, else the first room in use
        const rank = (r: (typeof rows)[number]) => (r.room?.status === "CALLED" ? 0 : r.room?.type === "EMERGENCY" ? 1 : r.room ? 2 : 3);
        const hero = [...rows].sort((x, y) => rank(x) - rank(y))[0];
        const heroCalled = hero.room?.status === "CALLED";
        return (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" aria-live="polite">
            <section aria-label="Now calling" className={`flex flex-col justify-between gap-6 rounded-3xl p-8 ${hero.room?.type === "EMERGENCY" ? "bg-[#b3261e] text-white" : heroCalled ? "bg-[#f6b93b] text-[#14262b]" : "border-[1.5px] border-[#2f4348] bg-[#142a2f]"}`}>
              <p className="flex items-center gap-3 text-3xl font-extrabold sm:text-5xl"><span aria-hidden>{heroCalled ? "🔔" : "●"}</span>{heroCalled ? "Please come in" : hero.room ? "With doctor" : "Waiting for the next patient"}</p>
              <p className="font-display text-8xl font-extrabold leading-none sm:text-[11rem]">{hero.room ? tokenLabel(hero.room) : "—"}</p>
              <div>
                <p className="text-3xl font-extrabold sm:text-5xl">{hero.doc.name}</p>
                <p className="text-2xl font-semibold sm:text-3xl">{hero.doc.specialty}</p>
                <p className="mt-3 text-2xl font-semibold sm:text-3xl">Next: {hero.next[0] ? tokenLabel(hero.next[0]) : "No one waiting"}</p>
              </div>
            </section>
            <ul className="flex flex-col gap-4">
              {rows.map(({ doc, room, next }) => {
                const emerg = room?.type === "EMERGENCY";
                const called = room?.status === "CALLED";
                const numTone = emerg ? "bg-[#b3261e] text-white" : called ? "bg-[#f6b93b] text-[#14262b]" : room ? "bg-[#d3e6fa] text-[#14262b]" : "bg-[#142a2f] text-[#9db0b2]";
                return (
                  <li key={doc.id} className={`flex overflow-hidden rounded-2xl border-2 ${called ? "border-[#f6b93b]" : doc.status === "OFF" ? "border-dashed border-[#2f4348] opacity-90" : "border-[#2f4348]"} bg-[#0f2226]`}>
                    <span className={`grid w-32 flex-none place-items-center font-display text-4xl font-extrabold sm:w-40 sm:text-5xl ${numTone}`}>{room ? tokenLabel(room) : "—"}</span>
                    <div className="min-w-0 flex-1 px-5 py-3">
                      <p className="text-2xl font-extrabold sm:text-3xl">{doc.name}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-3 text-xl sm:text-2xl">
                        <StatusBadge status={doc.status} big />
                        <span className="font-semibold text-[#cbd8d6]">{next.length ? `Next ${tokenLabel(next[0])}` : "No one waiting"}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })()}
      <p className="mt-8 text-xl font-semibold text-[#cbd8d6] sm:text-3xl">⚠ Emergency patients are always seen first. Please wait for your token to be called.</p>
    </div>
  );
}
