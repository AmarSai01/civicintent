import { useStore } from "./store";
import type { Lang, Localized } from "./types";

/* Kannada is a draft translation — have a native speaker review it before the final demo. */
const dict = {
  skip: { en: "Skip to main content", hi: "मुख्य सामग्री पर जाएँ", te: "ముఖ్య విషయానికి వెళ్ళండి", ta: "முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்", kn: "ಮುಖ್ಯ ವಿಷಯಕ್ಕೆ ಹೋಗಿ" },
  home: { en: "Home", hi: "होम", te: "హోమ్", ta: "முகப்பு", kn: "ಮುಖಪುಟ" },
  services: { en: "Services", hi: "सेवाएँ", te: "సేవలు", ta: "சேவைகள்", kn: "ಸೇವೆಗಳು" },
  applications: { en: "My applications", hi: "मेरे आवेदन", te: "నా దరఖాస్తులు", ta: "என் விண்ணப்பங்கள்", kn: "ನನ್ನ ಅರ್ಜಿಗಳು" },
  bills: { en: "Bills", hi: "बिल", te: "బిల్లులు", ta: "கட்டணங்கள்", kn: "ಬಿಲ್‌ಗಳು" },
  schemes: { en: "Schemes", hi: "योजनाएँ", te: "పథకాలు", ta: "திட்டங்கள்", kn: "ಯೋಜನೆಗಳು" },
  complaints: { en: "Complaints", hi: "शिकायतें", te: "ఫిర్యాదులు", ta: "புகார்கள்", kn: "ದೂರುಗಳು" },
  documents: { en: "Document locker", hi: "दस्तावेज़ लॉकर", te: "పత్రాల లాకర్", ta: "ஆவணப் பெட்டகம்", kn: "ದಾಖಲೆ ಲಾಕರ್" },
  officer: { en: "Review queue", hi: "समीक्षा सूची", te: "పరిశీలన జాబితా", ta: "பரிசீலனைப் பட்டியல்", kn: "ಪರಿಶೀಲನಾ ಸರದಿ" },
  activity: { en: "Activity", hi: "गतिविधि", te: "కార్యకలాపాలు", ta: "செயல்பாடுகள்", kn: "ಚಟುವಟಿಕೆ" },
  navPayments: { en: "Payments", hi: "भुगतान", te: "చెల్లింపులు", ta: "பணம் செலுத்துதல்", kn: "ಪಾವತಿಗಳು" },
  navAbout: { en: "About", hi: "परिचय", te: "గురించి", ta: "பற்றி", kn: "ಬಗ್ಗೆ" },
  navHelp: { en: "Help", hi: "सहायता", te: "సహాయం", ta: "உதவி", kn: "ಸಹಾಯ" },
  howItWorks: { en: "How it works", hi: "यह कैसे काम करता है", te: "ఇది ఎలా పనిచేస్తుంది", ta: "இது எப்படி வேலை செய்கிறது", kn: "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ" },
  ask: { en: "Ask", hi: "पूछें", te: "అడగండి", ta: "கேளுங்கள்", kn: "ಕೇಳಿ" },
  askTitle: { en: "What do you need done?", hi: "आपको क्या काम करवाना है?", te: "మీకు ఏ పని కావాలి?", ta: "உங்களுக்கு என்ன வேலை ஆக வேண்டும்?", kn: "ನಿಮಗೆ ಯಾವ ಕೆಲಸ ಆಗಬೇಕು?" },
  close: { en: "Close", hi: "बंद करें", te: "మూసివేయండి", ta: "மூடு", kn: "ಮುಚ್ಚಿ" },
  roleAdmin: { en: "Admin", hi: "एडमिन", te: "అడ్మిన్", ta: "நிர்வாகி", kn: "ನಿರ್ವಾಹಕ" },
  roleOfficer: { en: "Officer", hi: "अधिकारी", te: "అధికారి", ta: "அலுவலர்", kn: "ಅಧಿಕಾರಿ" },
  waitingCount: { en: "waiting", hi: "प्रतीक्षा में", te: "వేచి ఉన్నాయి", ta: "காத்திருக்கின்றன", kn: "ಕಾಯುತ್ತಿವೆ" },
  engine: { en: "How it works", hi: "यह कैसे काम करता है", te: "ఇది ఎలా పనిచేస్తుంది", ta: "இது எப்படிச் செயல்படுகிறது", kn: "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ" },
  textSize: { en: "Text size", hi: "अक्षर आकार", te: "అక్షర పరిమాణం", ta: "எழுத்து அளவு", kn: "ಅಕ್ಷರದ ಗಾತ್ರ" },
  textSmaller: { en: "Smaller text", hi: "छोटे अक्षर", te: "చిన్న అక్షరాలు", ta: "சிறிய எழுத்து", kn: "ಚಿಕ್ಕ ಅಕ್ಷರ" },
  textNormal: { en: "Normal text", hi: "सामान्य अक्षर", te: "సాధారణ అక్షరాలు", ta: "இயல்பான எழுத்து", kn: "ಸಾಮಾನ್ಯ ಅಕ್ಷರ" },
  textLarger: { en: "Larger text", hi: "बड़े अक्षर", te: "పెద్ద అక్షరాలు", ta: "பெரிய எழுத்து", kn: "ದೊಡ್ಡ ಅಕ್ಷರ" },
  language: { en: "Language", hi: "भाषा", te: "భాష", ta: "மொழி", kn: "ಭಾಷೆ" },
  signedInAs: { en: "Signed in as", hi: "लॉग इन", te: "లాగిన్ అయినవారు", ta: "உள்நுழைந்தவர்", kn: "ಲಾಗಿನ್ ಆದವರು" },
  syncLive: { en: "Saved to cloud", hi: "क्लाउड में सहेजा गया", te: "క్లౌడ్‌లో సేవ్ అయింది", ta: "கிளவுடில் சேமிக்கப்பட்டது", kn: "ಕ್ಲೌಡ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ" },
  syncSaving: { en: "Saving…", hi: "सहेजा जा रहा है…", te: "సేవ్ అవుతోంది…", ta: "சேமிக்கப்படுகிறது…", kn: "ಉಳಿಸಲಾಗುತ್ತಿದೆ…" },
  syncConnecting: { en: "Connecting…", hi: "जुड़ रहा है…", te: "కనెక్ట్ అవుతోంది…", ta: "இணைக்கப்படுகிறது…", kn: "ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ…" },
  syncOffline: { en: "Offline · saved on this device", hi: "ऑफ़लाइन · इस डिवाइस पर सहेजा गया", te: "ఆఫ్‌లైన్ · ఈ పరికరంలో సేవ్ అయింది", ta: "இணைப்பு இல்லை · இந்தச் சாதனத்தில் சேமிக்கப்பட்டது", kn: "ಆಫ್‌ಲೈನ್ · ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ" },
  intentLabel: { en: "What do you need done?", hi: "आपको क्या काम करवाना है?", te: "మీకు ఏ పని కావాలి?", ta: "உங்களுக்கு என்ன வேலை ஆக வேண்டும்?", kn: "ನಿಮಗೆ ಯಾವ ಕೆಲಸ ಆಗಬೇಕು?" },
  intentPlaceholder: {
    // short, so it fits beside the Speak and Do it buttons; the longer requests are the example chips below
    en: "e.g. Pay my water bill",
    hi: "जैसे: पानी का बिल भरो",
    te: "ఉదా: నీటి బిల్లు కట్టు",
    ta: "எ.கா: தண்ணீர் கட்டணம் கட்டு",
    kn: "ಉದಾ: ನೀರಿನ ಬಿಲ್ ಪಾವತಿಸು",
  },
  doIt: { en: "Do it for me", hi: "मेरे लिए करो", te: "నా కోసం చేయండి", ta: "எனக்காகச் செய்", kn: "ನನಗಾಗಿ ಮಾಡಿ" },
  speak: { en: "Speak", hi: "बोलें", te: "మాట్లాడండి", ta: "பேசுங்கள்", kn: "ಮಾತನಾಡಿ" },
  listening: { en: "Listening… tap to stop", hi: "सुन रहा है… रोकने के लिए दबाएँ", te: "వింటోంది… ఆపడానికి నొక్కండి", ta: "கேட்கிறது… நிறுத்த அழுத்துங்கள்", kn: "ಆಲಿಸುತ್ತಿದೆ… ನಿಲ್ಲಿಸಲು ಒತ್ತಿ" },
  listeningShort: { en: "Stop", hi: "रोकें", te: "ఆపండి", ta: "நிறுத்து", kn: "ನಿಲ್ಲಿಸಿ" },
  speakNow: { en: "Listening… speak now", hi: "सुन रहा है… अब बोलिए", te: "వింటోంది… ఇప్పుడు మాట్లాడండి", ta: "கேட்கிறது… இப்போது பேசுங்கள்", kn: "ಆಲಿಸುತ್ತಿದೆ… ಈಗ ಮಾತನಾಡಿ" },
  voiceNoSpeech: {
    en: "Didn't catch that. Tap Speak and try again, or type your request.",
    hi: "सुनाई नहीं दिया। बोलें दबाकर फिर कोशिश करें, या अपना अनुरोध लिखें।",
    te: "వినిపించలేదు. మాట్లాడండి నొక్కి మళ్లీ ప్రయత్నించండి, లేదా మీ అభ్యర్థనను టైప్ చేయండి.",
    ta: "கேட்கவில்லை. பேசுங்கள் என்பதை அழுத்தி மீண்டும் முயலுங்கள், அல்லது உங்கள் கோரிக்கையைத் தட்டச்சு செய்யுங்கள்.",
    kn: "ಕೇಳಿಸಲಿಲ್ಲ. ಮಾತನಾಡಿ ಒತ್ತಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಟೈಪ್ ಮಾಡಿ.",
  },
  voiceDenied: {
    en: "The microphone is blocked. Allow it from the icon in the address bar, or type your request.",
    hi: "माइक्रोफ़ोन बंद है। पता बार के आइकन से अनुमति दें, या अपना अनुरोध लिखें।",
    te: "మైక్రోఫోన్ అనుమతి లేదు. అడ్రస్ బార్‌లోని ఐకాన్ నుండి అనుమతించండి, లేదా మీ అభ్యర్థనను టైప్ చేయండి.",
    ta: "மைக்ரோஃபோன் தடுக்கப்பட்டுள்ளது. முகவரிப் பட்டியில் உள்ள ஐகானில் அனுமதியுங்கள், அல்லது உங்கள் கோரிக்கையைத் தட்டச்சு செய்யுங்கள்.",
    kn: "ಮೈಕ್ರೋಫೋನ್ ತಡೆಹಿಡಿಯಲಾಗಿದೆ. ವಿಳಾಸ ಪಟ್ಟಿಯ ಐಕಾನ್‌ನಿಂದ ಅನುಮತಿ ನೀಡಿ, ಅಥವಾ ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಟೈಪ್ ಮಾಡಿ.",
  },
  voiceFailed: {
    en: "Voice input didn't work this time. Please type your request.",
    hi: "इस बार आवाज़ से इनपुट नहीं हो सका। कृपया अपना अनुरोध लिखें।",
    te: "ఈసారి వాయిస్ ఇన్‌పుట్ పని చేయలేదు. దయచేసి మీ అభ్యర్థనను టైప్ చేయండి.",
    ta: "இந்த முறை குரல் உள்ளீடு வேலை செய்யவில்லை. உங்கள் கோரிக்கையைத் தட்டச்சு செய்யுங்கள்.",
    kn: "ಈ ಬಾರಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಕೆಲಸ ಮಾಡಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಟೈಪ್ ಮಾಡಿ.",
  },
  voiceUnsupported: {
    en: "This browser can't take voice input. Please type your request, or use Chrome or Edge.",
    hi: "यह ब्राउज़र आवाज़ इनपुट नहीं ले सकता। कृपया लिखें, या Chrome या Edge इस्तेमाल करें।",
    te: "ఈ బ్రౌజర్ వాయిస్ ఇన్‌పుట్ తీసుకోదు. దయచేసి టైప్ చేయండి, లేదా Chrome లేదా Edge వాడండి.",
    ta: "இந்த உலாவி குரல் உள்ளீட்டை ஏற்காது. தட்டச்சு செய்யுங்கள், அல்லது Chrome அல்லது Edge பயன்படுத்துங்கள்.",
    kn: "ಈ ಬ್ರೌಸರ್ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ತೆಗೆದುಕೊಳ್ಳುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ, ಅಥವಾ Chrome ಅಥವಾ Edge ಬಳಸಿ.",
  },
  apply: { en: "Apply now", hi: "अभी आवेदन करें", te: "ఇప్పుడే దరఖాస్తు చేయండి", ta: "இப்போதே விண்ணப்பிக்கவும்", kn: "ಈಗಲೇ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ" },
  fee: { en: "Fee", hi: "शुल्क", te: "ఫీజు", ta: "கட்டணம்", kn: "ಶುಲ್ಕ" },
  free: { en: "Free", hi: "निःशुल्क", te: "ఉచితం", ta: "இலவசம்", kn: "ಉಚಿತ" },
  days: { en: "days", hi: "दिन", te: "రోజులు", ta: "நாட்கள்", kn: "ದಿನಗಳು" },
  documentsNeeded: { en: "Documents needed", hi: "ज़रूरी दस्तावेज़", te: "అవసరమైన పత్రాలు", ta: "தேவையான ஆவணங்கள்", kn: "ಬೇಕಾದ ದಾಖಲೆಗಳು" },
  pay: { en: "Pay", hi: "भुगतान करें", te: "చెల్లించండి", ta: "செலுத்து", kn: "ಪಾವತಿಸಿ" },
  paid: { en: "Paid", hi: "भुगतान हो गया", te: "చెల్లించబడింది", ta: "செலுத்தப்பட்டது", kn: "ಪಾವತಿಸಲಾಗಿದೆ" },
  due: { en: "Due", hi: "अंतिम तिथि", te: "గడువు", ta: "கடைசி நாள்", kn: "ಕೊನೆಯ ದಿನಾಂಕ" },
  status: { en: "Status", hi: "स्थिति", te: "స్థితి", ta: "நிலை", kn: "ಸ್ಥಿತಿ" },
  back: { en: "Back", hi: "वापस", te: "వెనుకకు", ta: "பின் செல்", kn: "ಹಿಂದೆ" },
  next: { en: "Continue", hi: "आगे बढ़ें", te: "కొనసాగించండి", ta: "தொடரவும்", kn: "ಮುಂದುವರಿಸಿ" },
  submit: { en: "Submit application", hi: "आवेदन जमा करें", te: "దరఖాస్తు సమర్పించండి", ta: "விண்ணப்பத்தைச் சமர்ப்பிக்கவும்", kn: "ಅರ್ಜಿ ಸಲ್ಲಿಸಿ" },
  heroBadge: { en: "4 offices · 1 walk · 0 queues", hi: "4 दफ़्तर · 1 रास्ता · 0 कतार", te: "4 కార్యాలయాలు · 1 దారి · 0 క్యూలు", ta: "4 அலுவலகங்கள் · 1 வழி · 0 வரிசைகள்", kn: "4 ಕಚೇರಿಗಳು · 1 ನಡಿಗೆ · 0 ಸರದಿಗಳು" },
  heroTitle: { en: "Every office. One walk.", hi: "हर दफ़्तर। एक रास्ता।", te: "ప్రతి కార్యాలయం. ఒకే దారి.", ta: "ஒவ்வொரு அலுவலகமும். ஒரே வழி.", kn: "ಪ್ರತಿ ಕಚೇರಿ. ಒಂದೇ ನಡಿಗೆ." },
  kolamHint: {
    en: "Each service has its own kolam. Point at one and its line redraws.",
    hi: "हर सेवा का अपना कोलम है। उस पर जाएँ, रेखा फिर से बनती है।",
    te: "ప్రతి సేవకు దాని సొంత ముగ్గు ఉంది. దానిపై చూపితే గీత మళ్ళీ గీయబడుతుంది.",
    ta: "ஒவ்வொரு சேவைக்கும் அதன் சொந்தக் கோலம் உண்டு. அதன் மேல் சுட்டினால் கோடு மீண்டும் வரையப்படும்.",
    kn: "ಪ್ರತಿ ಸೇವೆಗೂ ತನ್ನದೇ ರಂಗೋಲಿ ಇದೆ. ಅದರ ಮೇಲೆ ತೋರಿಸಿದರೆ ಅದರ ಗೆರೆ ಮತ್ತೆ ಮೂಡುತ್ತದೆ.",
  },
  heroLead: {
    en: "Revenue office, water board, transport, municipality. Say what you need, and CivicIntent walks the shortest path between all of them for you: it fills the form, attaches your documents and pays the fee, with your approval.",
    hi: "राजस्व, जल बोर्ड, परिवहन, नगरपालिका। बस बताइए आपको क्या चाहिए। CivicIntent सही सेवा खोलता है, आपकी प्रोफ़ाइल से फ़ॉर्म भरता है, सहेजे गए दस्तावेज़ लगाता है और फीस भरता है, असली पेजों पर, एक-एक कदम, आपकी मंज़ूरी से।",
    te: "రెవెన్యూ కార్యాలయం, నీటి బోర్డు, రవాణా, మున్సిపాలిటీ. మీకు ఏమి కావాలో చెప్పండి. CivicIntent సరైన సేవను తెరుస్తుంది, ఫారం నింపుతుంది, మీ పత్రాలను జతచేస్తుంది, మీ అనుమతితో ఫీజు చెల్లిస్తుంది.",
    ta: "வருவாய் அலுவலகம், குடிநீர் வாரியம், போக்குவரத்து, நகராட்சி. உங்களுக்கு என்ன வேண்டும் என்று சொல்லுங்கள். CivicIntent சரியான சேவையைத் திறந்து, படிவத்தை நிரப்பி, உங்கள் ஆவணங்களை இணைத்து, உங்கள் ஒப்புதலுடன் கட்டணத்தைச் செலுத்தும்.",
    kn: "ಕಂದಾಯ ಕಚೇರಿ, ಜಲ ಮಂಡಳಿ, ಸಾರಿಗೆ, ನಗರಸಭೆ. ನಿಮಗೆ ಏನು ಬೇಕು ಎಂದು ಹೇಳಿ, CivicIntent ಅವೆಲ್ಲವುಗಳ ನಡುವೆ ಅತಿ ಚಿಕ್ಕ ದಾರಿಯಲ್ಲಿ ನಿಮಗಾಗಿ ಸಾಗುತ್ತದೆ: ಅರ್ಜಿ ನಮೂನೆ ತುಂಬುತ್ತದೆ, ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಲಗತ್ತಿಸುತ್ತದೆ ಮತ್ತು ನಿಮ್ಮ ಅನುಮತಿಯೊಂದಿಗೆ ಶುಲ್ಕ ಪಾವತಿಸುತ್ತದೆ.",
  },
  billElectricity: { en: "Electricity bill", hi: "बिजली का बिल", te: "కరెంటు బిల్లు", ta: "மின் கட்டணம்", kn: "ವಿದ್ಯುತ್ ಬಿಲ್" },
  billWater: { en: "Water bill", hi: "पानी का बिल", te: "నీటి బిల్లు", ta: "குடிநீர் கட்டணம்", kn: "ನೀರಿನ ಬಿಲ್" },
  billTax: { en: "Property tax", hi: "संपत्ति कर", te: "ఆస్తి పన్ను", ta: "சொத்து வரி", kn: "ಆಸ್ತಿ ತೆರಿಗೆ" },
  namaste: { en: "Namaste", hi: "नमस्ते", te: "నమస్తే", ta: "வணக்கம்", kn: "ನಮಸ್ಕಾರ" },
  waiting: { en: "Waiting for you", hi: "आपके लिए बाकी काम", te: "మీ కోసం పెండింగ్‌లో ఉన్నవి", ta: "உங்களுக்காகக் காத்திருப்பவை", kn: "ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿರುವವು" },
  allCaughtUp: { en: "Nothing pending. You are all caught up.", hi: "कुछ भी बाकी नहीं है।", te: "ఏదీ పెండింగ్‌లో లేదు.", ta: "நிலுவையில் எதுவும் இல்லை.", kn: "ಬಾಕಿ ಏನೂ ಇಲ್ಲ. ಎಲ್ಲವೂ ಮುಗಿದಿದೆ." },
  needsFix: { en: "needs a fix", hi: "में सुधार ज़रूरी", te: "· సవరణ అవసరం", ta: "· திருத்தம் தேவை", kn: "· ತಿದ್ದುಪಡಿ ಬೇಕು" },
  browseTitle: { en: "Or browse services by life event", hi: "या ज़िंदगी के मौके के हिसाब से सेवाएँ देखें", te: "లేదా జీవిత సందర్భం ప్రకారం సేవలు చూడండి", ta: "அல்லது வாழ்க்கை நிகழ்வின்படி சேவைகளைப் பாருங்கள்", kn: "ಅಥವಾ ಜೀವನದ ಘಟನೆಯ ಪ್ರಕಾರ ಸೇವೆಗಳನ್ನು ನೋಡಿ" },
  allServices: { en: "All services", hi: "सभी सेवाएँ", te: "అన్ని సేవలు", ta: "அனைத்துச் சேவைகளும்", kn: "ಎಲ್ಲಾ ಸೇವೆಗಳು" },
  schemeCta: { en: "Check which welfare schemes you can get", hi: "देखें आपको कौन सी कल्याण योजनाएँ मिल सकती हैं", te: "మీకు ఏ సంక్షేమ పథకాలు వస్తాయో చూడండి", ta: "உங்களுக்கு எந்த நலத்திட்டங்கள் கிடைக்கும் என்று பாருங்கள்", kn: "ನಿಮಗೆ ಯಾವ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳು ಸಿಗುತ್ತವೆ ಎಂದು ನೋಡಿ" },
  checkEligibility: { en: "Check eligibility", hi: "पात्रता जाँचें", te: "అర్హత తనిఖీ చేయండి", ta: "தகுதியைச் சரிபார்க்கவும்", kn: "ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ" },
  howTitle: { en: "How CivicIntent does a task for you", hi: "CivicIntent आपका काम कैसे करता है", te: "CivicIntent మీ పనిని ఎలా చేస్తుంది", ta: "CivicIntent உங்கள் வேலையை எப்படிச் செய்கிறது", kn: "CivicIntent ನಿಮಗಾಗಿ ಕೆಲಸವನ್ನು ಹೇಗೆ ಮಾಡುತ್ತದೆ" },
  how1t: { en: "You ask", hi: "आप कहते हैं", te: "మీరు అడుగుతారు", ta: "நீங்கள் கேட்கிறீர்கள்", kn: "ನೀವು ಕೇಳುತ್ತೀರಿ" },
  how1b: {
    en: "Type or speak your goal in English, Hindi, Telugu, Tamil or Kannada. No need to know which department or menu.",
    hi: "अपना काम हिंदी, English, तेलुगु, तमिल या कन्नड़ में लिखें या बोलें। विभाग या मेन्यू जानने की ज़रूरत नहीं।",
    te: "మీ పనిని తెలుగు, హిందీ, తమిళం, కన్నడ లేదా ఇంగ్లీషులో టైప్ చేయండి లేదా చెప్పండి. ఏ శాఖ, ఏ మెనూ అని తెలియాల్సిన అవసరం లేదు.",
    ta: "உங்கள் வேலையைத் தமிழ், தெலுங்கு, இந்தி, கன்னடம் அல்லது ஆங்கிலத்தில் தட்டச்சு செய்யுங்கள் அல்லது சொல்லுங்கள். எந்தத் துறை, எந்த மெனு என்று தெரிய வேண்டியதில்லை.",
    kn: "ನಿಮ್ಮ ಕೆಲಸವನ್ನು ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ, ತೆಲುಗು ಅಥವಾ ತಮಿಳಿನಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಹೇಳಿ. ಯಾವ ಇಲಾಖೆ, ಯಾವ ಮೆನು ಎಂದು ತಿಳಿಯುವ ಅಗತ್ಯವಿಲ್ಲ.",
  },
  how2t: { en: "It plans the shortest route", hi: "यह सबसे छोटा रास्ता बनाता है", te: "అది అతి చిన్న దారిని ప్లాన్ చేస్తుంది", ta: "அது மிகக் குறுகிய வழியைத் திட்டமிடுகிறது", kn: "ಅದು ಅತಿ ಚಿಕ್ಕ ದಾರಿಯನ್ನು ಯೋಜಿಸುತ್ತದೆ" },
  how2b: {
    en: "CivicIntent finds the fewest valid steps through the portal and checks you are allowed to do each one.",
    hi: "CivicIntent पोर्टल में सबसे कम सही कदम ढूँढता है और जाँचता है कि हर कदम की आपको अनुमति है।",
    te: "CivicIntent పోర్టల్‌లో అతి తక్కువ సరైన అడుగులను కనుగొని, ప్రతి అడుగుకు మీకు అనుమతి ఉందో లేదో తనిఖీ చేస్తుంది.",
    ta: "CivicIntent தளத்தில் மிகக் குறைந்த சரியான படிகளைக் கண்டறிந்து, ஒவ்வொரு படிக்கும் உங்களுக்கு அனுமதி உள்ளதா என்று சரிபார்க்கிறது.",
    kn: "CivicIntent ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅತಿ ಕಡಿಮೆ ಸರಿಯಾದ ಹಂತಗಳನ್ನು ಕಂಡುಹಿಡಿದು, ಪ್ರತಿ ಹಂತಕ್ಕೂ ನಿಮಗೆ ಅನುಮತಿ ಇದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸುತ್ತದೆ.",
  },
  how3t: { en: "You approve", hi: "आप मंज़ूरी देते हैं", te: "మీరు అనుమతిస్తారు", ta: "நீங்கள் ஒப்புதல் தருகிறீர்கள்", kn: "ನೀವು ಅನುಮೋದಿಸುತ್ತೀರಿ" },
  how3b: {
    en: "You see every step before anything happens. Payments always wait for your yes.",
    hi: "कुछ भी होने से पहले आप हर कदम देखते हैं। भुगतान हमेशा आपकी हाँ का इंतज़ार करता है।",
    te: "ఏదైనా జరిగే ముందు ప్రతి అడుగును మీరు చూస్తారు. చెల్లింపులు ఎప్పుడూ మీ అనుమతి కోసం ఆగుతాయి.",
    ta: "எதுவும் நடப்பதற்கு முன் ஒவ்வொரு படியையும் நீங்கள் பார்க்கிறீர்கள். பணம் செலுத்துதல் எப்போதும் உங்கள் ஒப்புதலுக்காகக் காத்திருக்கும்.",
    kn: "ಏನಾದರೂ ನಡೆಯುವ ಮೊದಲೇ ನೀವು ಪ್ರತಿ ಹಂತವನ್ನು ನೋಡುತ್ತೀರಿ. ಪಾವತಿಗಳು ಯಾವಾಗಲೂ ನಿಮ್ಮ ಒಪ್ಪಿಗೆಗಾಗಿ ಕಾಯುತ್ತವೆ.",
  },
  how4t: { en: "It does it, and keeps a record", hi: "यह काम करता है और रिकॉर्ड रखता है", te: "అది పని చేసి, రికార్డు ఉంచుతుంది", ta: "அது வேலையைச் செய்து, பதிவு வைக்கிறது", kn: "ಅದು ಕೆಲಸ ಮಾಡಿ, ದಾಖಲು ಇಡುತ್ತದೆ" },
  how4b: {
    en: "Pages open and forms fill in front of you. Every step is checked and saved to your activity log.",
    hi: "पेज खुलते हैं और फ़ॉर्म आपके सामने भरते हैं। हर कदम जाँचा जाता है और गतिविधि में सहेजा जाता है।",
    te: "పేజీలు తెరుచుకుంటాయి, ఫారాలు మీ కళ్ళ ముందే నిండుతాయి. ప్రతి అడుగు తనిఖీ చేసి మీ కార్యకలాపాల్లో భద్రపరచబడుతుంది.",
    ta: "பக்கங்கள் திறக்கின்றன, படிவங்கள் உங்கள் கண் முன்னே நிரம்புகின்றன. ஒவ்வொரு படியும் சரிபார்க்கப்பட்டு உங்கள் செயல்பாட்டுப் பதிவில் சேமிக்கப்படுகிறது.",
    kn: "ಪುಟಗಳು ತೆರೆಯುತ್ತವೆ, ಅರ್ಜಿ ನಮೂನೆಗಳು ನಿಮ್ಮ ಕಣ್ಣೆದುರೇ ತುಂಬುತ್ತವೆ. ಪ್ರತಿ ಹಂತವನ್ನು ಪರಿಶೀಲಿಸಿ ನಿಮ್ಮ ಚಟುವಟಿಕೆ ಲಾಗ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತದೆ.",
  },
  compareTitle: { en: "Compare schemes", hi: "योजनाओं की तुलना", te: "పథకాల పోలిక", ta: "திட்டங்களை ஒப்பிடுக", kn: "ಯೋಜನೆಗಳನ್ನು ಹೋಲಿಸಿ" },
  compareLead: { en: "Pick up to 3. See them side by side, with whether you can get each one and why.", hi: "3 तक चुनें। साथ-साथ देखें, और जानें कि आपको कौन सी मिल सकती है और क्यों।", te: "3 వరకు ఎంచుకోండి. పక్కపక్కనే చూడండి, మీకు ఏది వస్తుందో, ఎందుకో తెలుసుకోండి.", ta: "3 வரை தேர்ந்தெடுக்கவும். அருகருகே பாருங்கள், எது உங்களுக்குக் கிடைக்கும், ஏன் என்று அறியுங்கள்.", kn: "3 ರವರೆಗೆ ಆಯ್ಕೆಮಾಡಿ. ಅವುಗಳನ್ನು ಪಕ್ಕಪಕ್ಕದಲ್ಲಿ ನೋಡಿ, ಪ್ರತಿಯೊಂದೂ ನಿಮಗೆ ಸಿಗುತ್ತದೆಯೇ ಮತ್ತು ಯಾಕೆ ಎಂಬುದರೊಂದಿಗೆ." },
  paymentsTitle: { en: "Payment history", hi: "भुगतान इतिहास", te: "చెల్లింపుల చరిత్ర", ta: "பணம் செலுத்திய வரலாறு", kn: "ಪಾವತಿ ಇತಿಹಾಸ" },
  paymentsLead: { en: "Every payment, including the ones that didn't go through, with the reason in plain words.", hi: "हर भुगतान, जो नहीं हुए वे भी, आसान शब्दों में कारण के साथ।", te: "ప్రతి చెల్లింపు, జరగనివి కూడా, సులభమైన మాటల్లో కారణంతో.", ta: "ஒவ்வொரு பணம் செலுத்துதலும், நடக்காதவை உட்பட, எளிய சொற்களில் காரணத்துடன்.", kn: "ಪ್ರತಿ ಪಾವತಿ, ಯಶಸ್ವಿಯಾಗದವುಗಳೂ ಸೇರಿ, ಸರಳ ಪದಗಳಲ್ಲಿ ಕಾರಣದೊಂದಿಗೆ." },
  reportTitle: { en: "Monthly report", hi: "मासिक रिपोर्ट", te: "నెలవారీ నివేదిక", ta: "மாதாந்திர அறிக்கை", kn: "ಮಾಸಿಕ ವರದಿ" },
  reportLead: { en: "Everything you paid and applied for in one month. Download it as PDF to print, or CSV for a spreadsheet.", hi: "एक महीने में आपने जो भरा और जिसके लिए आवेदन किया, सब एक जगह। PDF या CSV में डाउनलोड करें।", te: "ఒక నెలలో మీరు చెల్లించినవి, దరఖాస్తు చేసినవి అన్నీ. PDF లేదా CSV గా డౌన్‌లోడ్ చేయండి.", ta: "ஒரு மாதத்தில் நீங்கள் செலுத்தியவை, விண்ணப்பித்தவை அனைத்தும். PDF அல்லது CSV ஆகப் பதிவிறக்கவும்.", kn: "ಒಂದು ತಿಂಗಳಲ್ಲಿ ನೀವು ಪಾವತಿಸಿದ್ದು ಮತ್ತು ಅರ್ಜಿ ಸಲ್ಲಿಸಿದ್ದು ಎಲ್ಲವೂ. ಮುದ್ರಿಸಲು PDF ಆಗಿ, ಅಥವಾ ಸ್ಪ್ರೆಡ್‌ಶೀಟ್‌ಗಾಗಿ CSV ಆಗಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ." },
  englishOnlyNote: {
    en: "",
    hi: "योजना के नियम अभी अंग्रेज़ी में दिखाए गए हैं।",
    te: "పథక నియమాలు ప్రస్తుతం ఇంగ్లీషులో చూపబడ్డాయి.",
    ta: "திட்ட விதிகள் தற்போது ஆங்கிலத்தில் காட்டப்பட்டுள்ளன.",
    kn: "ಯೋಜನೆಯ ನಿಯಮಗಳನ್ನು ಸದ್ಯಕ್ಕೆ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ತೋರಿಸಲಾಗಿದೆ.",
  },
} satisfies Record<string, Record<Lang, string>>;

