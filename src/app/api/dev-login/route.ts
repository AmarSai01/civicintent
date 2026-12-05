import { z } from "zod";

/**
 * POST /api/dev-login  { as: "citizen" | "officer" | "admin" | "ravi-s" | "ravi-l" }
 * LOCAL TESTING ONLY: signs in to a test account on this computer's server and returns its session,
 * so a role can be tested without typing the password. Opened as /login?as=officer.
 * It answers "not found" on the live site (production build) and for any address other than localhost.
 */

const ACCOUNTS: Record<string, string> = {
  citizen: "meera@civicintent.test",
  meera: "meera@civicintent.test",
  "ravi-s": "ravi-s@civicintent.test",
  "ravi-l": "ravi-l@civicintent.test",
  officer: "officer@civicintent.test",
  admin: "admin@civicintent.test",
};

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const Body = z.object({ as: z.string().max(20) });

export async function POST(req: Request) {
  const host = (req.headers.get("host") ?? "").replace(/:\d+$/, "");
  if (process.env.NODE_ENV !== "development" || !LOCAL_HOSTS.has(host)) return new Response("Not found", { status: 404 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const password = process.env.DEMO_ACCOUNT_PASSWORD;
  if (!url || !key || !password) return Response.json({ error: "Test logins are not set up in .env.local." }, { status: 503 });

  const body = Body.safeParse(await req.json().catch(() => null));
  const email = body.success ? ACCOUNTS[body.data.as] : undefined;
  if (!email) return Response.json({ error: `Unknown test account. Use one of: ${Object.keys(ACCOUNTS).join(", ")}.` }, { status: 400 });

  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res?.ok) return Response.json({ error: "Sign-in was refused." }, { status: 502 });
  const s = (await res.json()) as { access_token?: string; refresh_token?: string };
  if (!s.access_token || !s.refresh_token) return Response.json({ error: "Sign-in was refused." }, { status: 502 });
  return Response.json({ access_token: s.access_token, refresh_token: s.refresh_token }, { headers: { "Cache-Control": "no-store" } });
}
