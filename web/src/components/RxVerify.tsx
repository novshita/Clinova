"use client";
import PageTitle from "@/components/PageTitle";
import { medicineById } from "@/lib/medicines";
import { isSuperseded } from "@/lib/rx";
import { useStore } from "@/lib/store";

/** Target of the PDF's QR code. Reads this browser's demo data, so it only resolves where the prescription was made. */
export default function RxVerify({ id }: { id: string }) {
  const data = useStore((s) => s.data);
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const rx = data.prescriptions.find((p) => p.id === id);
  const visit = rx && data.visits.find((v) => v.id === rx.visitId);
  if (!rx || !visit || rx.status !== "ISSUED")
    return <p>No issued prescription with this code was found in this browser&apos;s demo data.</p>;
  const doctor = data.doctors.find((d) => d.id === rx.doctorId);
  const superseded = isSuperseded(data, rx);
  return (
    <div className="max-w-xl space-y-4">
      <PageTitle>Prescription check</PageTitle>
      <h1 className="text-2xl font-semibold">Prescription check</h1>
      <p className={`rounded-lg px-3 py-2 text-sm ${superseded ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>
        {superseded ? "⚠ Superseded: a newer version has been issued." : "✔ Valid issued prescription."} Version {rx.version}.
      </p>
      <p>{doctor?.name} · {doctor?.specialty}</p>
      <p>Patient: {visit.patientName} · Issued {new Date(rx.issuedAt ?? 0).toLocaleString("en-IN")}</p>
      <ol className="list-decimal pl-5 space-y-1">
        {rx.items.map((i, n) => <li key={n}>{i.plain?.en ?? medicineById(i.medicineId)?.name}</li>)}
      </ol>
      <p className="text-xs text-slate-600">Demo data. Not a medical prescription.</p>
    </div>
  );
}
