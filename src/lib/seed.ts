import type { Application, Bill, Complaint, Localized, Payment, Person, Scheme, Service, ServiceField, StoredDocument } from "./types";

/* Everything here is fictional: people, places, departments, schemes and numbers. */

export const people: Person[] = [
  {
    id: "u-meera",
    role: "citizen",
    name: "Meera Sharma",
    nameHi: "मीरा शर्मा",
    fatherName: "Gopal Sharma",
    dob: "1959-03-14",
    gender: "female",
    phoneMasked: "+91 ••••• ••214",
    address: "12 Neem Lane, Ward 4",
    town: "Shivapur",
    occupation: "homemaker",
    annualIncome: 96000,
    landAcres: 0,
    citizenId: "CID-4471-2093",
  },
  {
    id: "u-ravi-s",
    role: "citizen",
    name: "Ravi Kumar",
    nameHi: "रवि कुमार",
    fatherName: "Mohan Kumar",
    dob: "1986-07-02",
    gender: "male",
    phoneMasked: "+91 ••••• ••608",
    address: "Plot 7, Mill Road",
    town: "Shivapur",
    occupation: "farmer",
    annualIncome: 142000,
    landAcres: 2,
    citizenId: "CID-8820-1157",
  },
  {
    id: "u-ravi-l",
    role: "citizen",
    name: "Ravi Kumar",
    nameHi: "रवि कुमार",
    fatherName: "Suresh Kumar",
    dob: "1994-11-20",
    gender: "male",
    phoneMasked: "+91 ••••• ••931",
    address: "Flat 3B, Lake View Colony",
    town: "Lakepur",
    occupation: "salaried",
    annualIncome: 540000,
    landAcres: 0,
    citizenId: "CID-3305-7741",
  },
  {
    id: "u-officer",
    role: "officer",
    name: "Anita Nair",
    nameHi: "अनीता नायर",
    occupation: "officer",
    town: "Shivapur",
  },
  {
    id: "u-admin",
    role: "admin",
    name: "Kiran Joshi",
    nameHi: "किरण जोशी",
    occupation: "admin",
  },
];

const f = (
  key: string,
  label: string,
  labelHi: string,
  type: ServiceField["type"] = "text",
  extra: Partial<ServiceField> = {},
): ServiceField => ({ key, label, labelHi, type, required: true, ...extra });

const nameField = f("fullName", "Full name", "पूरा नाम", "text", { profileKey: "name" });
const fatherField = f("fatherName", "Father's or husband's name", "पिता या पति का नाम", "text", { profileKey: "fatherName" });
const dobField = f("dob", "Date of birth", "जन्म तिथि", "date", { profileKey: "dob" });
const addressField = f("address", "Address", "पता", "textarea", { profileKey: "address" });
const townField = f("town", "Town or village", "शहर या गाँव", "text", { profileKey: "town" });
const purposeField = (options: string[]) =>
  f("purpose", "Purpose", "उद्देश्य", "select", { options });

