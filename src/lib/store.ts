"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import * as seed from "./seed";
import type {
  Application,
  AuditEntry,
  Bill,
  Complaint,
  ComplaintCategory,
  DocKind,
  Draft,
  DraftStep,
  Lang,
  Payment,
  Person,
  StoredDocument,
} from "./types";

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; reason: string };
const ok = <T,>(value: T): Result<T> => ({ ok: true, value });
const fail = (reason: string): Result<never> => ({ ok: false, reason });

export type TextScale = 0.9 | 1 | 1.125 | 1.25;
/** The four text sizes, smallest to largest. A− and A+ step through them; A goes back to 1. */
export const TEXT_SCALES: TextScale[] = [0.9, 1, 1.125, 1.25];

interface ActiveRun {
  runId: string;
  intent: string;
}

interface Data {
  userId: string;
  lang: Lang;
  textScale: TextScale;
  people: Person[];
  documents: StoredDocument[];
  applications: Application[];
  bills: Bill[];
  complaints: Complaint[];
  payments: Payment[];
  audit: AuditEntry[];
  draft: Draft | null;
  counter: number;
  /** demo switch: the next payment attempt fails once */
  gatewayFailNext: boolean;
  activeRun: ActiveRun | null;
}

interface Actions {
  setUser(id: string): void;
  setLang(lang: Lang): void;
  setTextScale(s: TextScale): void;
  setActiveRun(run: ActiveRun | null): void;
  setGatewayFailNext(v: boolean): void;
  log(e: Omit<AuditEntry, "id" | "at" | "actorId" | "role" | "source" | "intent" | "runId"> & { source?: AuditEntry["source"] }): void;

  startDraft(slug: string, fixingId?: string): Result<Draft>;
  setDraftField(key: string, value: string): Result;
  autofillDraft(): Result<string[]>;
  attachDoc(kind: DocKind, docId: string): Result;
  setDraftStep(step: DraftStep): Result;
  payDraft(): Result<string>;
  submitDraft(): Result<string>;
  clearDraft(): void;

  uploadDoc(kind: DocKind, title: string): Result<StoredDocument>;
  payBill(billId: string): Result<string>;
  fileComplaint(input: { category: ComplaintCategory; location: string; description: string }): Result<string>;
  updateComplaint(id: string, status: "in-progress" | "resolved", note?: string): Result;
  decide(appId: string, decision: "approved" | "rejected" | "needs-fix", remark?: string): Result;
  resetDemo(): void;
}

export type Store = Data & Actions;

const initial = (): Data => ({
  userId: "u-meera",
  lang: "en",
  textScale: 1,
  people: structuredClone(seed.people),
  documents: structuredClone(seed.documents),
  applications: structuredClone(seed.applications),
  bills: structuredClone(seed.bills),
  complaints: structuredClone(seed.complaints),
  payments: structuredClone(seed.payments),
  audit: [],
  draft: null,
  counter: 4500,
  gatewayFailNext: false,
  activeRun: null,
});

const nowIso = () => new Date().toISOString().slice(0, 19);

