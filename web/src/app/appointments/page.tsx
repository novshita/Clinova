"use client";
import PageTitle from "@/components/PageTitle";
import { useRouter } from "next/navigation";
import { actions, patientId, useStore } from "@/lib/store";

export default function Appointments() {
  const { data } = useStore();
  const router = useRouter();
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const mine = data.appointments
    .filter((a) => a.patientId === patientId && a.status === "CONFIRMED")
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart));

  return (
    <div className="space-y-6">
      <PageTitle>My appointments</PageTitle>
      <h1 className="text-2xl font-semibold">My appointments</h1>
      {mine.length === 0 && <p className="text-slate-600">No upcoming appointments.</p>}
      <ul className="space-y-3">
        {mine.map((a) => {
          const doc = data.doctors.find((d) => d.id === a.doctorId);
          return (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-semibold">{doc?.name} <span className="font-normal text-slate-600">· {doc?.specialty}</span></p>
                <p className="text-sm text-slate-600">{a.slotStart.replace("T", " at ")}</p>
                {a.preVisit && <p className="text-sm text-slate-600">Reason: {a.preVisit.symptoms}</p>}
              </div>
              <div className="flex gap-2">
                <button
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:border-teal-600"
                  onClick={() => { actions.setRescheduleId(a.id); router.push(`/doctors/${a.doctorId}`); }}
                >
                  Reschedule
                </button>
                <button
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
                  onClick={() => confirm("Cancel this appointment?") && actions.cancel(a.id)}
                >
                  Cancel
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