export const services: Service[] = [
  {
    slug: "income-certificate",
    name: "Income certificate",
    nameHi: "आय प्रमाण पत्र",
    department: "Revenue Department",
    lifeEvent: "certificates",
    summary: "Official proof of your family's yearly income, used for scholarships, pensions and fee waivers.",
    fee: 30,
    days: 7,
    fields: [
      nameField,
      fatherField,
      dobField,
      addressField,
      townField,
      f("occupation", "Occupation", "व्यवसाय", "select", {
        profileKey: "occupation",
        options: ["farmer", "salaried", "self-employed", "retired", "student", "homemaker"],
      }),
      f("annualIncome", "Yearly family income (₹)", "वार्षिक पारिवारिक आय (₹)", "number", { profileKey: "annualIncome" }),
      purposeField(["Scholarship", "Pension", "Fee waiver", "Loan", "Other"]),
    ],
    docs: ["identity", "address", "income", "photo"],
    keywords: ["income", "aay", "आय", "salary proof", "earning"],
  },
  {
    slug: "residence-certificate",
    name: "Residence certificate",
    nameHi: "निवास प्रमाण पत्र",
    department: "Revenue Department",
    lifeEvent: "certificates",
    summary: "Proof that you live in this district, needed for admissions, jobs and local quotas.",
    fee: 30,
    days: 7,
    fields: [nameField, fatherField, dobField, addressField, townField,
      f("yearsLiving", "Years living at this address", "इस पते पर कितने वर्ष", "number"),
      purposeField(["Admission", "Job", "Bank", "Other"])],
    docs: ["identity", "address", "photo"],
    keywords: ["residence", "domicile", "niwas", "निवास", "address proof"],
  },
  {
    slug: "birth-certificate",
    name: "Birth certificate",
    nameHi: "जन्म प्रमाण पत्र",
    department: "Civil Registration Office",
    lifeEvent: "family",
    summary: "Register a birth and get the certificate needed for school, passport and every ID later.",
    fee: 20,
    days: 5,
    fields: [
      f("childName", "Child's name", "बच्चे का नाम"),
      f("childDob", "Child's date of birth", "बच्चे की जन्म तिथि", "date"),
      f("placeOfBirth", "Place of birth", "जन्म स्थान"),
      f("motherName", "Mother's name", "माता का नाम"),
      f("fatherName", "Father's name", "पिता का नाम"),
      addressField,
    ],
    docs: ["identity", "birth"],
    keywords: ["birth", "janm", "जन्म", "baby", "child", "newborn"],
  },
  {
    slug: "senior-citizen-card",
    name: "Senior citizen card",
    nameHi: "वरिष्ठ नागरिक कार्ड",
    department: "Social Welfare Department",
    lifeEvent: "senior-welfare",
    summary: "Card for people aged 60 and above: priority queues, travel concessions and health desk access.",
    fee: 0,
    days: 10,
    fields: [nameField, fatherField, dobField, addressField, townField],
    docs: ["identity", "photo"],
    keywords: ["senior", "old age", "elderly", "वरिष्ठ", "budhapa"],
  },
  {
    slug: "water-connection",
    name: "New water connection",
    nameHi: "नया पानी कनेक्शन",
    department: "Water Supply Board",
    lifeEvent: "home-utilities",
    summary: "Apply for a household tap connection. A field visit is booked automatically.",
    fee: 500,
    days: 15,
    fields: [nameField, addressField, townField,
      f("connectionType", "Connection type", "कनेक्शन प्रकार", "select", { options: ["Household", "Shop", "Other"] })],
    docs: ["identity", "address"],
    keywords: ["water", "tap", "pani", "पानी", "nal", "connection"],
  },
  {
    slug: "trade-licence",
    name: "Trade licence",
    nameHi: "व्यापार लाइसेंस",
    department: "Municipal Office",
    lifeEvent: "business",
    summary: "Licence to run a shop or small business from a fixed address.",
    fee: 1500,
    days: 12,
    fields: [nameField, f("businessName", "Business name", "व्यवसाय का नाम"),
      f("businessType", "Type of business", "व्यवसाय का प्रकार", "select", { options: ["Grocery", "Tailoring", "Food stall", "Repair shop", "Other"] }),
      addressField, townField],
    docs: ["identity", "address", "photo"],
    keywords: ["shop", "business", "trade", "licence", "license", "dukan", "दुकान"],
  },
  {
    slug: "land-record-copy",
    name: "Land record copy",
    nameHi: "भूमि अभिलेख प्रति",
    department: "Land Records Office",
    lifeEvent: "land-farming",
    summary: "Certified copy of your land ownership record for loans, sales or scheme applications.",
    fee: 50,
    days: 3,
    fields: [nameField, f("surveyNo", "Survey or plot number", "सर्वे या प्लॉट संख्या"), townField,
      f("landAcres", "Area (acres)", "क्षेत्रफल (एकड़)", "number", { profileKey: "landAcres" })],
    docs: ["identity", "land"],
    keywords: ["land", "zameen", "ज़मीन", "khasra", "plot", "record"],
  },
  {
    slug: "learner-permit",
    name: "Learner driving permit",
    nameHi: "लर्नर ड्राइविंग परमिट",
    department: "Transport Office",
    lifeEvent: "transport",
    summary: "First step to a driving licence. Book the online rules test after applying.",
    fee: 200,
    days: 2,
    fields: [nameField, dobField, addressField,
      f("vehicleClass", "Vehicle class", "वाहन वर्ग", "select", { options: ["Two-wheeler", "Car", "Both"] })],
    docs: ["identity", "address", "photo"],
    keywords: ["driving", "licence", "learner", "bike", "car", "gaadi"],
  },
  {
    slug: "ration-card-update",
    name: "Ration card update",
    nameHi: "राशन कार्ड अपडेट",
    department: "Food & Civil Supplies",
    lifeEvent: "family",
    summary: "Add or remove a family member, or change the address on your ration card.",
    fee: 0,
    days: 10,
    fields: [nameField, f("change", "What to change", "क्या बदलना है", "select", { options: ["Add member", "Remove member", "Change address"] }),
      f("details", "Details of the change", "बदलाव का विवरण", "textarea")],
    docs: ["identity", "address"],
    keywords: ["ration", "राशन", "food card", "family member"],
  },
];

