"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Languages, LogIn, LogOut, Menu, Sparkles, X } from "lucide-react";
import { TEXT_SCALES, useMe, useStore } from "@/lib/store";
import { demoLogIn, logOut, useSync } from "@/lib/sync";
import { DEMO_ACCOUNTS, demoLoginOn } from "@/lib/demo-accounts";
import { useAuth } from "@/lib/access";
import { useLocal, useT, useTx, type DictKey } from "@/lib/i18n";
import { cx, Container } from "./ui";
import { IntentBar } from "./IntentBar";
import type { Lang, Role } from "@/lib/types";

/** English is the default; each language is shown in its own script so people can find it. */
const languages: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी (Hindi)" },
  { id: "te", label: "తెలుగు (Telugu)" },
  { id: "ta", label: "தமிழ் (Tamil)" },
  { id: "kn", label: "ಕನ್ನಡ (Kannada)" },
];

/** Hover on a menu link: it lifts into a white chip with the cards' hard teal shadow.
 * The teal edge is an inset shadow, not a border, so links keep their width and the menu still fits. */
const chipHover =
  "transition-[background-color,box-shadow,translate] duration-150 hover:-translate-y-0.5 hover:bg-paper hover:shadow-[inset_0_0_0_2px_var(--ink),0_3px_0_var(--ink)]";

/** Before logging in: only the pages that explain the site. */
const publicMenu: { href: string; key: DictKey }[] = [
  { href: "/how-it-works", key: "howItWorks" },
  { href: "/about", key: "navAbout" },
  { href: "/help", key: "navHelp" },
];

/** Each role sees only the pages for its own job, in the order it uses them. */
const menus: Record<Role, { href: string; key: DictKey }[]> = {
  citizen: [
    { href: "/services", key: "services" },
    { href: "/applications", key: "applications" },
    { href: "/bills", key: "bills" },
    { href: "/schemes", key: "schemes" },
    { href: "/complaints", key: "complaints" },
    { href: "/documents", key: "documents" },
    { href: "/activity", key: "activity" },
    { href: "/how-it-works", key: "howItWorks" },
  ],
  officer: [
    { href: "/officer", key: "officer" },
    { href: "/complaints", key: "complaints" },
    { href: "/activity", key: "activity" },
    { href: "/how-it-works", key: "howItWorks" },
  ],
  admin: [
    { href: "/officer", key: "officer" },
    { href: "/payments", key: "navPayments" },
    { href: "/complaints", key: "complaints" },
    { href: "/services", key: "services" },
    { href: "/activity", key: "activity" },
    { href: "/how-it-works", key: "howItWorks" },
  ],
};

/** "ADMIN" / "OFFICER" next to the logo, so it is always clear whose view this is. */
function RoleBadge({ role }: { role: Role }) {
  const t = useT();
  if (role === "citizen") return null;
  return (
    <span className={cx("hidden rounded-full px-2.5 py-0.5 text-[0.78rem] font-bold tracking-[0.04em] uppercase sm:inline-block", role === "admin" ? "bg-ink text-sun" : "bg-coral text-ink-strong")}>
      {t(role === "admin" ? "roleAdmin" : "roleOfficer")}
    </span>
  );
}

