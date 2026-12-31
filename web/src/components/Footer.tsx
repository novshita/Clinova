"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { btn } from "@/components/queue-ui";
import { actions, useStore } from "@/lib/store";

export default function Footer() {
  const path = usePathname();
  const signedIn = useStore((s) => s.signedIn);
  if (path === "/display" || path === "/login" || (path === "/" && !signedIn)) return null;
  return (
    <footer className="border-t border-slate-200 bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-[15px] text-slate-600">
        <span>Demo controls:</span>
        <button className={btn} onClick={() => actions.loadDemo()}>Load demo data</button>
        <button className={`${btn} !border-red-300 !text-red-900 hover:!bg-red-50`} onClick={() => confirm("Erase all demo data in this browser?") && actions.resetAll()}>Reset all data</button>
        <span>Everything is stored in this browser only.</span>
        <Link href="/design" className="ml-auto inline-flex min-h-11 items-center font-semibold underline">Design system</Link>
      </div>
    </footer>
  );
}