export const documents: StoredDocument[] = [
  { id: "d-m-id", ownerId: "u-meera", kind: "identity", title: "Citizen ID card", fileName: "citizen-id.pdf", uploadedOn: "2026-02-11", quality: "good" },
  { id: "d-m-addr", ownerId: "u-meera", kind: "address", title: "Electricity bill (Oct 2026)", fileName: "electricity-oct.pdf", uploadedOn: "2026-10-28", quality: "good" },
  { id: "d-m-photo-old", ownerId: "u-meera", kind: "photo", title: "Photo (2019)", fileName: "photo-2019.jpg", uploadedOn: "2019-06-02", quality: "unclear" },
  { id: "d-m-photo", ownerId: "u-meera", kind: "photo", title: "Passport photo (2026)", fileName: "photo-2026.jpg", uploadedOn: "2026-11-20", quality: "good" },
  { id: "d-m-income", ownerId: "u-meera", kind: "income", title: "Pension slip (Nov 2026)", fileName: "pension-nov.pdf", uploadedOn: "2026-11-05", quality: "good" },
  { id: "d-rs-id", ownerId: "u-ravi-s", kind: "identity", title: "Citizen ID card", fileName: "citizen-id.pdf", uploadedOn: "2025-08-19", quality: "good" },
  { id: "d-rs-land", ownerId: "u-ravi-s", kind: "land", title: "Land record extract", fileName: "land-extract.pdf", uploadedOn: "2026-04-02", quality: "good" },
  { id: "d-rs-photo", ownerId: "u-ravi-s", kind: "photo", title: "Passport photo", fileName: "photo.jpg", uploadedOn: "2026-01-14", quality: "good" },
  { id: "d-rl-id", ownerId: "u-ravi-l", kind: "identity", title: "Citizen ID card", fileName: "citizen-id.pdf", uploadedOn: "2024-12-01", quality: "good" },
];

export const applications: Application[] = [
  {
    id: "KR-2026-004112",
    serviceSlug: "residence-certificate",
    applicantId: "u-meera",
    values: { fullName: "Meera Sharma", fatherName: "Gopal Sharma", dob: "1959-03-14", address: "12 Neem Lane, Ward 4", town: "Shivapur", yearsLiving: "31", purpose: "Bank" },
    docIds: { identity: "d-m-id", address: "d-m-addr", photo: "d-m-photo-old" },
    fee: 30,
    paymentRef: "PAY-88120",
    status: "needs-fix",
    remark: "The photo is unclear and more than 5 years old. Please upload a recent passport-size photo.",
    history: [
      { status: "submitted", at: "2026-11-18T10:12:00", by: "Meera Sharma" },
      { status: "under-review", at: "2026-11-19T09:40:00", by: "Anita Nair" },
      { status: "needs-fix", at: "2026-11-21T15:05:00", by: "Anita Nair", note: "Photo unclear" },
    ],
    createdAt: "2026-11-18T10:12:00",
  },
  {
    id: "KR-2026-003870",
    serviceSlug: "senior-citizen-card",
    applicantId: "u-meera",
    values: { fullName: "Meera Sharma", fatherName: "Gopal Sharma", dob: "1959-03-14", address: "12 Neem Lane, Ward 4", town: "Shivapur" },
    docIds: { identity: "d-m-id", photo: "d-m-photo" },
    fee: 0,
    status: "approved",
    history: [
      { status: "submitted", at: "2026-10-02T11:00:00", by: "Meera Sharma" },
      { status: "approved", at: "2026-10-09T12:30:00", by: "Anita Nair" },
    ],
    createdAt: "2026-10-02T11:00:00",
  },
  {
    id: "KR-2026-004390",
    serviceSlug: "land-record-copy",
    applicantId: "u-ravi-s",
    values: { fullName: "Ravi Kumar", surveyNo: "214/2", town: "Shivapur", landAcres: "2" },
    docIds: { identity: "d-rs-id", land: "d-rs-land" },
    fee: 50,
    paymentRef: "PAY-90233",
    status: "under-review",
    history: [
      { status: "submitted", at: "2026-11-27T16:20:00", by: "Ravi Kumar" },
      { status: "under-review", at: "2026-11-28T10:00:00", by: "Anita Nair" },
    ],
    createdAt: "2026-11-27T16:20:00",
  },
  {
    id: "KR-2026-004402",
    serviceSlug: "learner-permit",
    applicantId: "u-ravi-l",
    values: { fullName: "Ravi Kumar", dob: "1994-11-20", address: "Flat 3B, Lake View Colony", vehicleClass: "Car" },
    docIds: { identity: "d-rl-id" },
    fee: 200,
    paymentRef: "PAY-90310",
    status: "submitted",
    history: [{ status: "submitted", at: "2026-11-29T12:45:00", by: "Ravi Kumar" }],
    createdAt: "2026-11-29T12:45:00",
  },
];

