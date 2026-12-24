import { Suspense } from "react";
import DoctorView from "@/components/DoctorView";

async function Doctor({ params }: Pick<PageProps<"/doctors/[id]">, "params">) {
  const { id } = await params;
  return <DoctorView id={id} />;
}

export default function DoctorPage({ params }: PageProps<"/doctors/[id]">) {
  return (
    <Suspense fallback={<p className="text-slate-600">Loading…</p>}>
      <Doctor params={params} />
    </Suspense>
  );
}
