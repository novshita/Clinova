"use client";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import { useState } from "react";
import { InvoiceStatus, InvoiceTable } from "@/components/InvoiceCard";
import { useSettings } from "@/lib/settings";
import { Hero } from "@/components/Hero";
import { btn } from "@/components/queue-ui";
import { invoiceForVisit } from "@/lib/billing";
import { downloadRxPdf } from "@/lib/pdf";
import { latestIssued } from "@/lib/rx";
import { patientId, useStore } from "@/lib/store";

export default function MyVisits() {
  const data = useStore((s) => s.data);
  const [lang, setLang] = useState<"en" | "hi">(useSettings.getState().rxLang);
  if (!data) return <p className="text-slate-600">Loading…</p>;
  const visits = data.visits.filter((v) => v.patientId === patientId).sort((a, b) => b.startedAt - a.startedAt);

  return (
    <div className="space-y-6">
      <PageHeader title="My visits" lead="Prescriptions, bills and history." actions={
        <div role="group" aria-label="Prescription language" className="flex gap-1">
          {([["en", "English"], ["hi", "हिंदी"]] as const).map(([l, label]) => (
            <button key={l} aria-pressed={lang === l} className={`${btn} ${lang === l ? "!border-accent !bg-accent text-on-accent" : ""}`} onClick={() => setLang(l)}>{label}</button>
          ))}
        </div>
      } />
      {visits[0] && (() => { const v = visits[0]; const d = data.doctors.find((x) => x.id === v.doctorId); const rx = latestIssued(data, v.id); return (
        <Hero eyebrow={v.completedAt ? "Latest visit" : "In progress"} title={`${d?.name}`} sub={`${v.date}${v.symptoms ? ` · ${v.symptoms}` : ""} · ${rx ? `prescription v${rx.version} issued` : v.completedAt ? "no prescription" : "consultation in progress"}`} />
      ); })()}
      {visits.length === 0 && <div className="empty"><p className="font-bold text-ink">No visits yet</p><p>After a consultation, your prescription and bill appear here.</p></div>}
      {visits.map((v) => {
        const doc = data.doctors.find((d) => d.id === v.doctorId);
        const rx = latestIssued(data, v.id);
        const inv = invoiceForVisit(data, v.id);
        return (
          <section key={v.id} className="card card-tight space-y-3">
            <div>
              <h2 className="!text-xl">{doc?.name} <span className="font-normal text-slate-600">· {doc?.specialty}</span></h2>
              <p className="text-sm text-slate-600">{v.date}{v.symptoms && ` · ${v.symptoms}`}</p>
            </div>
            {!v.completedAt && <p className="text-sm text-sky-900">● Consultation in progress.</p>}
            {rx ? (
              <>
                <ol className="list-decimal pl-5 space-y-1.5">
                  {rx.items.map((i, n) => <li key={n} lang={lang}>{i.plain?.[lang]}</li>)}
                </ol>
                <div className="flex flex-wrap items-center gap-3">
                  <button className={btn} onClick={() => downloadRxPdf(rx, v, doc)}>Download PDF</button>
                  <Link href={`/rx/${rx.id}`} className="text-sm underline">Verification page</Link>
                  {rx.version > 1 && <span className="text-xs text-slate-600">Version {rx.version}</span>}
                </div>
              </>
            ) : v.completedAt ? <p className="text-sm text-slate-600">No prescription for this visit.</p> : null}
            {inv && (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Bill</h3><InvoiceStatus status={inv.status} /></div>
                <InvoiceTable inv={inv} />
                {inv.status !== "PAID" && <p className="text-xs text-slate-600">Pay at the reception desk.</p>}
              </div>
            )}
            {v.followUpDate && <p className="text-sm">📅 Follow-up on <strong>{v.followUpDate}</strong></p>}
          </section>
        );
      })}
    </div>
  );
}