export const bills: Bill[] = [
  { id: "b-m-elec", ownerId: "u-meera", kind: "electricity", provider: "Shivapur Power Distribution", accountNo: "EL-0041-7781", amount: 1240, dueOn: "2026-12-10", period: "Nov 2026" },
  { id: "b-m-water", ownerId: "u-meera", kind: "water", provider: "Water Supply Board", accountNo: "WT-2210-093", amount: 310, dueOn: "2026-12-15", period: "Oct–Nov 2026" },
  { id: "b-m-tax", ownerId: "u-meera", kind: "property-tax", provider: "Municipal Office", accountNo: "PT-W4-00128", amount: 4800, dueOn: "2027-03-31", period: "2026–27" },
  { id: "b-rs-elec", ownerId: "u-ravi-s", kind: "electricity", provider: "Shivapur Power Distribution", accountNo: "EL-0092-1140", amount: 860, dueOn: "2026-12-08", period: "Nov 2026" },
];

export const schemes: Scheme[] = [
  { id: "s-seed", name: "Small farmer seed support", nameHi: "लघु किसान बीज सहायता", benefit: "₹6,000 a year for seeds and fertiliser, paid in two parts.", rules: { occupation: ["farmer"], maxLandAcres: 5 }, keywords: ["farmer", "seed", "kisan"] },
  { id: "s-pump", name: "Solar pump subsidy", nameHi: "सौर पंप सब्सिडी", benefit: "60% of the cost of a solar irrigation pump.", rules: { occupation: ["farmer"], minLandAcres: 1 }, keywords: ["solar", "pump", "irrigation"] },
  { id: "s-crop", name: "Crop loss cover", nameHi: "फसल हानि सुरक्षा", benefit: "Compensation for crop loss from flood, drought or pests, premium 2%.", rules: { occupation: ["farmer"] }, keywords: ["crop", "insurance", "fasal"] },
  { id: "s-pension", name: "Old age pension", nameHi: "वृद्धावस्था पेंशन", benefit: "₹1,500 a month, paid to your bank account.", rules: { minAge: 60, maxIncome: 120000 }, keywords: ["pension", "old age", "senior"] },
  { id: "s-housing", name: "Home repair aid", nameHi: "घर मरम्मत सहायता", benefit: "Up to ₹50,000 for roof, wall or toilet repair.", rules: { maxIncome: 300000 }, keywords: ["house", "repair", "home", "ghar"] },
  { id: "s-skill", name: "Skill training stipend", nameHi: "कौशल प्रशिक्षण वजीफा", benefit: "Free 3-month course plus ₹2,000 a month while training.", rules: { minAge: 18, maxAge: 35, maxIncome: 400000 }, keywords: ["skill", "training", "course", "job"] },
  { id: "s-girl", name: "Girl student education grant", nameHi: "बालिका शिक्षा अनुदान", benefit: "₹10,000 a year for girls in classes 9 to 12.", rules: { gender: "female", maxAge: 19, maxIncome: 250000 }, keywords: ["girl", "education", "school", "beti"] },
  { id: "s-health", name: "Family health cover", nameHi: "पारिवारिक स्वास्थ्य कवर", benefit: "Free hospital treatment up to ₹5 lakh a year at listed hospitals.", rules: { maxIncome: 250000 }, keywords: ["health", "hospital", "medical", "ilaaj"] },
];

export const complaints: Complaint[] = [
  { id: "GR-2026-01882", ownerId: "u-meera", category: "streetlight", location: "Neem Lane, Ward 4", description: "Street light near the temple has been off for two weeks.", status: "in-progress", createdAt: "2026-11-22T19:10:00" },
];

export const GATEWAY_REASON = "The bank did not reply within 30 seconds, so the payment was cancelled. No money was taken from your account.";

