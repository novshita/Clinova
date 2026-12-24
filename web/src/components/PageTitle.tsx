"use client";
import { useEffect } from "react";

/** Gives each client-rendered screen its own tab title (WCAG 2.4.2). The layout's static title is the fallback. */
export default function PageTitle({ children }: { children: string }) {
  useEffect(() => {
    document.title = `${children} · Clinova`;
  }, [children]);
  return null;
}