export type DictKey = keyof typeof dict;

/** Pick the current language from a Localized value, falling back to English. */
export function pick(x: Localized, lang: Lang): string {
  return x[lang] ?? x.en;
}

/** Inline words for one page: tx("Paid", "भुगतान हुआ", "చెల్లించబడింది", "செலுத்தப்பட்டது", "ಪಾವತಿಸಲಾಗಿದೆ"). */
export function useTx() {
  const lang = useStore((s) => s.lang);
  return (en: string, hi: string, te: string, ta: string, kn: string) => pick({ en, hi, te, ta, kn }, lang);
}

export function useT() {
  const lang = useStore((s) => s.lang);
  return (k: DictKey) => dict[k][lang];
}

/** People names are translated here (by id) so saved demo data does not need migrating. */
const personNames: Record<string, Partial<Record<Lang, string>>> = {
  "u-meera": { te: "మీరా శర్మ", ta: "மீரா சர்மா", kn: "ಮೀರಾ ಶರ್ಮಾ" },
  "u-ravi-s": { te: "రవి కుమార్", ta: "ரவி குமார்", kn: "ರವಿ ಕುಮಾರ್" },
  "u-ravi-l": { te: "రవి కుమార్", ta: "ரவி குமார்", kn: "ರವಿ ಕುಮಾರ್" },
  "u-officer": { te: "అనితా నాయర్", ta: "அனிதா நாயர்", kn: "ಅನಿತಾ ನಾಯರ್" },
  "u-admin": { te: "కిరణ్ జోషి", ta: "கிரண் ஜோஷி", kn: "ಕಿರಣ್ ಜೋಶಿ" },
};

