"use client";
import PageTitle from "@/components/PageTitle";
import { useStore } from "@/lib/store";

const WHERE = { patient: "Patient portal", reception: "Reception desk", doctor: "Doctor workspace" } as const;

/** Every screen opens the same way: where you are, what this is, what you can do. Also sets the tab title. */
export default function PageHeader({ title, lead, actions, eyebrow }: { title: string; lead?: React.ReactNode; actions?: React.ReactNode; eyebrow?: string }) {
  const role = useStore((s) => s.role);
  return (
    <>
      <PageTitle>{title}</PageTitle>
      <div className="page-head">
        <div className="space-y-1">
          <p className="eyebrow">{eyebrow ?? WHERE[role]}</p>
          <h1>{title}</h1>
          {lead && <p className="lead">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </>
  );
}
