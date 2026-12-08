import { z } from "zod";
import { DEMO_ACCOUNTS, demoLoginOn } from "@/lib/demo-accounts";

/**
 * POST /api/demo-login  { personId }
 * Powers the "Try as" menu in the header: signs in to one demo person's test account and returns
 * only that session. The shared test password stays on the server (DEMO_ACCOUNT_PASSWORD).
 * Turned on with NEXT_PUBLIC_DEMO_LOGIN=on; otherwise this route answers "not found".
 */

const Body = z.object({ personId: z.string().max(40) });

/* A few sign-ins a minute per visitor is plenty for a person; this stops scripts hammering the database. */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const recent = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear(); // keeps memory small; worst case the count starts again
  return hits.length > MAX_PER_WINDOW;
}

const noStore = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  if (!demoLoginOn) return new Response("Not found", { status: 404 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const password = process.env.DEMO_ACCOUNT_PASSWORD;
  if (!url || !key || !password) return Response.json({ error: "Demo sign-in is not set up." }, { status: 503, headers: noStore });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(ip)) return Response.json({ error: "Too many tries. Wait a minute." }, { status: 429, headers: noStore });

  const body = Body.safeParse(await req.json().catch(() => null));
  const email = body.success && Object.hasOwn(DEMO_ACCOUNTS, body.data.personId) ? DEMO_ACCOUNTS[body.data.personId] : undefined;
  if (!email) return Response.json({ error: "Unknown person." }, { status: 400, headers: noStore });

  try {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return Response.json({ error: "Sign-in was refused." }, { status: 502, headers: noStore });
    const s = (await res.json()) as { access_token?: string; refresh_token?: string };
    if (!s.access_token || !s.refresh_token) return Response.json({ error: "Sign-in was refused." }, { status: 502, headers: noStore });
    return Response.json({ access_token: s.access_token, refresh_token: s.refresh_token }, { headers: noStore });
  } catch {
    return Response.json({ error: "Could not reach the database." }, { status: 504, headers: noStore });
  }
}
