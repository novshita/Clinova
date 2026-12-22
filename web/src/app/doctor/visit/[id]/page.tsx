import { Suspense } from "react";
import ConsultView from "@/components/ConsultView";

async function Visit({ params }: Pick<PageProps<"/doctor/visit/[id]">, "params">) {
  const { id } = await params;
  return <ConsultView visitId={id} />;
}

export default function VisitPage({ params }: PageProps<"/doctor/visit/[id]">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
      <Visit params={params} />
    </Suspense>
  );
}
