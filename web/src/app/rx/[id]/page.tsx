import { Suspense } from "react";
import RxVerify from "@/components/RxVerify";

async function Rx({ params }: Pick<PageProps<"/rx/[id]">, "params">) {
  const { id } = await params;
  return <RxVerify id={id} />;
}

export default function RxPage({ params }: PageProps<"/rx/[id]">) {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
      <Rx params={params} />
    </Suspense>
  );
}