type Named = { name: string; nameHi: string; nameTe?: string; nameTa?: string; nameKn?: string; id?: string };

/** Name of a person, service, scheme or life event in the current language (English fallback). */
export function useLocal() {
  const lang = useStore((s) => s.lang);
  return <T extends Named>(x: T) => {
    if (lang === "hi") return x.nameHi;
    if (lang === "te") return x.nameTe ?? (x.id && personNames[x.id]?.te) ?? x.name;
    if (lang === "ta") return x.nameTa ?? (x.id && personNames[x.id]?.ta) ?? x.name;
    if (lang === "kn") return x.nameKn ?? (x.id && personNames[x.id]?.kn) ?? x.name;
    return x.name;
  };
}

/** Telugu, Tamil and Kannada form labels, by field key (Hindi lives on the field itself). */
const fieldTeTa: Record<string, { te: string; ta: string; kn: string }> = {
  fullName: { te: "పూర్తి పేరు", ta: "முழுப் பெயர்", kn: "ಪೂರ್ಣ ಹೆಸರು" },
  fatherName: { te: "తండ్రి లేదా భర్త పేరు", ta: "தந்தை அல்லது கணவர் பெயர்", kn: "ತಂದೆ ಅಥವಾ ಗಂಡನ ಹೆಸರು" },
  fatherNameOnly: { te: "తండ్రి పేరు", ta: "தந்தை பெயர்", kn: "ತಂದೆಯ ಹೆಸರು" },
  motherName: { te: "తల్లి పేరు", ta: "தாய் பெயர்", kn: "ತಾಯಿಯ ಹೆಸರು" },
  dob: { te: "పుట్టిన తేదీ", ta: "பிறந்த தேதி", kn: "ಹುಟ್ಟಿದ ದಿನಾಂಕ" },
  address: { te: "చిరునామా", ta: "முகவரி", kn: "ವಿಳಾಸ" },
  town: { te: "పట్టణం లేదా గ్రామం", ta: "நகரம் அல்லது கிராமம்", kn: "ಪಟ್ಟಣ ಅಥವಾ ಗ್ರಾಮ" },
  purpose: { te: "ఉద్దేశ్యం", ta: "நோக்கம்", kn: "ಉದ್ದೇಶ" },
  occupation: { te: "వృత్తి", ta: "தொழில்", kn: "ಉದ್ಯೋಗ" },
  annualIncome: { te: "కుటుంబ వార్షిక ఆదాయం (₹)", ta: "குடும்ப ஆண்டு வருமானம் (₹)", kn: "ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ (₹)" },
  yearsLiving: { te: "ఈ చిరునామాలో ఎన్ని సంవత్సరాలు", ta: "இந்த முகவரியில் எத்தனை ஆண்டுகள்", kn: "ಈ ವಿಳಾಸದಲ್ಲಿ ಎಷ್ಟು ವರ್ಷಗಳು" },
  childName: { te: "బిడ్డ పేరు", ta: "குழந்தையின் பெயர்", kn: "ಮಗುವಿನ ಹೆಸರು" },
  childDob: { te: "బిడ్డ పుట్టిన తేదీ", ta: "குழந்தையின் பிறந்த தேதி", kn: "ಮಗುವಿನ ಹುಟ್ಟಿದ ದಿನಾಂಕ" },
  placeOfBirth: { te: "పుట్టిన స్థలం", ta: "பிறந்த இடம்", kn: "ಹುಟ್ಟಿದ ಸ್ಥಳ" },
  connectionType: { te: "కనెక్షన్ రకం", ta: "இணைப்பு வகை", kn: "ಸಂಪರ್ಕದ ವಿಧ" },
  businessName: { te: "వ్యాపారం పేరు", ta: "வணிகத்தின் பெயர்", kn: "ವ್ಯಾಪಾರದ ಹೆಸರು" },
  businessType: { te: "వ్యాపార రకం", ta: "வணிக வகை", kn: "ವ್ಯಾಪಾರದ ವಿಧ" },
  surveyNo: { te: "సర్వే లేదా ప్లాట్ నంబర్", ta: "சர்வே அல்லது மனை எண்", kn: "ಸರ್ವೆ ಅಥವಾ ನಿವೇಶನ ಸಂಖ್ಯೆ" },
  landAcres: { te: "విస్తీర్ణం (ఎకరాలు)", ta: "பரப்பளவு (ஏக்கர்)", kn: "ವಿಸ್ತೀರ್ಣ (ಎಕರೆ)" },
  vehicleClass: { te: "వాహన రకం", ta: "வாகன வகை", kn: "ವಾಹನದ ವಿಧ" },
  change: { te: "ఏమి మార్చాలి", ta: "எதை மாற்ற வேண்டும்", kn: "ಏನನ್ನು ಬದಲಾಯಿಸಬೇಕು" },
  details: { te: "మార్పు వివరాలు", ta: "மாற்றத்தின் விவரங்கள்", kn: "ಬದಲಾವಣೆಯ ವಿವರಗಳು" },
};

