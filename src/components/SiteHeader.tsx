"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Languages, Menu, X } from "lucide-react";
import { useMe, useStore, type TextScale } from "@/lib/store";
import { useT, type DictKey } from "@/lib/i18n";
import { cx, Container } from "./ui";
import type { Lang, Role } from "@/lib/types";

/** English is the default; each language is shown in its own script so people can find it. */
const languages: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी (Hindi)" },
  { id: "te", label: "తెలుగు (Telugu)" },
  { id: "ta", label: "தமிழ் (Tamil)" },
];

const nav: { href: string; key: DictKey; roles: Role[] }[] = [
  { href: "/services", key: "services", roles: ["citizen", "officer", "admin"] },
  { href: "/applications", key: "applications", roles: ["citizen"] },
  { href: "/bills", key: "bills", roles: ["citizen"] },
  { href: "/schemes", key: "schemes", roles: ["citizen"] },
  { href: "/complaints", key: "complaints", roles: ["citizen"] },
  { href: "/documents", key: "documents", roles: ["citizen"] },
  { href: "/officer", key: "officer", roles: ["officer"] },
  { href: "/activity", key: "activity", roles: ["admin", "officer", "citizen"] },
];

/** The CivicIntent logo mark: a public building. */
export function BuildingIcon({ size = 22, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21h18" />
      <path d="M4 10h16" />
      <path d="M12 3 3.5 8h17z" />
      <path d="M6 10v8M10 10v8M14 10v8M18 10v8" />
      <path d="M4 18h16" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-lg" aria-label="CivicIntent home">
      <span className="chunk-sm grid h-10 w-10 place-items-center rounded-xl bg-ink" style={{ boxShadow: "0 4px 0 var(--ink-strong)" }}>
        <BuildingIcon size={22} color="var(--sun)" />
      </span>
      <span className="text-[1.35rem] font-semibold tracking-[-0.03em]">
        Civic<span className="text-ink-2">Intent</span>
      </span>
    </Link>
  );
}

function Controls() {
  const t = useT();
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const scale = useStore((s) => s.textScale);
  const setScale = useStore((s) => s.setTextScale);
  const people = useStore((s) => s.people);
  const userId = useStore((s) => s.userId);
  const setUser = useStore((s) => s.setUser);

  const seg = "min-h-11 min-w-11 px-2.5 rounded-lg text-[0.95rem] font-medium transition-colors cursor-pointer";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-[0.9rem]">
        <Languages size={18} aria-hidden className="text-ink-soft" />
        <span className="whitespace-nowrap text-ink-soft">{t("language")}</span>
        <select
          value={lang}
          aria-label={t("language")}
          onChange={(e) => setLang(e.target.value as Lang)}
          className="min-h-11 rounded-xl border border-line bg-paper px-3 text-[0.95rem] font-medium cursor-pointer"
        >
          {languages.map((l) => (
            <option key={l.id} value={l.id} lang={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label={t("textSize")} className="flex rounded-xl bg-sand-2 p-1">
        {([1, 1.125, 1.25] as TextScale[]).map((s, i) => (
          <button key={s} type="button" aria-pressed={scale === s} aria-label={`${t("textSize")} ${i + 1}`} onClick={() => setScale(s)} className={cx(seg, scale === s ? "bg-ink text-sun" : "text-ink hover:bg-paper")}>
            <span style={{ fontSize: `${0.85 + i * 0.15}rem` }}>A</span>
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-[0.9rem]">
        <span className="whitespace-nowrap text-ink-soft">{t("signedInAs")}</span>
        <select
          value={userId}
          onChange={(e) => setUser(e.target.value)}
          className="min-h-11 rounded-xl border border-line bg-paper px-3 text-[0.95rem] font-medium cursor-pointer"
        >
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.role === "citizen" ? p.town : p.role}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function SiteHeader() {
  const t = useT();
  const me = useMe();
  // Tamil menu words are long: show the full menu only from 1440px; other languages from 1280px.
  const longNav = useStore((s) => s.lang) === "ta";
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = nav.filter((n) => n.roles.includes(me.role));

  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header className="sticky top-0 z-40 bg-sand/95 backdrop-blur">
      <div className="hidden border-b border-line/60 bg-sand-2/70 lg:block">
        <Container wide className="flex min-h-14 items-center justify-end">
          <Controls />
        </Container>
      </div>
      <Container wide className="flex min-h-[72px] items-center justify-between gap-6">
        <Wordmark />
        <nav aria-label="Main" className={cx("hidden", longNav ? "hd:block" : "xl:block")}>
          <ul className="flex items-center gap-1 whitespace-nowrap">
            {links.map((n) => {
              const active = path === n.href || path.startsWith(n.href + "/");
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "inline-flex min-h-11 items-center rounded-full px-4 text-[0.95rem] font-medium transition-colors",
                      active ? "bg-ink text-sun" : "hover:bg-paper",
                    )}
                  >
                    {t(n.key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          type="button"
          className={cx("inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-sand-2 cursor-pointer", longNav ? "hd:hidden" : "xl:hidden")}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </Container>
      {open && (
        <div id="mobile-menu" className={cx("fixed inset-x-0 bottom-0 top-[73px] lg:top-[129px] z-40 overflow-y-auto bg-sand", longNav ? "hd:hidden" : "xl:hidden")}>
          <Container className="flex flex-col gap-6 py-6">
            <nav aria-label="Main mobile">
              <ul className={cx("flex flex-col gap-1", longNav ? "hd:hidden" : "xl:hidden")}>
                {links.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="flex min-h-14 items-center rounded-xl px-4 text-[1.2rem] font-medium hover:bg-sand-2">
                      {t(n.key)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <Controls />
          </Container>
        </div>
      )}
    </header>
  );
}
