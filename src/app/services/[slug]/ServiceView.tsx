"use client";

import { use } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, FileText, IndianRupee, Landmark } from "lucide-react";
import { ButtonLink, Card, Container, Notice } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { docKindLabel } from "@/lib/seed";
import { fieldLabel, inr, pick, useLocal, useT } from "@/lib/i18n";

export default function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const svc = serviceBySlug(slug);
  const t = useT();
  const local = useLocal();
  const lang = useStore((s) => s.lang);
  const me = useMe();
  const allDocs = useStore((s) => s.documents);
  const docs = allDocs.filter((d) => d.ownerId === me.id);
  if (!svc) notFound();

  return (
    <Container className="py-10">
      <nav aria-label="Breadcrumb" className="text-[0.92rem] text-ink-soft">
        <Link href="/services" className="underline underline-offset-4">
          {t("services")}
        </Link>{" "}
        / {local(svc)}
      </nav>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="text-[2.3rem] sm:text-[3rem]">{local(svc)}</h1>
          <p className="mt-4 max-w-2xl text-[1.1rem] text-ink-soft">{svc.summary}</p>
          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              [IndianRupee, t("fee"), svc.fee === 0 ? t("free") : inr(svc.fee)],
              [Clock, "Usually ready in", `${svc.days} ${t("days")}`],
              [Landmark, "Department", svc.department],
            ].map(([Icon, label, value]) => {
              const I = Icon as typeof Clock;
              return (
                <div key={label as string} className="rounded-xl bg-sand-2/70 p-4">
                  <dt className="flex items-center gap-2 text-[0.9rem] text-ink-soft">
                    <I size={16} aria-hidden /> {label as string}
                  </dt>
                  <dd className="mt-1 text-[1.1rem] font-medium">{value as string}</dd>
                </div>
              );
            })}
          </dl>
          <h2 className="mt-10 text-[1.5rem]">What you will be asked</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {svc.fields.map((f) => (
              <li key={f.key} className="flex items-center gap-2">
                <FileText size={18} className="shrink-0 text-ink-soft" aria-hidden />
                {fieldLabel(f, lang)}
                {f.profileKey && <span className="text-[0.85rem] text-ok">· from your profile</span>}
              </li>
            ))}
          </ul>
        </div>
        <Card className="h-fit lg:sticky lg:top-24">
          <h2 className="text-[1.3rem]">{t("documentsNeeded")}</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {svc.docs.map((k) => {
              const have = docs.find((d) => d.kind === k && d.quality !== "unclear");
              return (
                <li key={k} className="flex items-start gap-3">
                  <CheckCircle2 size={20} className={have ? "mt-0.5 shrink-0 text-ok" : "mt-0.5 shrink-0 text-line"} aria-hidden />
                  <span>
                    <span className="font-medium">{pick(docKindLabel[k], lang)}</span>
                    <span className="block text-[0.9rem] text-ink-soft">{have ? `In your locker: ${have.title}` : "Not in your locker yet"}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-6">
            {me.role === "citizen" ? (
              <ButtonLink href={`/apply/${svc.slug}`} className="w-full">
                {t("apply")}
              </ButtonLink>
            ) : (
              <Notice>Switch to a citizen account to apply. Officers and admins cannot apply for services.</Notice>
            )}
          </div>
        </Card>
      </div>
    </Container>
  );
}
