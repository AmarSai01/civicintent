"use client";
import { create } from "zustand";

/** View state for Compare, Payment history and Report pages. Not saved; the intent engine can set it. */
export type PaymentFilter = "all" | "failed" | "month";

interface UiState {
  compareIds: string[];
  paymentFilter: PaymentFilter;
  openPaymentId: string | null;
  reportMonth: string; // yyyy-mm
  setCompare(ids: string[]): void;
  toggleCompare(id: string): void;
  setPaymentFilter(f: PaymentFilter): void;
  setOpenPayment(id: string | null): void;
  setReportMonth(m: string): void;
}

export const useUi = create<UiState>((set, get) => ({
  compareIds: [],
  paymentFilter: "all",
  openPaymentId: null,
  reportMonth: "2026-11",
  setCompare: (compareIds) => set({ compareIds: compareIds.slice(0, 3) }),
  toggleCompare: (id) => {
    const c = get().compareIds;
    set({ compareIds: c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-3) });
  },
  setPaymentFilter: (paymentFilter) => set({ paymentFilter }),
  setOpenPayment: (openPaymentId) => set({ openPaymentId }),
  setReportMonth: (reportMonth) => set({ reportMonth }),
}));