/** Form field label in the current language. Falls back to English for any field without a translation. */
export function fieldLabel(f: { key?: string; label: string; labelHi: string }, lang: Lang) {
  if (lang === "hi") return f.labelHi;
  if (lang === "en" || !f.key) return f.label;
  const k = f.key === "fatherName" && f.label === "Father's name" ? "fatherNameOnly" : f.key;
  return fieldTeTa[k]?.[lang] ?? f.label;
}

export const statusLabel: Record<string, Localized> = {
  draft: { en: "Draft", hi: "मसौदा", te: "ముసాయిదా", ta: "வரைவு", kn: "ಕರಡು" },
  submitted: { en: "Submitted", hi: "जमा किया गया", te: "సమర్పించబడింది", ta: "சமர்ப்பிக்கப்பட்டது", kn: "ಸಲ್ಲಿಸಲಾಗಿದೆ" },
  "under-review": { en: "Under review", hi: "समीक्षा में", te: "పరిశీలనలో ఉంది", ta: "பரிசீலனையில்", kn: "ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ" },
  "needs-fix": { en: "Needs a fix", hi: "सुधार ज़रूरी", te: "సవరణ అవసరం", ta: "திருத்தம் தேவை", kn: "ತಿದ್ದುಪಡಿ ಬೇಕು" },
  approved: { en: "Approved", hi: "स्वीकृत", te: "ఆమోదించబడింది", ta: "அங்கீகரிக்கப்பட்டது", kn: "ಅನುಮೋದಿಸಲಾಗಿದೆ" },
  rejected: { en: "Rejected", hi: "अस्वीकृत", te: "తిరస్కరించబడింది", ta: "நிராகரிக்கப்பட்டது", kn: "ತಿರಸ್ಕರಿಸಲಾಗಿದೆ" },
};

