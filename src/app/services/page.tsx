"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, IndianRupee } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Container, EmptyState, PageHeader, cx, inputCls } from "@/components/ui";
import { lifeEvents, services } from "@/lib/seed";
import { inr, useLocal, useT } from "@/lib/i18n";
import { KolamIcon, lifeEventKolam } from "@/components/KolamIcon";


function Catalogue() {
  const t = useT();
  const local = useLocal();
  const params = useSearchParams();
  const router = useRouter();
  const event = params.get("event");
  const [q, setQ] = useState(params.get("q") ?? "");

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return services.filter(
      (x) =>
        (!event || x.lifeEvent === event) &&
        (!s || [x.name, x.nameHi, x.nameTe ?? "", x.nameTa ?? "", x.summary, x.department, ...x.keywords].some((k) => k.toLowerCase().includes(s))),
    );
  }, [q, event]);

  const chip = "inline-flex min-h-11 items-center rounded-full px-4 text-[0.95rem] font-medium transition-colors";
  return (
    <>
      <PageHeader title={t("services")} lead="Every service you can apply for online, grouped by what is happening in your life." />
      <Container className="py-10">
        <div className="flex flex-col gap-5">
          <label className="block max-w-xl">
            <span className="mb-1.5 block font-medium">Search services</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} className={inputCls} placeholder="e.g. water, birth, shop" type="search" />
          </label>
          <div role="group" aria-label="Filter by life event" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!event} onClick={() => router.replace("/services")} className={cx(chip, !event ? "bg-ink text-sun" : "bg-paper hover:bg-sand-2", "cursor-pointer")}>
              All
            </button>
            {lifeEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                aria-pressed={event === ev.id}
                onClick={() => router.replace(`/services?event=${ev.id}`)}
                className={cx(chip, event === ev.id ? "bg-ink text-sun" : "bg-paper hover:bg-sand-2", "cursor-pointer")}
              >
                {local(ev)}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-8 text-ink-soft" aria-live="polite">
          {list.length} {list.length === 1 ? "service" : "services"}
        </p>
        {list.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No service matches that search">Try a simpler word, or type your goal in the box on the home page and CivicIntent will find it.</EmptyState>
          </div>
        ) : (
          <ul className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {/* when the filter changes, cards that stay glide to their new places; others fade in or out */}
            <AnimatePresence initial={false} mode="popLayout">
            {list.map((s) => (
              <motion.li
                key={s.slug}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <Link
                  href={`/services/${s.slug}`}
                  className="group flex h-full flex-col rounded-[var(--radius-card)] chunk bg-paper p-5 transition-transform duration-150 hover:-translate-y-1"
                >
                  <span className="flex items-start justify-between gap-3">
                    <KolamIcon name={lifeEventKolam[s.lifeEvent]} size={44} />
                    <span className="rounded-full bg-sand-2 px-3 py-1 text-[0.875rem] font-medium">{s.department}</span>
                  </span>
                  <span className="mt-3 text-[1.25rem] font-semibold group-hover:underline">{local(s)}</span>
                  <span className="mt-2 flex-1 text-[0.95rem] text-ink-soft">{s.summary}</span>
                  <span className="mt-4 flex gap-4 text-[0.9rem]">
                    <span className="inline-flex items-center gap-1">
                      <IndianRupee size={16} aria-hidden />
                      <span className="num">{s.fee === 0 ? t("free") : inr(s.fee).slice(1)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={16} aria-hidden />
                      <span className="num">{s.days}</span> {t("days")}
                    </span>
                  </span>
                </Link>
              </motion.li>
            ))}
            </AnimatePresence>
          </ul>
        )}
      </Container>
    </>
  );
}

export default function ServicesPage() {
  return (
    <Suspense>
      <Catalogue />
    </Suspense>
  );
}
