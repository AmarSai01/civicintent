"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { accessTo, useAuth } from "@/lib/access";
import { useMe } from "@/lib/store";

/** Shows a page only to the people it is for.
    Not signed in → the login page (it brings you back afterwards). Another role's page → your own dashboard. */
export function AccessGuard({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const status = useAuth((s) => s.status);
  const role = useMe().role;
  const access = status === "checking" ? null : accessTo(path, status === "in" ? role : null);

  useEffect(() => {
    if (access === "login") router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (access === "not-yours") router.replace("/");
  }, [access, path, router]);

  // public pages show straight away; the others wait until we know who is signed in
  if (accessTo(path, null) === "open") return children;
  if (access !== "open") return <p className="mx-auto max-w-[1200px] px-8 py-16 text-ink-soft">Loading…</p>;
  return children;
}