/** The request box in a dialog, so a request can be made from any page. */
function AskButton({ className }: { className?: string }) {
  const t = useT();
  const tx = useTx();
  const ref = useRef<HTMLDialogElement>(null);
  const out = useAuth((s) => s.status) !== "in";
  if (out)
    return (
      <Link
        href="/login"
        className={cx(
          "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-coral px-3.5 font-bold text-ink-strong shadow-[0_3px_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:translate-y-px",
          className,
        )}
      >
        <LogIn size={18} aria-hidden />
        {tx("Log in", "लॉग इन", "లాగిన్", "உள்நுழை", "ಲಾಗಿನ್")}
      </Link>
    );
  const close = () => ref.current?.close();
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={cx(
          "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-coral px-3.5 font-bold text-ink-strong shadow-[0_3px_0_var(--ink)] transition-transform hover:-translate-y-0.5 active:translate-y-px",
          className,
        )}
      >
        <Sparkles size={18} aria-hidden />
        <span className="max-[400px]:sr-only">{t("ask")}</span>
      </button>
      <dialog
        ref={ref}
        aria-labelledby="ask-title"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[min(640px,calc(100vw-2rem))] rounded-[var(--radius-card)] border-[3px] border-ink bg-sand p-0 text-ink shadow-[0_10px_0_var(--ink)] backdrop:bg-ink/45"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="ask-title" className="text-[1.4rem]">
              {t("askTitle")}
            </h2>
            <button type="button" onClick={close} aria-label={t("close")} className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-xl bg-sand-2 hover:bg-paper">
              <X aria-hidden size={20} />
            </button>
          </div>
          <div className="mt-3">
            <IntentBar size="md" id="ask-intent" autoFocus onSubmitted={close} />
          </div>
        </div>
      </dialog>
    </>
  );
}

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
      <span className="text-[1.35rem] font-semibold tracking-[-0.03em] max-[400px]:text-[1.1rem]">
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
      <div className="flex items-center gap-2 text-[0.9rem]">
        <span id="text-size-label" className="whitespace-nowrap text-ink-soft">
          {t("textSize")}
        </span>
        <div role="group" aria-labelledby="text-size-label" className="flex gap-0.5 rounded-xl bg-sand-2 p-1">
          {(
            [
              ["smaller", "textSmaller", "−"],
              ["normal", "textNormal", ""],
              ["larger", "textLarger", "+"],
            ] as const
          ).map(([kind, key, sign]) => {
            const i = TEXT_SCALES.indexOf(scale);
            const next = kind === "normal" ? 1 : TEXT_SCALES[Math.max(0, Math.min(TEXT_SCALES.length - 1, i + (kind === "larger" ? 1 : -1)))];
            // the button for the current size stays highlighted: below normal = A−, normal = A, above = A+
            const on = kind === "normal" ? scale === 1 : kind === "smaller" ? scale < 1 : scale > 1;
            const atEnd = kind !== "normal" && next === scale;
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={on}
                aria-label={t(key)}
                title={t(key)}
                disabled={atEnd}
                onClick={() => setScale(next)}
                className={cx(seg, "inline-flex items-baseline justify-center font-bold disabled:cursor-default disabled:opacity-45", on ? "bg-ink text-sun" : "text-ink enabled:hover:bg-paper")}
              >
                A{sign && <span className="text-[0.8em]">{sign}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <Account />
      <SyncBadge />
    </div>
  );
}

/** "Try as" / "Signed in as": step in as any demo person without typing a password.
    Shown only when NEXT_PUBLIC_DEMO_LOGIN=on; the login page keeps working alongside it. */
function TryAs() {
  const t = useT();
  const tx = useTx();
  const local = useLocal();
  const router = useRouter();
  const people = useStore((s) => s.people);
  const userId = useStore((s) => s.userId);
  const signedIn = useAuth((s) => s.status) === "in";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const roleWord = (r: Role) => (r === "officer" ? tx("officer", "अधिकारी", "అధికారి", "அலுவலர்", "ಅಧಿಕಾರಿ") : tx("admin", "एडमिन", "అడ్మిన్", "நிர்வாகி", "ನಿರ್ವಾಹಕ"));
  const option = (id: string) => {
    const p = people.find((x) => x.id === id);
    return p ? (
      <option key={id} value={id}>
        {local(p)} · {p.role === "citizen" ? p.town : roleWord(p.role)}
      </option>
    ) : null;
  };
  const citizens = Object.keys(DEMO_ACCOUNTS).filter((id) => people.find((p) => p.id === id)?.role === "citizen");
  const staff = Object.keys(DEMO_ACCOUNTS).filter((id) => !citizens.includes(id));

  return (
    <label
      className={cx("flex max-w-full min-w-0 items-center gap-2 rounded-xl bg-paper py-0.5 pr-1 pl-3 text-[0.9rem] shadow-[inset_0_0_0_2px_var(--coral)]", busy && "opacity-70")}
      title={error || tx("Demo: step in as any test person, no password needed", "डेमो: बिना पासवर्ड किसी भी परीक्षण व्यक्ति के रूप में देखें", "డెమో: పాస్‌వర్డ్ లేకుండా ఏ పరీక్ష వ్యక్తిగానైనా చూడండి", "டெமோ: கடவுச்சொல் இல்லாமல் எந்தச் சோதனை நபராகவும் பாருங்கள்", "ಡೆಮೊ: ಪಾಸ್‌ವರ್ಡ್ ಇಲ್ಲದೆ ಯಾವುದೇ ಪರೀಕ್ಷಾ ವ್ಯಕ್ತಿಯಾಗಿ ನೋಡಿ")}
    >
      <span className="font-bold whitespace-nowrap">{signedIn ? t("signedInAs") : tx("Try as", "इस रूप में देखें", "ఇలా చూడండి", "இவராகப் பாருங்கள்", "ಇವರಾಗಿ ನೋಡಿ")}</span>
      <select
        value={signedIn ? userId : ""}
        disabled={busy}
        aria-invalid={!!error}
        onChange={async (e) => {
          const id = e.target.value;
          if (!id) return;
          setBusy(true);
          setError("");
          const r = await demoLogIn(id);
          setBusy(false);
          if (r.ok) router.push("/");
          else
            setError(
              r.reason === "setup"
                ? tx("Demo sign-in is not set up on this copy of the site.", "साइट की इस कॉपी पर डेमो लॉग इन चालू नहीं है।", "ఈ సైట్ కాపీలో డెమో లాగిన్ ఏర్పాటు చేయలేదు.", "இந்தத் தளப் பிரதியில் டெமோ உள்நுழைவு அமைக்கப்படவில்லை.", "ಸೈಟ್‌ನ ಈ ಪ್ರತಿಯಲ್ಲಿ ಡೆಮೊ ಲಾಗಿನ್ ಹೊಂದಿಸಲಾಗಿಲ್ಲ.")
                : tx("Could not sign in. Try again in a minute.", "लॉग इन नहीं हो सका। एक मिनट बाद फिर कोशिश करें।", "లాగిన్ కాలేదు. ఒక నిమిషం తర్వాత మళ్ళీ ప్రయత్నించండి.", "உள்நுழைய முடியவில்லை. ஒரு நிமிடம் கழித்து மீண்டும் முயலுங்கள்.", "ಲಾಗಿನ್ ಆಗಲಿಲ್ಲ. ಒಂದು ನಿಮಿಷದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."),
            );
        }}
        className="min-h-10 min-w-0 max-w-[15rem] cursor-pointer lg:max-xl:max-w-[11rem] rounded-lg bg-paper px-2 text-[0.95rem] font-medium"
      >
        {!signedIn && <option value="">{busy ? tx("Signing in…", "लॉग इन हो रहा है…", "లాగిన్ అవుతోంది…", "உள்நுழைகிறது…", "ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ…") : tx("Pick a demo person…", "डेमो व्यक्ति चुनें…", "డెమో వ్యక్తిని ఎంచుకోండి…", "டெமோ நபரைத் தேர்ந்தெடுங்கள்…", "ಡೆಮೊ ವ್ಯಕ್ತಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ…")}</option>}
        <optgroup label={tx("Citizens", "नागरिक", "పౌరులు", "குடிமக்கள்", "ನಾಗರಿಕರು")}>{citizens.map(option)}</optgroup>
        <optgroup label={tx("Staff", "कर्मचारी", "సిబ్బంది", "பணியாளர்", "ಸಿಬ್ಬಂದಿ")}>{staff.map(option)}</optgroup>
      </select>
      {error && (
        <span role="alert" className="max-w-[16rem] pr-2 text-[0.85rem] leading-tight font-semibold text-bad">
          {error}
        </span>
      )}
    </label>
  );
}

/** Who is logged in, with a Log out button. Nothing shows before logging in (except "Try as" when it is on). */
function Account() {
  const t = useT();
  const tx = useTx();
  const local = useLocal();
  const me = useMe();
  const router = useRouter();
  const status = useAuth((s) => s.status);
  const [busy, setBusy] = useState(false);
  if (status !== "in") return demoLoginOn ? <TryAs /> : null;
  return (
    <div className="flex max-w-full flex-wrap items-center gap-2 text-[0.9rem]">
      {demoLoginOn ? (
        <TryAs />
      ) : (
        <>
          <span className="whitespace-nowrap text-ink-soft">{t("signedInAs")}</span>
          <span className="font-bold whitespace-nowrap">{local(me)}</span>
        </>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await logOut();
          setBusy(false);
          router.push("/");
        }}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border-2 border-ink/40 bg-paper px-3 font-semibold hover:border-ink disabled:opacity-50"
      >
        <LogOut size={17} aria-hidden />
        {/* with "Try as" the top bar is full on laptop widths: the icon alone there (still named for screen readers) */}
        <span className={demoLoginOn ? "lg:max-xl:sr-only" : undefined}>{tx("Log out", "लॉग आउट", "లాగ్ అవుట్", "வெளியேறு", "ಲಾಗ್ ಔಟ್")}</span>
      </button>
    </div>
  );
}

/** Where this person's changes are kept: the shared database, or only this device while offline.
    Hidden when no shared database is set up. */
function SyncBadge() {
  const t = useT();
  const status = useSync((s) => s.status);
  if (status === "off") return null;
  const look = {
    live: ["bg-ok", "syncLive"],
    saving: ["bg-sun-2", "syncSaving"],
    connecting: ["bg-sun-2", "syncConnecting"],
    offline: ["bg-warn", "syncOffline"],
  } as const;
  const [dot, key] = look[status];
  return (
    // not a live region on purpose: it changes on every save, and reading each change aloud would be noise
    <span title={t(key)} className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-[0.9rem] text-ink-soft">
      <span aria-hidden className={cx("h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-ink/60", dot, status !== "live" && status !== "offline" && "motion-safe:animate-pulse")} />
      {/* the top bar is tight on laptop widths: the dot alone there, the words everywhere else
          ("Try as" takes more room, so the words wait for a wider screen) */}
      <span className={demoLoginOn ? "lg:max-2xl:sr-only" : "lg:max-xl:sr-only"}>{t(key)}</span>
    </span>
  );
}

export function SiteHeader() {
  const t = useT();
  const me = useMe();
  // Before the first measurement (the server's HTML): Tamil and Kannada menu words are long, so the full menu from 1440px; others from 1280px.
  const navLang = useStore((s) => s.lang);
  const longNav = navLang === "ta" || navLang === "kn";
  // After it: the full menu shows only when it really fits beside the logo and buttons. Its width depends on the
  // role (citizens have the most links), the language and the text size, so a fixed screen width cannot decide it.
  const navRef = useRef<HTMLElement>(null);
  const [fits, setFits] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const row = nav?.parentElement;
    const list = nav?.firstElementChild as HTMLElement | null | undefined;
    if (!nav || !row || !list) return;
    const [left, , right] = Array.from(row.children) as HTMLElement[];
    const measure = () => {
      const cs = getComputedStyle(row);
      const room = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const need = left.offsetWidth + list.offsetWidth + right.offsetWidth + 2 * (parseFloat(cs.columnGap) || 0);
      setFits(need <= room);
    };
    measure();
    const watch = new ResizeObserver(measure);
    for (const el of [row, left, right, list]) watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  // where the open menu starts: right under the header, whatever its height (it grows with larger text)
  const [menuTop, setMenuTop] = useState(73);
  const signedIn = useAuth((s) => s.status) === "in";
  const links = signedIn ? menus[me.role] : publicMenu;
  const waiting = useStore((s) => s.applications.filter((a) => a.status === "submitted" || a.status === "under-review").length);
  const count = (href: string) =>
    href === "/officer" && waiting > 0 ? (
      <span className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1.5 text-[0.75rem] font-bold text-ink-strong" aria-label={`${waiting} ${t("waitingCount")}`}>
        {waiting}
      </span>
    ) : null;

  // the menu panel is drawn into <body>, which only exists in the browser
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }
  // ☰ is needed while the full menu is hidden, and below 1024px for the language and text size controls
  const menuButtonHidden = fits === null ? (longNav ? "hd:hidden" : "xl:hidden") : fits ? "lg:hidden" : undefined;

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (open && headerRef.current) setMenuTop(Math.round(headerRef.current.getBoundingClientRect().bottom));
  }, [open]);

  return (
    <header ref={headerRef} className="sticky top-0 z-40 bg-sand/95 backdrop-blur">
      <div className="hidden border-b border-line/60 bg-sand-2/70 lg:block">
        <Container className="flex min-h-14 items-center justify-end">
          <Controls />
        </Container>
      </div>
      <Container className="flex min-h-[72px] items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Wordmark />
          {signedIn && <RoleBadge role={me.role} />}
        </div>
        {/* when it does not fit, the menu stays measurable but hidden (and out of reach) in a zero-size box */}
        <nav
          ref={navRef}
          aria-label="Main"
          className={
            fits === null
              ? longNav
                ? "max-hd:invisible max-hd:absolute max-hd:top-0 max-hd:left-0 max-hd:h-0 max-hd:w-0 max-hd:overflow-hidden"
                : "max-xl:invisible max-xl:absolute max-xl:top-0 max-xl:left-0 max-xl:h-0 max-xl:w-0 max-xl:overflow-hidden"
              : fits
                ? undefined
                : "invisible absolute top-0 left-0 h-0 w-0 overflow-hidden"
          }
        >
          {/* w-max: the list keeps its natural width inside the hidden box, so a new role or language is noticed and measured */}
          <ul className="flex w-max items-center gap-1 whitespace-nowrap">
            {links.map((n) => {
              const active = path === n.href || path.startsWith(n.href + "/");
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "relative isolate inline-flex min-h-11 items-center rounded-full px-4 text-[0.95rem] font-medium",
                      active ? "text-sun" : chipHover,
                    )}
                  >
                    {/* one dark highlight shared by all links: it slides to the page you open */}
                    {active && (
                      <motion.span
                        layoutId="nav-highlight"
                        aria-hidden
                        className="absolute inset-0 -z-10 rounded-full bg-ink"
                        transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    )}
                    {t(n.key)}
                    {count(n.href)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
        <AskButton />
        <button
          type="button"
          className={cx("inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-sand-2 cursor-pointer", menuButtonHidden)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
        </div>
      </Container>
      {/* drawn at the page top level: the header's blur would otherwise squeeze this fixed panel to 0px tall */}
      {inBrowser && createPortal(
        <AnimatePresence>
        {open && (
        <motion.div
          key="mobile-menu"
          id="mobile-menu"
          style={{ top: menuTop }}
          className={cx("fixed inset-x-0 bottom-0 z-40 overflow-y-auto bg-sand", menuButtonHidden)}
          // slides down a little and fades in; slides back up when closing
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <Container className="flex flex-col gap-6 py-6">
            <nav aria-label="Main mobile">
              <ul className={cx("flex flex-col gap-1", fits === null ? (longNav ? "hd:hidden" : "xl:hidden") : fits && "hidden")}>
                {links.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className={cx("flex min-h-14 items-center rounded-xl px-4 text-[1.2rem] font-medium", path === n.href || path.startsWith(n.href + "/") ? "bg-ink text-sun" : chipHover)}>
                      {t(n.key)}
                      {count(n.href)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <Controls />
          </Container>
        </motion.div>
        )}
        </AnimatePresence>,
        document.body,
      )}
    </header>
  );
}