export const payments: Payment[] = [
  { id: "PAY-90412", ownerId: "u-meera", at: "2026-11-28T19:42:00", kind: "bill", purpose: "Electricity bill (Nov 2026)", refId: "b-m-elec", amount: 1240, status: "failed", reason: GATEWAY_REASON },
  { id: "PAY-88120", ownerId: "u-meera", at: "2026-11-18T10:10:00", kind: "fee", purpose: "Residence certificate fee", refId: "KR-2026-004112", amount: 30, status: "paid" },
  { id: "PAY-87011", ownerId: "u-meera", at: "2026-11-12T09:05:00", kind: "bill", purpose: "Water bill (Aug–Sep 2026)", refId: "b-m-water-prev", amount: 290, status: "paid" },
  { id: "PAY-85502", ownerId: "u-meera", at: "2026-10-09T18:30:00", kind: "bill", purpose: "Electricity bill (Sep 2026)", refId: "b-m-elec-prev", amount: 1110, status: "paid" },
  { id: "PAY-90233", ownerId: "u-ravi-s", at: "2026-11-27T16:18:00", kind: "fee", purpose: "Land record copy fee", refId: "KR-2026-004390", amount: 50, status: "paid" },
];

export const lifeEvents: { id: Service["lifeEvent"]; name: string; nameHi: string; nameTe?: string; nameTa?: string; nameKn?: string }[] = [
  { id: "certificates", name: "Certificates", nameHi: "प्रमाण पत्र" },
  { id: "family", name: "Family & birth", nameHi: "परिवार और जन्म" },
  { id: "home-utilities", name: "Home & utilities", nameHi: "घर और सुविधाएँ" },
  { id: "land-farming", name: "Land & farming", nameHi: "ज़मीन और खेती" },
  { id: "senior-welfare", name: "Seniors & welfare", nameHi: "वरिष्ठ और कल्याण" },
  { id: "business", name: "Business", nameHi: "व्यवसाय" },
  { id: "transport", name: "Transport", nameHi: "परिवहन" },
];

export const docKindLabel: Record<string, Localized> = {
  identity: { en: "Identity proof", hi: "पहचान प्रमाण", te: "గుర్తింపు రుజువు", ta: "அடையாளச் சான்று", kn: "ಗುರುತಿನ ಪುರಾವೆ" },
  address: { en: "Address proof", hi: "पता प्रमाण", te: "చిరునామా రుజువు", ta: "முகவரிச் சான்று", kn: "ವಿಳಾಸದ ಪುರಾವೆ" },
  photo: { en: "Passport photo", hi: "पासपोर्ट फोटो", te: "పాస్‌పోర్ట్ ఫోటో", ta: "பாஸ்போர்ட் புகைப்படம்", kn: "ಪಾಸ್‌ಪೋರ್ಟ್ ಫೋಟೋ" },
  income: { en: "Income proof", hi: "आय प्रमाण", te: "ఆదాయ రుజువు", ta: "வருமானச் சான்று", kn: "ಆದಾಯದ ಪುರಾವೆ" },
  land: { en: "Land record", hi: "भूमि अभिलेख", te: "భూమి రికార్డు", ta: "நிலப் பதிவேடு", kn: "ಭೂ ದಾಖಲೆ" },
  birth: { en: "Hospital birth slip", hi: "अस्पताल जन्म पर्ची", te: "ఆసుపత్రి జనన రసీదు", ta: "மருத்துவமனைப் பிறப்புச் சீட்டு", kn: "ಆಸ್ಪತ್ರೆಯ ಜನನ ಚೀಟಿ" },
};

