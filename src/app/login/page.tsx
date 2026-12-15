"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Button, Container, PageHeader, cx } from "@/components/ui";
import { KolamIcon } from "@/components/KolamIcon";
import { LiveField } from "@/components/LiveField";
import { useAuth } from "@/lib/access";
import { logIn } from "@/lib/sync";
import { useTx } from "@/lib/i18n";
import { demoLoginOn } from "@/lib/demo-accounts";

/** Only a page on this site; anything else goes to the dashboard. */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/login") ? n : "/");

export default function LoginPage() {
  const tx = useTx();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const status = useAuth((s) => s.status);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // already signed in (or just signed in): go on to the page they wanted
  useEffect(() => {
    if (status === "in") router.replace(next);
  }, [status, next, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError(tx("Enter your email and password.", "अपना ईमेल और पासवर्ड लिखें।", "మీ ఈమెయిల్, పాస్‌వర్డ్ ఇవ్వండి.", "உங்கள் மின்னஞ்சல், கடவுச்சொல்லை உள்ளிடுங்கள்.", "ನಿಮ್ಮ ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ."));
      return;
    }
    setBusy(true);
    setError("");
    const r = await logIn(email, password);
    setBusy(false);
    if (r.ok) return;
    setError(
      r.reason === "wrong"
        ? tx("That email and password do not match. Please check and try again.", "ईमेल और पासवर्ड मेल नहीं खाते। जाँचकर फिर कोशिश करें।", "ఈమెయిల్, పాస్‌వర్డ్ సరిపోలలేదు. సరిచూసి మళ్ళీ ప్రయత్నించండి.", "மின்னஞ்சலும் கடவுச்சொல்லும் பொருந்தவில்லை. சரிபார்த்து மீண்டும் முயலுங்கள்.", "ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.")
        : r.reason === "no-profile"
          ? tx("This account is not linked to anyone on CivicIntent.", "यह खाता CivicIntent पर किसी से जुड़ा नहीं है।", "ఈ ఖాతా CivicIntent లో ఎవరితోనూ అనుసంధానం కాలేదు.", "இந்தக் கணக்கு CivicIntent இல் யாருடனும் இணைக்கப்படவில்லை.", "ಈ ಖಾತೆ CivicIntent ನಲ್ಲಿ ಯಾರಿಗೂ ಜೋಡಣೆಯಾಗಿಲ್ಲ.")
          : r.reason === "setup"
            ? tx("Logging in is not set up on this copy of the site.", "साइट की इस कॉपी पर लॉग इन चालू नहीं है।", "ఈ సైట్ కాపీలో లాగిన్ ఏర్పాటు చేయలేదు.", "இந்தத் தளப் பிரதியில் உள்நுழைவு அமைக்கப்படவில்லை.", "ಸೈಟ್‌ನ ಈ ಪ್ರತಿಯಲ್ಲಿ ಲಾಗಿನ್ ಅನ್ನು ಹೊಂದಿಸಲಾಗಿಲ್ಲ.")
            : tx("Could not reach the server. Check your internet and try again.", "सर्वर से जुड़ नहीं सके। इंटरनेट जाँचकर फिर कोशिश करें।", "సర్వర్‌ను చేరలేకపోయాం. ఇంటర్నెట్ సరిచూసి మళ్ళీ ప్రయత్నించండి.", "சர்வரை அணுக முடியவில்லை. இணையத்தைச் சரிபார்த்து மீண்டும் முயலுங்கள்.", "ಸರ್ವರ್ ತಲುಪಲು ಆಗಲಿಲ್ಲ. ನಿಮ್ಮ ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."),
    );
  }

  const roles = [
    {
      kolam: "family" as const,
      name: tx("Citizen", "नागरिक", "పౌరులు", "குடிமக்கள்", "ನಾಗರಿಕರು"),
      what: tx(
        "Apply for services, pay bills, check schemes, report problems and keep your documents.",
        "सेवाओं के लिए आवेदन, बिल भुगतान, योजनाएँ, शिकायतें और अपने दस्तावेज़।",
        "సేవలకు దరఖాస్తు, బిల్లుల చెల్లింపు, పథకాలు, ఫిర్యాదులు, మీ పత్రాలు.",
        "சேவைகளுக்கு விண்ணப்பம், கட்டணம் செலுத்துதல், திட்டங்கள், புகார்கள், உங்கள் ஆவணங்கள்.",
        "ಸೇವೆಗಳಿಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ, ಬಿಲ್‌ಗಳನ್ನು ಪಾವತಿಸಿ, ಯೋಜನೆಗಳನ್ನು ನೋಡಿ, ಸಮಸ್ಯೆಗಳನ್ನು ತಿಳಿಸಿ ಮತ್ತು ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ.",
      ),
    },
    {
      kolam: "certificates" as const,
      name: tx("Officer", "अधिकारी", "అధికారి", "அலுவலர்", "ಅಧಿಕಾರಿ"),
      what: tx(
        "Review applications, approve or ask for a fix, and handle complaints.",
        "आवेदनों की जाँच, मंज़ूरी या सुधार माँगना, और शिकायतों पर काम।",
        "దరఖాస్తుల పరిశీలన, ఆమోదం లేదా సవరణ కోరడం, ఫిర్యాదుల పరిష్కారం.",
        "விண்ணப்பங்களைச் சரிபார்த்தல், ஒப்புதல் அல்லது திருத்தம் கேட்டல், புகார்களைக் கையாளுதல்.",
        "ಅರ್ಜಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಅನುಮೋದಿಸಿ ಅಥವಾ ತಿದ್ದುಪಡಿ ಕೇಳಿ, ಮತ್ತು ದೂರುಗಳನ್ನು ನಿರ್ವಹಿಸಿ.",
      ),
    },
    {
      kolam: "business" as const,
      name: tx("Admin", "एडमिन", "అడ్మిన్", "நிர்வாகி", "ನಿರ್ವಾಹಕ"),
      what: tx(
        "Watch every payment, complaint and step in the activity log.",
        "हर भुगतान, शिकायत और गतिविधि लॉग का हर कदम देखें।",
        "ప్రతి చెల్లింపు, ఫిర్యాదు, కార్యకలాపాల లాగ్‌లో ప్రతి అడుగు చూడండి.",
        "ஒவ்வொரு கட்டணம், புகார், செயல்பாட்டுப் பதிவின் ஒவ்வொரு படியையும் பாருங்கள்.",
        "ಪ್ರತಿ ಪಾವತಿ, ದೂರು ಮತ್ತು ಚಟುವಟಿಕೆ ಲಾಗ್‌ನ ಪ್ರತಿ ಹಂತವನ್ನು ನೋಡಿ.",
      ),
    },
  ];


  return (
    <>
      <PageHeader
        title={tx("Log in", "लॉग इन", "లాగిన్", "உள்நுழைவு", "ಲಾಗಿನ್")}
        lead={tx(
          "One login for everyone. After you log in you see only the pages for your role.",
          "सबके लिए एक लॉग इन। लॉग इन के बाद आपको सिर्फ़ अपनी भूमिका के पेज दिखेंगे।",
          "అందరికీ ఒకే లాగిన్. లాగిన్ అయ్యాక మీ పాత్రకు సంబంధించిన పేజీలే కనిపిస్తాయి.",
          "அனைவருக்கும் ஒரே உள்நுழைவு. உள்நுழைந்த பிறகு உங்கள் பங்குக்கான பக்கங்கள் மட்டுமே தெரியும்.",
          "ಎಲ್ಲರಿಗೂ ಒಂದೇ ಲಾಗಿನ್. ಲಾಗಿನ್ ಆದ ನಂತರ ನಿಮ್ಮ ಪಾತ್ರದ ಪುಟಗಳು ಮಾತ್ರ ಕಾಣುತ್ತವೆ.",
        )}
      />
      <Container className="grid grid-cols-1 gap-8 py-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:items-start">
        <form onSubmit={submit} noValidate className="chunk rounded-[var(--radius-card)] bg-paper p-5 sm:p-7" aria-describedby={error ? "login-error" : undefined}>
          <label className="block font-bold" htmlFor="login-email">
            {tx("Email", "ईमेल", "ఈమెయిల్", "மின்னஞ்சல்", "ಇಮೇಲ್")}
          </label>
          <LiveField icon="mail">
            <input id="login-email" type="email" autoComplete="username" inputMode="email" placeholder="name@civicintent.test" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} />
          </LiveField>

          <label className="mt-5 block font-bold" htmlFor="login-password">
            {tx("Password", "पासवर्ड", "పాస్‌వర్డ్", "கடவுச்சொல்", "ಪಾಸ್‌ವರ್ಡ್")}
          </label>
          <LiveField icon="lock">
            <input
              id="login-password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="!pr-14"
              aria-invalid={!!error}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-pressed={show}
              aria-label={show ? tx("Hide password", "पासवर्ड छिपाएँ", "పాస్‌వర్డ్ దాచండి", "கடவுச்சொல்லை மறை", "ಪಾಸ್‌ವರ್ಡ್ ಮರೆಮಾಡಿ") : tx("Show password", "पासवर्ड दिखाएँ", "పాస్‌వర్డ్ చూపండి", "கடவுச்சொல்லைக் காட்டு", "ಪಾಸ್‌ವರ್ಡ್ ತೋರಿಸಿ")}
              className="absolute top-1.5 right-1.5 grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-lg text-ink-soft hover:bg-sand-2 hover:text-ink"
            >
              {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
            </button>
          </LiveField>

          <p id="login-error" role="alert" className={cx("mt-4 rounded-xl bg-bad-bg p-3 font-semibold text-bad", !error && "hidden")}>
            {error}
          </p>

          <Button type="submit" disabled={busy} className="mt-6 w-full">
            <LogIn size={20} aria-hidden />
            {busy ? tx("Logging in…", "लॉग इन हो रहा है…", "లాగిన్ అవుతోంది…", "உள்நுழைகிறது…", "ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ…") : tx("Log in", "लॉग इन", "లాగిన్", "உள்நுழை", "ಲಾಗಿನ್ ಮಾಡಿ")}
          </Button>

          {demoLoginOn && (
            <p className="mt-6 border-t-2 border-dashed border-line pt-4 text-ink-soft">
              {tx(
                "Judging or just looking? Use “Try as” at the top of the page to step in as any demo person, no password needed.",
                "जाँच रहे हैं या बस देख रहे हैं? पेज के ऊपर “इस रूप में देखें” से बिना पासवर्ड किसी भी डेमो व्यक्ति के रूप में जाएँ।",
                "పరిశీలిస్తున్నారా లేదా చూస్తున్నారా? పేజీ పైన “ఇలా చూడండి” తో పాస్‌వర్డ్ లేకుండా ఏ డెమో వ్యక్తిగానైనా వెళ్ళండి.",
                "மதிப்பிடுகிறீர்களா அல்லது பார்க்கிறீர்களா? பக்கத்தின் மேலே “இவராகப் பாருங்கள்” மூலம் கடவுச்சொல் இல்லாமல் எந்த டெமோ நபராகவும் நுழையுங்கள்.",
                "ಮೌಲ್ಯಮಾಪನ ಮಾಡುತ್ತಿದ್ದೀರಾ ಅಥವಾ ಸುಮ್ಮನೆ ನೋಡುತ್ತಿದ್ದೀರಾ? ಪುಟದ ಮೇಲ್ಭಾಗದಲ್ಲಿರುವ “ಇವರಾಗಿ ನೋಡಿ” ಬಳಸಿ, ಪಾಸ್‌ವರ್ಡ್ ಇಲ್ಲದೆ ಯಾವುದೇ ಡೆಮೊ ವ್ಯಕ್ತಿಯಾಗಿ ಪ್ರವೇಶಿಸಿ.",
              )}
            </p>
          )}
        </form>

        <section aria-labelledby="who">
          <h2 id="who" className="text-[1.5rem]">
            {tx("Who logs in here", "यहाँ कौन लॉग इन करता है", "ఇక్కడ ఎవరు లాగిన్ అవుతారు", "இங்கே யார் உள்நுழைவார்கள்", "ಇಲ್ಲಿ ಯಾರು ಲಾಗಿನ್ ಆಗುತ್ತಾರೆ")}
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {roles.map((r) => (
              <li key={r.name} className="flex items-start gap-4 rounded-[var(--radius-card)] border-2 border-line bg-sand-2/60 p-4">
                <KolamIcon name={r.kolam} size={42} />
                <span>
                  <span className="block text-[1.15rem] font-semibold">{r.name}</span>
                  <span className="block text-ink-soft">{r.what}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  );
}
