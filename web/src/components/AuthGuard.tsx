"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { canOpen, HOME } from "@/lib/roles";
import { useStore } from "@/lib/store";

/** Sends people who are not signed in to the login page, and keeps each role inside its own screens. */
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { data, signedIn, role } = useStore();
  const path = usePathname();
  const router = useRouter();
  const open = path === "/login" || path === "/welcome" || (path === "/" && !signedIn) || path === "/display" || path.startsWith("/rx/") || (signedIn && canOpen(role, path));
  const ready = data !== null; // the session is read together with the data
  useEffect(() => {
    if (ready && !open) router.replace(signedIn ? HOME[role] : "/login");
  }, [ready, open, signedIn, role, router]);
  return ready && !open ? null : <>{children}</>;
}
