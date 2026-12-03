import { z } from "zod";

/**
 * POST /api/demo-login  { personId }
 * Signs in to the test account of one demo person and returns its session tokens.
 * The shared test password stays on the server (DEMO_ACCOUNT_PASSWORD); the browser only gets
 * a session for the account it picked, so the "Signed in as" menu works without typing a password.
 */

const ACCOUNTS: Record<string, string> = {
  "u-meera": "meera@civicintent.test",
  "u-ravi-s": "ravi-s@civicintent.test",
  "u-ravi-l": "ravi-l@civicintent.test",
  "u-officer": "officer@civicintent.test",
  "u-admin": "admin@civicintent.test",
};

const Body = z.object({ personId: z.string().max(40) });

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const password = process.env.DEMO_ACCOUNT_PASSWORD;
  if (!url || !key || !password) return Response.json({ error: "Shared database is not set up." }, { status: 503 });

  const body = Body.safeParse(await req.json().catch(() => null));
  const email = body.success ? ACCOUNTS[body.data.personId] : undefined;
  if (!email) return Response.json({ error: "Unknown person." }, { status: 400 });

  try {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return Response.json({ error: "Sign-in was refused." }, { status: 502 });
    const s = (await res.json()) as { access_token?: string; refresh_token?: string };
    if (!s.access_token || !s.refresh_token) return Response.json({ error: "Sign-in was refused." }, { status: 502 });
    return Response.json({ access_token: s.access_token, refresh_token: s.refresh_token }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not reach the database." }, { status: 504 });
  }
}
