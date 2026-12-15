"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, Card, Container, EmptyState, Field, Notice, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { fmtDate, useLocal, useT, useTx } from "@/lib/i18n";

export default function OfficerPage() {
  const t = useT();
  const tx = useTx();
  const local = useLocal();
  const me = useMe();
  const apps = useStore((s) => s.applications);
  const people = useStore((s) => s.people);
  const decide = useStore((s) => s.decide);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);

  if (me.role === "citizen")
    return (
      <Container className="py-16">
        <Notice tone="warn">
          {tx(
            "This page is for officers. Switch to Anita Nair (officer) from the top bar to review applications.",
            "यह पेज अधिकारियों के लिए है। आवेदनों की समीक्षा के लिए ऊपर की पट्टी से Anita Nair (officer) चुनें।",
            "ఈ పేజీ అధికారుల కోసం. దరఖాస్తులను పరిశీలించడానికి పై పట్టీలో Anita Nair (officer)ను ఎంచుకోండి.",
            "இந்தப் பக்கம் அலுவலர்களுக்கானது. விண்ணப்பங்களைப் பரிசீலிக்க மேல் பட்டியில் Anita Nair (officer) என்பதைத் தேர்ந்தெடுங்கள்.",
            "ಈ ಪುಟ ಅಧಿಕಾರಿಗಳಿಗಾಗಿ. ಅರ್ಜಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಮೇಲಿನ ಪಟ್ಟಿಯಿಂದ Anita Nair (officer) ಆಯ್ಕೆಮಾಡಿ.",
          )}
        </Notice>
      </Container>
    );

  const canDecide = me.role === "officer";
  const queue = apps.filter((a) => a.status === "submitted" || a.status === "under-review").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const done = apps.filter((a) => a.history.some((h) => h.by === me.name && ["approved", "rejected", "needs-fix"].includes(h.status)));

  return (
    <>
      <PageHeader title={t("officer")} lead={tx(`${queue.length} applications waiting. Oldest first.`, `${queue.length} आवेदन प्रतीक्षा में। सबसे पुराने पहले।`, `${queue.length} దరఖాస్తులు వేచి ఉన్నాయి. పాతవి ముందు.`, `${queue.length} விண்ணப்பங்கள் காத்திருக்கின்றன. பழையவை முதலில்.`, `${queue.length} ಅರ್ಜಿಗಳು ಕಾಯುತ್ತಿವೆ. ಹಳೆಯವು ಮೊದಲು.`)} />
      <Container className="py-10">
        {!canDecide && (
          <div className="mb-6">
            <Notice>
              {tx(
                "You are viewing the queue as an admin. Only officers can approve, send back or reject, so the decision buttons are hidden.",
                "आप यह सूची एडमिन के रूप में देख रहे हैं। केवल अधिकारी स्वीकृत, वापस या अस्वीकार कर सकते हैं, इसलिए निर्णय वाले बटन छिपे हैं।",
                "మీరు ఈ జాబితాను అడ్మిన్‌గా చూస్తున్నారు. అధికారులు మాత్రమే ఆమోదించగలరు, తిరిగి పంపగలరు లేదా తిరస్కరించగలరు, అందుకే నిర్ణయ బటన్లు దాచబడ్డాయి.",
                "நீங்கள் இந்தப் பட்டியலை நிர்வாகியாகப் பார்க்கிறீர்கள். அலுவலர்கள் மட்டுமே அங்கீகரிக்கவோ, திருப்பி அனுப்பவோ, நிராகரிக்கவோ முடியும், அதனால் முடிவு பொத்தான்கள் மறைக்கப்பட்டுள்ளன.",
                "ನೀವು ಈ ಸರದಿಯನ್ನು ನಿರ್ವಾಹಕರಾಗಿ ನೋಡುತ್ತಿದ್ದೀರಿ. ಅಧಿಕಾರಿಗಳು ಮಾತ್ರ ಅನುಮೋದಿಸಬಹುದು, ಹಿಂದಕ್ಕೆ ಕಳುಹಿಸಬಹುದು ಅಥವಾ ತಿರಸ್ಕರಿಸಬಹುದು, ಆದ್ದರಿಂದ ನಿರ್ಧಾರದ ಬಟನ್‌ಗಳನ್ನು ಮರೆಮಾಡಲಾಗಿದೆ.",
              )}
            </Notice>
          </div>
        )}
        {queue.length === 0 ? (
          <EmptyState title={tx("The queue is empty", "सूची खाली है", "జాబితా ఖాళీగా ఉంది", "பட்டியல் காலியாக உள்ளது", "ಸರದಿ ಖಾಲಿಯಾಗಿದೆ")}>
            {tx(
              "New applications will appear here as citizens submit them.",
              "नागरिक जैसे ही आवेदन भेजेंगे, वे यहाँ दिखेंगे।",
              "పౌరులు దరఖాస్తులు పంపగానే అవి ఇక్కడ కనిపిస్తాయి.",
              "குடிமக்கள் விண்ணப்பங்களை அனுப்பியதும் அவை இங்கே தோன்றும்.",
              "ನಾಗರಿಕರು ಅರ್ಜಿ ಸಲ್ಲಿಸಿದಂತೆ ಹೊಸ ಅರ್ಜಿಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
            )}
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-4">
            {/* a decided application slides out, and the cards below glide up into its place */}
            <AnimatePresence initial={false} mode="popLayout">
            {queue.map((a) => {
              const svc = serviceBySlug(a.serviceSlug)!;
              const who = people.find((p) => p.id === a.applicantId)!;
              return (
                <motion.li
                  key={a.id}
                  layout
                  exit={{ opacity: 0, x: 24, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <Card data-review={a.id}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <Link href={`/applications/${a.id}`} className="text-[1.2rem] font-medium underline-offset-4 hover:underline">
                          {local(svc)}
                        </Link>
                        <p className="text-[0.92rem] text-ink-soft">
                          {local(who)}, {who.town} · <span className="num">{a.id}</span> · {fmtDate(a.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                    {canDecide && (
                    <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                      <Field id={`r-${a.id}`} label={tx("Reason (needed to send back or reject)", "कारण (वापस भेजने या अस्वीकार करने के लिए ज़रूरी)", "కారణం (తిరిగి పంపడానికి లేదా తిరస్కరించడానికి అవసరం)", "காரணம் (திருப்பி அனுப்ப அல்லது நிராகரிக்கத் தேவை)", "ಕಾರಣ (ಹಿಂದಕ್ಕೆ ಕಳುಹಿಸಲು ಅಥವಾ ತಿರಸ್ಕರಿಸಲು ಅಗತ್ಯ)")}>
                        <input id={`r-${a.id}`} className={inputCls} value={remarks[a.id] ?? ""} onChange={(e) => setRemarks({ ...remarks, [a.id]: e.target.value })} />
                      </Field>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ["approved", tx("Approve", "स्वीकृत करें", "ఆమోదించండి", "அங்கீகரி", "ಅನುಮೋದಿಸಿ"), "primary"],
                            ["needs-fix", tx("Send back", "वापस भेजें", "తిరిగి పంపండి", "திருப்பி அனுப்பு", "ಹಿಂದಕ್ಕೆ ಕಳುಹಿಸಿ"), "secondary"],
                            ["rejected", tx("Reject", "अस्वीकार करें", "తిరస్కరించండి", "நிராகரி", "ತಿರಸ್ಕರಿಸಿ"), "danger"],
                          ] as const
                        ).map(([d, label, v]) => (
                          <Button
                            key={d}
                            variant={v}
                            data-decision={d}
                            onClick={() => {
                              const r = decide(a.id, d, remarks[a.id]);
                              setMsg({ id: a.id, ok: r.ok, text: r.ok ? `${label}: done` : r.reason });
                            }}
                          >
                            {label}
                          </Button>
                        ))}
                      </div>
                    </div>
                    )}
                    {msg?.id === a.id && !msg.ok && (
                      <div className="mt-3">
                        <Notice tone="bad">{msg.text}</Notice>
                      </div>
                    )}
                  </Card>
                </motion.li>
              );
            })}
            </AnimatePresence>
          </ul>
        )}
        {done.length > 0 && (
          <>
            <h2 className="mt-12 text-[1.4rem]">{tx("Decided by you", "आपके निर्णय", "మీరు నిర్ణయించినవి", "நீங்கள் முடிவு செய்தவை", "ನೀವು ನಿರ್ಧರಿಸಿದವು")}</h2>
            <ul className="mt-4 flex flex-col gap-2">
              <AnimatePresence initial={false}>
              {done.map((a) => (
                <motion.li
                  key={a.id}
                  layout
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                  className="flex items-center justify-between gap-3 rounded-xl bg-paper px-4 py-3"
                >
                  <span>
                    {local(serviceBySlug(a.serviceSlug)!)} · <span className="num text-ink-soft">{a.id}</span>
                  </span>
                  <StatusBadge status={a.status} />
                </motion.li>
              ))}
              </AnimatePresence>
            </ul>
          </>
        )}
      </Container>
    </>
  );
}
