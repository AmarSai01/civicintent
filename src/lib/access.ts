import { create } from "zustand";
import type { Role } from "./types";

/* Who is signed in, and which pages each role may open.
   "checking" lasts only while the saved sign-in is read at start-up. */

export type AuthStatus = "checking" | "out" | "in";
export const useAuth = create<{ status: AuthStatus }>(() => ({ status: "checking" }));
export const setAuth = (status: AuthStatus) => {
  if (useAuth.getState().status !== status) useAuth.setState({ status });
};

/** Open to everyone, signed in or not. */
const PUBLIC = ["/", "/login", "/about", "/help", "/accessibility", "/how-it-works", "/engine"];

/** The pages each role works with. A page not listed here is not theirs. */
const ROLE_PAGES: Record<Role, string[]> = {
  citizen: ["/services", "/apply", "/applications", "/bills", "/payments", "/reports", "/schemes", "/complaints", "/documents", "/activity"],
  officer: ["/officer", "/applications", "/complaints", "/activity"],
  admin: ["/officer", "/applications", "/services", "/payments", "/complaints", "/activity"],
};

const ALL_PAGES = [...new Set(Object.values(ROLE_PAGES).flat())];

const under = (path: string, base: string) => (base === "/" ? path === "/" : path === base || path.startsWith(base + "/"));

export type Access = "open" | "login" | "not-yours";

/** Whether this page can be shown: "login" = sign in first, "not-yours" = another role's page. */
export function accessTo(path: string, role: Role | null): Access {
  if (PUBLIC.some((p) => under(path, p))) return "open";
  // an address that is no page at all falls through to the "not found" page
  if (!ALL_PAGES.some((p) => under(path, p))) return "open";
  if (!role) return "login";
  return ROLE_PAGES[role].some((p) => under(path, p)) ? "open" : "not-yours";
}
