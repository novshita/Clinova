"use client";
import { usePathname } from "next/navigation";
import { actions } from "@/lib/store";

export default function Footer() {
  if (usePathname() === "/display") return null;
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm text-slate-600">
        <span>Demo controls:</span>
        <button className="rounded-lg border border-slate-300 px-3 py-1.5 hover:border-teal-600" onClick={() => actions.loadDemo()}>Load demo data</button>
        <button className="rounded-lg border border-slate-300 px-3 py-1.5 hover:border-red-500" onClick={() => confirm("Erase all demo data in this browser?") && actions.resetAll()}>Reset all data</button>
        <span>Everything is stored in this browser only.</span>
      </div>
    </footer>
  );
}