/** The shared-database sync listens here so "Reset demo" also resets the shared copy. */
let resetHook: (() => void) | null = null;
export const onDemoReset = (fn: (() => void) | null) => {
  resetHook = fn;
};
/** A fresh copy of the starting data (what "Reset demo" goes back to). */
export const initialData = () => initial();

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      const me = () => get().people.find((p) => p.id === get().userId)!;
      const recordPayment = (p: Omit<Payment, "ownerId" | "at">) => set({ payments: [{ ...p, ownerId: get().userId, at: nowIso() }, ...get().payments] });
      const billName = (k: Bill["kind"]) => (k === "property-tax" ? "Property tax" : k === "water" ? "Water bill" : "Electricity bill");
      const nextId = (prefix: string) => {
        const n = get().counter + 1;
        set({ counter: n });
        return `${prefix}-2026-${String(n).padStart(6, "0")}`;
      };

      return {
        ...initial(),

        setUser: (id) => set({ userId: id, draft: null }),
        setLang: (lang) => set({ lang }),
        setTextScale: (textScale) => set({ textScale }),
        setActiveRun: (activeRun) => set({ activeRun }),
        setGatewayFailNext: (gatewayFailNext) => set({ gatewayFailNext }),

        log: (e) => {
          const u = me();
          const run = get().activeRun;
          // during an engine run the engine writes the audit trail itself; skip the store's own duplicate entries
          if (run && !e.source) return;
          const entry: AuditEntry = {
            id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            at: nowIso(),
            actorId: u.id,
            role: u.role,
            source: e.source ?? (run ? "intent" : "manual"),
            intent: run?.intent,
            runId: run?.runId,
            action: e.action,
            detail: e.detail,
            outcome: e.outcome,
          };
          set({ audit: [entry, ...get().audit].slice(0, 500) });
        },

        startDraft: (slug, fixingId) => {
          const svc = seed.services.find((s) => s.slug === slug);
          if (!svc) return fail(`No service called "${slug}"`);
          if (me().role !== "citizen") return fail("Only citizens can apply for services");
          let draft: Draft = { serviceSlug: slug, step: "details", values: {}, docIds: {} };
          if (fixingId) {
            const app = get().applications.find((a) => a.id === fixingId);
            if (!app || app.applicantId !== me().id) return fail("Application not found");
            draft = { serviceSlug: slug, step: "documents", values: { ...app.values }, docIds: { ...app.docIds }, paymentRef: app.paymentRef, fixingId };
          } else if (get().draft?.serviceSlug === slug && get().draft?.step !== "done") {
            return ok(get().draft!);
          }
          set({ draft });
          get().log({ action: "startApplication", detail: `${svc.name}${fixingId ? ` (fixing ${fixingId})` : ""}`, outcome: "ok" });
          return ok(draft);
        },

        setDraftField: (key, value) => {
          const d = get().draft;
          if (!d) return fail("No application in progress");
          set({ draft: { ...d, values: { ...d.values, [key]: value } } });
          return ok(undefined);
        },

        autofillDraft: () => {
          const d = get().draft;
          if (!d) return fail("No application in progress");
          const svc = seed.services.find((s) => s.slug === d.serviceSlug)!;
          const u = me();
          const filled: string[] = [];
          const values = { ...d.values };
          for (const field of svc.fields) {
            if (field.profileKey && !values[field.key]) {
              const v = u[field.profileKey];
              if (v !== undefined && v !== "") {
                values[field.key] = String(v);
                filled.push(field.key);
              }
            }
          }
          set({ draft: { ...d, values } });
          get().log({ action: "autofillFromProfile", detail: `${filled.length} fields filled`, outcome: "ok" });
          return ok(filled);
        },

        attachDoc: (kind, docId) => {
          const d = get().draft;
          if (!d) return fail("No application in progress");
          const doc = get().documents.find((x) => x.id === docId && x.ownerId === get().userId);
          if (!doc) return fail("Document not found in your locker");
          if (doc.kind !== kind) return fail(`That file is a ${doc.kind} document, not ${kind}`);
          set({ draft: { ...d, docIds: { ...d.docIds, [kind]: docId } } });
          get().log({ action: "attachDocument", detail: `${doc.title} as ${kind}`, outcome: "ok" });
          return ok(undefined);
        },

        setDraftStep: (step) => {
          const d = get().draft;
          if (!d) return fail("No application in progress");
          set({ draft: { ...d, step } });
          return ok(undefined);
        },

        payDraft: () => {
          const d = get().draft;
          if (!d) return fail("No application in progress");
          const svc = seed.services.find((s) => s.slug === d.serviceSlug)!;
          if (d.paymentRef) return ok(d.paymentRef);
          if (get().gatewayFailNext) {
            set({ gatewayFailNext: false });
            const failedRef = `PAY-${Math.floor(10000 + Math.random() * 89999)}`;
            recordPayment({ id: failedRef, kind: "fee", purpose: `${svc.name} fee`, refId: d.fixingId ?? svc.slug, amount: svc.fee, status: "failed", reason: seed.GATEWAY_REASON });
            get().log({ action: "payFee", detail: `₹${svc.fee} — gateway timeout`, outcome: "failed" });
            return fail("Payment gateway did not respond. No money was taken.");
          }
          const ref = svc.fee === 0 ? "NO-FEE" : `PAY-${Math.floor(10000 + Math.random() * 89999)}`;
          if (svc.fee > 0) recordPayment({ id: ref, kind: "fee", purpose: `${svc.name} fee`, refId: d.fixingId ?? svc.slug, amount: svc.fee, status: "paid" });
          set({ draft: { ...d, paymentRef: ref } });
          get().log({ action: "payFee", detail: `₹${svc.fee} for ${svc.name} (${ref})`, outcome: "ok" });
          return ok(ref);
        },

        submitDraft: () => {
          const d = get().draft;
          if (!d) return fail("No application in progress");
          const svc = seed.services.find((s) => s.slug === d.serviceSlug)!;
          const missing = svc.fields.filter((fl) => fl.required && !d.values[fl.key]).map((fl) => fl.label);
          if (missing.length) return fail(`Missing: ${missing.join(", ")}`);
          const missingDocs = svc.docs.filter((k) => !d.docIds[k]);
          if (missingDocs.length) return fail(`Missing documents: ${missingDocs.join(", ")}`);
          if (svc.fee > 0 && !d.paymentRef) return fail("Fee not paid yet");
          const u = me();
          const at = nowIso();
          let id: string;
          if (d.fixingId) {
            id = d.fixingId;
            set({
              applications: get().applications.map((a) =>
                a.id === id
                  ? { ...a, values: d.values, docIds: d.docIds, status: "submitted", remark: undefined, history: [...a.history, { status: "submitted", at, by: u.name, note: "Resubmitted with fixes" }] }
                  : a,
              ),
            });
          } else {
            id = nextId("KR");
            const app: Application = {
              id,
              serviceSlug: d.serviceSlug,
              applicantId: u.id,
              values: d.values,
              docIds: d.docIds,
              fee: svc.fee,
              paymentRef: d.paymentRef,
              status: "submitted",
              history: [{ status: "submitted", at, by: u.name }],
              createdAt: at,
            };
            set({ applications: [app, ...get().applications] });
          }
          set({ draft: { ...d, step: "done", submittedId: id } });
          get().log({ action: "submitApplication", detail: `${svc.name} → ${id}`, outcome: "ok" });
          return ok(id);
        },

        clearDraft: () => set({ draft: null }),

        uploadDoc: (kind, title) => {
          const doc: StoredDocument = {
            id: `d-${Date.now()}`,
            ownerId: get().userId,
            kind,
            title,
            fileName: `${kind}-${Date.now()}.pdf`,
            uploadedOn: nowIso().slice(0, 10),
            quality: "good",
          };
          set({ documents: [doc, ...get().documents] });
          get().log({ action: "uploadDocument", detail: title, outcome: "ok" });
          return ok(doc);
        },

        payBill: (billId) => {
          const b = get().bills.find((x) => x.id === billId && x.ownerId === get().userId);
          if (!b) return fail("Bill not found");
          if (b.paidOn) return ok(b.paymentRef!);
          if (get().gatewayFailNext) {
            set({ gatewayFailNext: false });
            recordPayment({ id: `PAY-${Math.floor(10000 + Math.random() * 89999)}`, kind: "bill", purpose: `${billName(b.kind)} (${b.period})`, refId: b.id, amount: b.amount, status: "failed", reason: seed.GATEWAY_REASON });
            get().log({ action: "payBill", detail: `${b.kind} ₹${b.amount} — gateway timeout`, outcome: "failed" });
            return fail("Payment gateway did not respond. No money was taken.");
          }
          const ref = `PAY-${Math.floor(10000 + Math.random() * 89999)}`;
          recordPayment({ id: ref, kind: "bill", purpose: `${billName(b.kind)} (${b.period})`, refId: b.id, amount: b.amount, status: "paid" });
          set({ bills: get().bills.map((x) => (x.id === billId ? { ...x, paidOn: nowIso(), paymentRef: ref } : x)) });
          get().log({ action: "payBill", detail: `${b.kind} ₹${b.amount} (${ref})`, outcome: "ok" });
          return ok(ref);
        },

        fileComplaint: ({ category, location, description }) => {
          if (!location.trim() || !description.trim()) return fail("Location and description are needed");
          const id = nextId("GR");
          const c: Complaint = { id, ownerId: get().userId, category, location, description, status: "open", createdAt: nowIso() };
          set({ complaints: [c, ...get().complaints] });
          get().log({ action: "fileComplaint", detail: `${category} at ${location} → ${id}`, outcome: "ok" });
          return ok(id);
        },

        updateComplaint: (id, status, note) => {
          const u = me();
          if (u.role !== "officer") {
            get().log({ action: "updateComplaint", detail: `${id} → ${status} — not an officer`, outcome: "denied" });
            return fail("Only an officer can update complaints");
          }
          const c = get().complaints.find((x) => x.id === id);
          if (!c) return fail("Complaint not found");
          const text = note?.trim() || undefined;
          set({ complaints: get().complaints.map((x) => (x.id === id ? { ...x, status, note: text ?? x.note, updatedAt: nowIso(), updatedBy: u.name } : x)) });
          get().log({ action: "updateComplaint", detail: `${id} → ${status.replace("-", " ")}${text ? ` · ${text}` : ""}`, outcome: "ok" });
          return ok(undefined);
        },

        decide: (appId, decision, remark) => {
          const u = me();
          if (u.role !== "officer") {
            get().log({ action: "decideApplication", detail: `${decision} ${appId} — not an officer`, outcome: "denied" });
            return fail("Only an officer can approve or reject applications");
          }
          const app = get().applications.find((a) => a.id === appId);
          if (!app) return fail("Application not found");
          if (decision !== "approved" && !remark?.trim()) return fail("Please give a reason so the citizen knows what to fix");
          set({
            applications: get().applications.map((a) =>
              a.id === appId
                ? { ...a, status: decision, remark: decision === "approved" ? undefined : remark, history: [...a.history, { status: decision, at: nowIso(), by: u.name, note: remark }] }
                : a,
            ),
          });
          get().log({ action: "decideApplication", detail: `${decision} ${appId}${remark ? ` — ${remark}` : ""}`, outcome: "ok" });
          return ok(undefined);
        },

        resetDemo: () => {
          set({ ...initial(), lang: get().lang, textScale: get().textScale });
          resetHook?.();
        },
      };
    },
    {
      name: "civicintent-demo-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => {
        const { activeRun: _a, ...rest } = s;
        void _a;
        return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")) as Partial<Store>;
      },
    },
  ),
);

/* ---------- selectors / helpers ---------- */

export const useMe = () => useStore((s) => s.people.find((p) => p.id === s.userId)!);

export function ageOf(dob?: string, today = new Date()) {
  if (!dob) return undefined;
  const d = new Date(dob);
  let a = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) a--;
  return a;
}

export const serviceBySlug = (slug: string) => seed.services.find((s) => s.slug === slug);