/* ---------- Telugu / Tamil / Kannada names (Kannada is a draft; native-speaker review pending) ---------- */
const teTa: Record<string, [string, string, string]> = {
  // services (by slug)
  "income-certificate": ["ఆదాయ ధృవీకరణ పత్రం", "வருமானச் சான்றிதழ்", "ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ"],
  "residence-certificate": ["నివాస ధృవీకరణ పత్రం", "இருப்பிடச் சான்றிதழ்", "ವಾಸಸ್ಥಳ ಪ್ರಮಾಣಪತ್ರ"],
  "birth-certificate": ["జనన ధృవీకరణ పత్రం", "பிறப்புச் சான்றிதழ்", "ಜನನ ಪ್ರಮಾಣಪತ್ರ"],
  "senior-citizen-card": ["వృద్ధుల కార్డు", "மூத்த குடிமக்கள் அட்டை", "ಹಿರಿಯ ನಾಗರಿಕರ ಕಾರ್ಡ್"],
  "water-connection": ["కొత్త నీటి కనెక్షన్", "புதிய குடிநீர் இணைப்பு", "ಹೊಸ ನೀರಿನ ಸಂಪರ್ಕ"],
  "trade-licence": ["వ్యాపార లైసెన్స్", "வணிக உரிமம்", "ವ್ಯಾಪಾರ ಪರವಾನಗಿ"],
  "land-record-copy": ["భూమి రికార్డు ప్రతి", "நிலப் பதிவேட்டு நகல்", "ಭೂ ದಾಖಲೆಯ ಪ್ರತಿ"],
  "learner-permit": ["లెర్నర్ డ్రైవింగ్ పర్మిట్", "பழகுநர் ஓட்டுநர் அனுமதி", "ಕಲಿಕಾ ಚಾಲನಾ ಪರವಾನಗಿ"],
  "ration-card-update": ["రేషన్ కార్డు నవీకరణ", "குடும்ப அட்டை புதுப்பிப்பு", "ಪಡಿತರ ಚೀಟಿ ನವೀಕರಣ"],
  // life events (by id)
  certificates: ["ధృవీకరణ పత్రాలు", "சான்றிதழ்கள்", "ಪ್ರಮಾಣಪತ್ರಗಳು"],
  family: ["కుటుంబం & జననం", "குடும்பம் & பிறப்பு", "ಕುಟುಂಬ & ಜನನ"],
  "home-utilities": ["ఇల్లు & సదుపాయాలు", "வீடு & வசதிகள்", "ಮನೆ & ಸೌಲಭ್ಯಗಳು"],
  "land-farming": ["భూమి & వ్యవసాయం", "நிலம் & விவசாயம்", "ಭೂಮಿ & ಕೃಷಿ"],
  "senior-welfare": ["వృద్ధులు & సంక్షేమం", "மூத்தோர் & நலன்", "ಹಿರಿಯರು & ಕಲ್ಯಾಣ"],
  business: ["వ్యాపారం", "வணிகம்", "ವ್ಯಾಪಾರ"],
  transport: ["రవాణా", "போக்குவரத்து", "ಸಾರಿಗೆ"],
  // schemes (by id)
  "s-seed": ["చిన్న రైతుల విత్తన సహాయం", "சிறு விவசாயிகள் விதை உதவி", "ಸಣ್ಣ ರೈತರ ಬೀಜ ಸಹಾಯ"],
  "s-pump": ["సోలార్ పంపు సబ్సిడీ", "சூரிய சக்தி பம்ப் மானியம்", "ಸೌರ ಪಂಪ್ ಸಬ್ಸಿಡಿ"],
  "s-crop": ["పంట నష్ట రక్షణ", "பயிர் இழப்புப் பாதுகாப்பு", "ಬೆಳೆ ನಷ್ಟ ರಕ್ಷಣೆ"],
  "s-pension": ["వృద్ధాప్య పింఛను", "முதியோர் ஓய்வூதியம்", "ವೃದ್ಧಾಪ್ಯ ಪಿಂಚಣಿ"],
  "s-housing": ["ఇంటి మరమ్మతు సహాయం", "வீடு பழுதுபார்ப்பு உதவி", "ಮನೆ ದುರಸ್ತಿ ಸಹಾಯ"],
  "s-skill": ["నైపుణ్య శిక్షణ స్టైపెండ్", "திறன் பயிற்சி உதவித்தொகை", "ಕೌಶಲ್ಯ ತರಬೇತಿ ಭತ್ಯೆ"],
  "s-girl": ["బాలికా విద్యా సహాయం", "பெண் மாணவர் கல்வி உதவி", "ಬಾಲಕಿಯರ ಶಿಕ್ಷಣ ಸಹಾಯ"],
  "s-health": ["కుటుంబ ఆరోగ్య కవర్", "குடும்ப சுகாதாரக் காப்பீடு", "ಕುಟುಂಬ ಆರೋಗ್ಯ ವಿಮೆ"],
};
for (const x of [...services.map((s) => ({ key: s.slug, obj: s })), ...lifeEvents.map((e) => ({ key: e.id, obj: e })), ...schemes.map((s) => ({ key: s.id, obj: s }))]) {
  const tr = teTa[x.key];
  if (tr) Object.assign(x.obj, { nameTe: tr[0], nameTa: tr[1], nameKn: tr[2] });
}
