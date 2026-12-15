export type Lang = "en" | "hi" | "te" | "ta" | "kn";

/** Text in every supported language; English is required and is the fallback. */
export type Localized = { en: string } & Partial<Record<Exclude<Lang, "en">, string>>;
export type Role = "citizen" | "officer" | "admin";

export interface Person {
  id: string;
  role: Role;
  name: string;
  nameHi: string;
  nameTe?: string;
  nameTa?: string;
  nameKn?: string;
  fatherName?: string;
  dob?: string; // yyyy-mm-dd
  gender?: "female" | "male" | "other";
  phoneMasked?: string;
  address?: string;
  town?: string;
  occupation?: "farmer" | "salaried" | "self-employed" | "retired" | "student" | "homemaker" | "officer" | "admin";
  annualIncome?: number;
  landAcres?: number;
  citizenId?: string;
}

export type FieldType = "text" | "date" | "number" | "select" | "textarea";

export interface ServiceField {
  key: string;
  label: string;
  labelHi: string;
  type: FieldType;
  options?: string[];
  /** profile key used to auto-fill this field */
  profileKey?: keyof Person;
  required?: boolean;
  help?: string;
}

export type DocKind = "identity" | "address" | "photo" | "income" | "land" | "birth";

export interface Service {
  slug: string;
  name: string;
  nameHi: string;
  nameTe?: string;
  nameTa?: string;
  nameKn?: string;
  department: string;
  lifeEvent: LifeEvent;
  summary: string;
  fee: number;
  days: number;
  fields: ServiceField[];
  docs: DocKind[];
  keywords: string[];
}

export type LifeEvent = "certificates" | "family" | "home-utilities" | "business" | "land-farming" | "senior-welfare" | "transport";

export interface StoredDocument {
  id: string;
  ownerId: string;
  kind: DocKind;
  title: string;
  fileName: string;
  uploadedOn: string;
  quality?: "good" | "unclear";
}

export type AppStatus = "draft" | "submitted" | "under-review" | "needs-fix" | "approved" | "rejected";

export interface StatusEvent {
  status: AppStatus;
  at: string;
  by: string;
  note?: string;
}

export interface Application {
  id: string; // KR-2026-000000
  serviceSlug: string;
  applicantId: string;
  values: Record<string, string>;
  docIds: Partial<Record<DocKind, string>>;
  fee: number;
  paymentRef?: string;
  status: AppStatus;
  remark?: string;
  history: StatusEvent[];
  createdAt: string;
}

export interface Draft {
  serviceSlug: string;
  step: DraftStep;
  values: Record<string, string>;
  docIds: Partial<Record<DocKind, string>>;
  paymentRef?: string;
  /** when fixing a returned application */
  fixingId?: string;
  submittedId?: string;
}

export type DraftStep = "details" | "documents" | "review" | "payment" | "done";

export interface Bill {
  id: string;
  ownerId: string;
  kind: "electricity" | "water" | "property-tax";
  provider: string;
  accountNo: string;
  amount: number;
  dueOn: string;
  period: string;
  paidOn?: string;
  paymentRef?: string;
}

export interface Scheme {
  id: string;
  name: string;
  nameHi: string;
  nameTe?: string;
  nameTa?: string;
  nameKn?: string;
  benefit: string;
  rules: {
    occupation?: Person["occupation"][];
    minAge?: number;
    maxAge?: number;
    maxIncome?: number;
    maxLandAcres?: number;
    minLandAcres?: number;
    gender?: Person["gender"];
  };
  keywords: string[];
}

export type ComplaintCategory = "water" | "roads" | "electricity" | "sanitation" | "streetlight";

export interface Complaint {
  id: string;
  ownerId: string;
  category: ComplaintCategory;
  location: string;
  description: string;
  status: "open" | "in-progress" | "resolved";
  createdAt: string;
  /** the officer's latest update, shown to the citizen */
  note?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string;
  role: Role;
  source: "manual" | "intent";
  intent?: string;
  action: string;
  detail: string;
  outcome: "ok" | "denied" | "failed" | "retried" | "asked";
  runId?: string;
}

/** Every payment attempt, including failed ones, so people can see what happened and why. */
export interface Payment {
  id: string; // PAY-xxxxx
  ownerId: string;
  at: string;
  kind: "bill" | "fee";
  purpose: string;
  /** bill id or application/service the payment was for */
  refId: string;
  amount: number;
  status: "paid" | "failed";
  /** plain-language reason when it failed */
  reason?: string;
}