/** Speech-recognition locale for each site language. */
export const speechLang: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", te: "te-IN", ta: "ta-IN", kn: "kn-IN" };

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Result of one logged step, in plain words. */
export const outcomeWords: Record<"ok" | "denied" | "failed" | "retried" | "asked", Localized> = {
  ok: { en: "Done", hi: "पूरा", te: "పూర్తి", ta: "முடிந்தது", kn: "ಮುಗಿದಿದೆ" },
  denied: { en: "Blocked", hi: "रोका गया", te: "ఆపబడింది", ta: "தடுக்கப்பட்டது", kn: "ತಡೆಯಲಾಗಿದೆ" },
  failed: { en: "Failed", hi: "विफल", te: "విఫలమైంది", ta: "தோல்வி", kn: "ವಿಫಲ" },
  retried: { en: "Retried", hi: "दोबारा कोशिश", te: "మళ్లీ ప్రయత్నించింది", ta: "மீண்டும் முயன்றது", kn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿತು" },
  asked: { en: "Asked", hi: "पूछा गया", te: "అడిగింది", ta: "கேட்கப்பட்டது", kn: "ಕೇಳಲಾಗಿದೆ" },
};

/** Plain words for the engine's action names, so people read "Paid the fee", not "payFee". */
export const actionWords: Record<string, Localized> = {
  understood: { en: "Understood the request", hi: "अनुरोध समझा", te: "అభ్యర్థనను అర్థం చేసుకుంది", ta: "கோரிக்கையைப் புரிந்துகொண்டது", kn: "ವಿನಂತಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಂಡಿತು" },
  askClarification: { en: "Asked which one was meant", hi: "पूछा कि कौन सा मतलब था", te: "ఏది అని అడిగింది", ta: "எது என்று கேட்டது", kn: "ಯಾವುದು ಎಂದು ಕೇಳಿತು" },
  clarified: { en: "Got an answer", hi: "जवाब मिला", te: "సమాధానం వచ్చింది", ta: "பதில் கிடைத்தது", kn: "ಉತ್ತರ ಸಿಕ್ಕಿತು" },
  planned: { en: "Planned the steps", hi: "कदम तय किए", te: "అడుగులు ప్లాన్ చేసింది", ta: "படிகளைத் திட்டமிட்டது", kn: "ಹಂತಗಳನ್ನು ಯೋಜಿಸಿತು" },
  navigate: { en: "Opened pages", hi: "पेज खोले", te: "పేజీలు తెరిచింది", ta: "பக்கங்களைத் திறந்தது", kn: "ಪುಟಗಳನ್ನು ತೆರೆಯಿತು" },
  startApplication: { en: "Started an application", hi: "आवेदन शुरू किया", te: "దరఖాస్తు ప్రారంభించింది", ta: "விண்ணப்பத்தைத் தொடங்கியது", kn: "ಅರ್ಜಿಯನ್ನು ಪ್ರಾರಂಭಿಸಿತು" },
  fillDetails: { en: "Filled the form", hi: "फ़ॉर्म भरा", te: "ఫారం నింపింది", ta: "படிவத்தை நிரப்பியது", kn: "ಅರ್ಜಿ ನಮೂನೆಯನ್ನು ತುಂಬಿತು" },
  autofillFromProfile: { en: "Filled the form from profile", hi: "प्रोफ़ाइल से फ़ॉर्म भरा", te: "ప్రొఫైల్ నుండి ఫారం నింపింది", ta: "சுயவிவரத்திலிருந்து படிவத்தை நிரப்பியது", kn: "ಪ್ರೊಫೈಲ್‌ನಿಂದ ಅರ್ಜಿ ನಮೂನೆಯನ್ನು ತುಂಬಿತು" },
  attachDocuments: { en: "Attached documents", hi: "दस्तावेज़ जोड़े", te: "పత్రాలు జతచేసింది", ta: "ஆவணங்களை இணைத்தது", kn: "ದಾಖಲೆಗಳನ್ನು ಲಗತ್ತಿಸಿತು" },
  attachDocument: { en: "Attached a document", hi: "एक दस्तावेज़ जोड़ा", te: "ఒక పత్రం జతచేసింది", ta: "ஒரு ஆவணத்தை இணைத்தது", kn: "ಒಂದು ದಾಖಲೆಯನ್ನು ಲಗತ್ತಿಸಿತು" },
  uploadDocument: { en: "Uploaded a document", hi: "एक दस्तावेज़ अपलोड किया", te: "ఒక పత్రం అప్‌లోడ్ చేసింది", ta: "ஒரு ஆவணத்தைப் பதிவேற்றியது", kn: "ಒಂದು ದಾಖಲೆಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿತು" },
  reviewApplication: { en: "Checked the application", hi: "आवेदन जाँचा", te: "దరఖాస్తును తనిఖీ చేసింది", ta: "விண்ணப்பத்தைச் சரிபார்த்தது", kn: "ಅರ್ಜಿಯನ್ನು ಪರಿಶೀಲಿಸಿತು" },
  payFee: { en: "Paid the fee", hi: "फीस भरी", te: "ఫీజు చెల్లించింది", ta: "கட்டணம் செலுத்தியது", kn: "ಶುಲ್ಕ ಪಾವತಿಸಿತು" },
  submitApplication: { en: "Submitted an application", hi: "आवेदन जमा किया", te: "దరఖాస్తు సమర్పించింది", ta: "விண்ணப்பத்தைச் சமர்ப்பித்தது", kn: "ಅರ್ಜಿಯನ್ನು ಸಲ್ಲಿಸಿತು" },
  payBill: { en: "Paid a bill", hi: "बिल भरा", te: "బిల్లు కట్టింది", ta: "பில் செலுத்தியது", kn: "ಬಿಲ್ ಪಾವತಿಸಿತು" },
  readRemark: { en: "Read the officer's note", hi: "अधिकारी की टिप्पणी पढ़ी", te: "అధికారి గమనిక చదివింది", ta: "அலுவலரின் குறிப்பைப் படித்தது", kn: "ಅಧಿಕಾರಿಯ ಟಿಪ್ಪಣಿ ಓದಿತು" },
  replaceDocument: { en: "Replaced a document", hi: "दस्तावेज़ बदला", te: "పత్రాన్ని మార్చింది", ta: "ஆவணத்தை மாற்றியது", kn: "ದಾಖಲೆಯನ್ನು ಬದಲಿಸಿತು" },
  resubmit: { en: "Resubmitted an application", hi: "आवेदन दोबारा जमा किया", te: "దరఖాస్తును మళ్లీ సమర్పించింది", ta: "விண்ணப்பத்தை மீண்டும் சமர்ப்பித்தது", kn: "ಅರ್ಜಿಯನ್ನು ಮತ್ತೆ ಸಲ್ಲಿಸಿತು" },
  checkSchemes: { en: "Checked schemes", hi: "योजनाएँ जाँचीं", te: "పథకాలు తనిఖీ చేసింది", ta: "திட்டங்களைச் சரிபார்த்தது", kn: "ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿತು" },
  fileComplaint: { en: "Filed a complaint", hi: "शिकायत दर्ज की", te: "ఫిర్యాదు నమోదు చేసింది", ta: "புகார் பதிவு செய்தது", kn: "ದೂರು ದಾಖಲಿಸಿತು" },
  updateComplaint: { en: "Updated a complaint", hi: "शिकायत अपडेट की", te: "ఫిర్యాదును అప్‌డేట్ చేసింది", ta: "புகாரைப் புதுப்பித்தது", kn: "ದೂರನ್ನು ನವೀಕರಿಸಿತು" },
  decideApplication: { en: "Decided on an application", hi: "आवेदन पर निर्णय लिया", te: "దరఖాస్తుపై నిర్ణయం తీసుకుంది", ta: "விண்ணப்பத்தின் மீது முடிவு எடுத்தது", kn: "ಅರ್ಜಿಯ ಮೇಲೆ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಂಡಿತು" },
  showPage: { en: "Opened a page", hi: "एक पेज खोला", te: "ఒక పేజీ తెరిచింది", ta: "ஒரு பக்கத்தைத் திறந்தது", kn: "ಒಂದು ಪುಟ ತೆರೆಯಿತು" },
  runComplete: { en: "Finished the task", hi: "काम पूरा किया", te: "పని పూర్తి చేసింది", ta: "பணியை முடித்தது", kn: "ಕೆಲಸ ಮುಗಿಸಿತು" },
};
