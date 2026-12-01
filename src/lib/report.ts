import type { Application, Payment } from "./types";
import { services } from "./seed";

export const monthName = (ym: string, lang: string = "en") =>
  new Date(`${ym}-01T00:00:00`).toLocaleDateString(`${lang}-IN`, { month: "long", year: "numeric" });

/** "2026-11" when today is in December 2026. */
export function previousMonth(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
}

/** One month of a person's payments and applications, with totals. */
export function buildReport(ownerId: string, month: string, payments: Payment[], applications: Application[]) {
  const ps = payments.filter((p) => p.ownerId === ownerId && p.at.startsWith(month)).sort((a, b) => a.at.localeCompare(b.at));
  const apps = applications.filter((a) => a.applicantId === ownerId && a.createdAt.startsWith(month)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const paid = ps.filter((p) => p.status === "paid");
  const groups = new Map<string, number>();
  for (const p of paid) {
    const label = p.kind === "fee" ? "Certificate and service fees" : p.purpose.replace(/\s*\(.*\)$/, "");
    groups.set(label, (groups.get(label) ?? 0) + p.amount);
  }
  return {
    month,
    payments: ps,
    apps,
    paidTotal: paid.reduce((n, p) => n + p.amount, 0),
    paidCount: paid.length,
    failedCount: ps.length - paid.length,
    byPurpose: [...groups].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount),
  };
}

export function reportCsv(r: ReturnType<typeof buildReport>) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = ["date,type,item,amount_or_id,status"];
  for (const p of r.payments) lines.push([p.at.slice(0, 10), "payment", p.purpose, String(p.amount), p.status].map(esc).join(","));
  for (const a of r.apps) lines.push([a.createdAt.slice(0, 10), "application", services.find((s) => s.slug === a.serviceSlug)?.name ?? a.serviceSlug, a.id, a.status].map(esc).join(","));
  return lines.join("\n") + "\n";
}
