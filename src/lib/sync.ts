"use client";

/* Shared database sync (Supabase).
   The app works exactly as before: every action saves instantly in the browser. This module then
   - restores the saved sign-in, or signs in with the email and password typed on the login page,
   - loads the shared records once,
   - copies each local change to the database in the background (kept in a queue while offline),
   - and folds in changes made on other devices as they happen (live updates).
   With no database settings, or no connection, nothing here runs and the app works on this device only. */

import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import { create } from "zustand";
import { initialData, onDemoReset, useStore, type Store } from "./store";
import { setAuth, useAuth } from "./access";
import { AUDIT_LIMIT, changedItems, COLLECTIONS, META_ID, mergeItem, pendingKey, rowsToCollections, sameData, sortsForList, type Collection, type Kind, type Meta, type Row } from "./sync-core";

export type SyncStatus = "off" | "connecting" | "live" | "saving" | "offline";
export const useSync = create<{ status: SyncStatus }>(() => ({ status: "off" }));
const setStatus = (status: SyncStatus) => {
  if (useSync.getState().status !== status) useSync.setState({ status });
};

const WORKSPACE = "demo";
const PENDING_KEY = "civicintent-pending-v1";
const PAGE = 1000;
/** marks this tab's own writes, so their live echo is not applied twice */
const origin = `t-${Math.random().toString(36).slice(2, 10)}`;

type Item = { id: string };
const list = (s: Store, c: Collection) => s[c] as unknown as readonly Item[];

let client: SupabaseClient | null = null;
let channel: RealtimeChannel | null = null;
let started = false;
let subscribedOnce = false;
/** true while changes from the database are being written into the store */
let applying = false;
let signedInPerson: string | null = null;
let knownResetAt = "";
let lastSort = 0;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
/** sign-in, loading and reset run one after another, never at the same time */
let chain: Promise<unknown> = Promise.resolve();
const sorts = new Map<string, number>();
const pending = new Map<string, Row>();

const later = (job: () => Promise<unknown>) => {
  chain = chain.then(job).catch(fail);
  return chain;
};

function fail(e: unknown) {
  console.warn("[sync]", e instanceof Error ? e.message : e);
  // the saved sign-in could not even be read: show the login page rather than wait forever
  if (useAuth.getState().status === "checking") setAuth("out");
  setStatus("offline");
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, 10_000);
}

function nextSort() {
  const now = Date.now();
  lastSort = now > lastSort ? now : lastSort + 1;
  return lastSort;
}

/* ---------- the queue of changes not yet in the database ---------- */

function savePending() {
  try {
    if (pending.size) localStorage.setItem(PENDING_KEY, JSON.stringify([...pending.values()]));
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    /* storage full or blocked: the queue still lives in memory */
  }
}

function loadPending() {
  try {
    const rows = JSON.parse(localStorage.getItem(PENDING_KEY) || "[]") as Row[];
    for (const r of rows) pending.set(pendingKey(r.kind, r.id), r);
  } catch {
    /* nothing saved */
  }
}

function queue(kind: Kind, item: Item | Meta, id: string) {
  const k = pendingKey(kind, id);
  let sort = sorts.get(k);
  if (sort === undefined) {
    sort = kind === "meta" ? 0 : nextSort();
    sorts.set(k, sort);
  }
  pending.set(k, { kind, id, data: item, sort });
}

function flushSoon(delay = 300) {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flush();
  }, delay);
}

async function flush() {
  if (!client || !signedInPerson || pending.size === 0) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return setStatus("offline");
  const batch = [...pending.entries()].slice(0, 200);
  setStatus("saving");
  const { error } = await client.from("records").upsert(batch.map(([, r]) => ({ workspace_id: WORKSPACE, kind: r.kind, id: r.id, data: r.data, sort: r.sort, origin })));
  if (error) return fail(error);
  // a record changed again while saving stays queued
  for (const [k, r] of batch) if (pending.get(k) === r) pending.delete(k);
  savePending();
  if (pending.size) flushSoon(0);
  else setStatus("live");
}

/* ---------- local changes → database ---------- */

function onStoreChange(s: Store, prev: Store) {
  if (applying) return;
  let changed = false;
  for (const c of COLLECTIONS) {
    for (const item of changedItems(list(prev, c), list(s, c))) {
      queue(c, item, item.id);
      changed = true;
    }
  }
  if (s.counter !== prev.counter) {
    queue("meta", { counter: s.counter, resetAt: knownResetAt }, META_ID);
    changed = true;
  }
  if (changed) {
    savePending();
    if (client) flushSoon();
  }
}

/* ---------- signing in ---------- */

/** The person a signed-in account plays (from its profile), or null when nobody is signed in. */
async function personOfSession(): Promise<string | null> {
  if (!client) return null;
  const { data } = await client.auth.getSession();
  if (!data.session) return null;
  const { data: profile, error } = await client.from("profiles").select("person_id").maybeSingle();
  // offline: the saved sign-in is still good, keep the person this browser had
  if (error) return useStore.getState().userId;
  return profile?.person_id ?? null;
}

/** Switches the app to the signed-in person, without counting it as a change to save. */
function becomePerson(personId: string) {
  signedInPerson = personId;
  if (useStore.getState().userId !== personId) useStore.getState().setUser(personId);
  setAuth("in");
}

export type LoginResult = { ok: true } | { ok: false; reason: "setup" | "wrong" | "network" | "no-profile" };

/** Called by the login page. */
export async function logIn(email: string, password: string): Promise<LoginResult> {
  if (!client) return { ok: false, reason: "setup" };
  const { error } = await client.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) return { ok: false, reason: error.status === 400 ? "wrong" : "network" };
  return finishLogIn();
}

/** The "Try as" menu: the server signs in to that demo person's test account, no password typed here. */
export async function demoLogIn(personId: string): Promise<LoginResult> {
  if (!client) return { ok: false, reason: "setup" };
  if (personId === signedInPerson) return { ok: true };
  const res = await fetch("/api/demo-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ personId }) }).catch(() => null);
  if (!res?.ok) return { ok: false, reason: res?.status === 400 ? "wrong" : res?.status === 404 || res?.status === 503 ? "setup" : "network" };
  const tokens = (await res.json()) as { access_token: string; refresh_token: string };
  // someone else is signed in: send their unsaved changes and leave that session first
  if (signedInPerson) await logOut();
  const { error } = await client.auth.setSession(tokens);
  if (error) return { ok: false, reason: "network" };
  return finishLogIn();
}

/** After a successful sign-in: switch to that person and load the shared records. */
async function finishLogIn(): Promise<LoginResult> {
  if (!client) return { ok: false, reason: "setup" };
  const person = await personOfSession();
  if (!person || !useStore.getState().people.some((p) => p.id === person)) {
    await client.auth.signOut();
    return { ok: false, reason: "no-profile" };
  }
  becomePerson(person);
  later(async () => {
    setStatus("connecting");
    await loadAll();
    subscribe();
    settle();
  });
  return { ok: true };
}

export async function logOut() {
  // whatever is still queued is sent first, while the account can still write
  if (flushTimer) clearTimeout(flushTimer);
  await flush().catch(() => {});
  if (channel && client) await client.removeChannel(channel);
  channel = null;
  subscribedOnce = false;
  signedInPerson = null;
  useStore.getState().clearDraft();
  await client?.auth.signOut().catch(() => {});
  setStatus("off");
  setAuth("out");
}

/* ---------- loading the shared records ---------- */

async function fetchKind(kind: Kind): Promise<Row[]> {
  const rows: Row[] = [];
  const max = kind === "audit" ? AUDIT_LIMIT : Infinity;
  for (let from = 0; from < max; from += PAGE) {
    const to = Math.min(from + PAGE, max) - 1;
    const { data, error } = await client!.from("records").select("kind,id,data,sort").eq("workspace_id", WORKSPACE).eq("kind", kind).order("sort", { ascending: false }).range(from, to);
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (data.length < to - from + 1) break;
  }
  return rows;
}

async function loadAll() {
  if (!client || !signedInPerson) return;
  const rows = (await Promise.all([...COLLECTIONS, "meta" as const].map(fetchKind))).flat();
  if (rows.length === 0) return writeFresh(new Date().toISOString(), true);

  const { lists, meta } = rowsToCollections(rows);
  sorts.clear();
  for (const r of rows) sorts.set(pendingKey(r.kind, r.id), r.sort);
  knownResetAt = meta?.resetAt ?? "";

  const now = useStore.getState();
  const patch: Record<string, unknown> = {};
  for (const c of COLLECTIONS) {
    let next: readonly Item[] = lists[c] ?? [];
    // changes made here but not saved yet are newer than the database copy
    for (const r of pending.values()) if (r.kind === c) next = mergeItem(next, r.data as Item);
    if (c === "audit") next = next.slice(0, AUDIT_LIMIT);
    if (!sameData(next, list(now, c))) patch[c] = next;
  }
  const counter = Math.max(meta?.counter ?? 0, now.counter);
  if (counter !== now.counter) patch.counter = counter;
  if (Object.keys(patch).length) {
    applying = true;
    useStore.setState(patch as Partial<Store>);
    applying = false;
  }
}

/** Fills the workspace with the starting data: the first time, and after "Reset demo". */
async function writeFresh(resetAt: string, alsoLocal: boolean) {
  if (!client) return;
  const d = initialData();
  const rows: Row[] = [];
  for (const c of COLLECTIONS) {
    const items = d[c] as unknown as Item[];
    sortsForList(items).forEach((sort, i) => rows.push({ kind: c, id: items[i].id, data: items[i], sort }));
  }
  rows.push({ kind: "meta", id: META_ID, data: { counter: d.counter, resetAt } satisfies Meta, sort: 0 });
  for (let i = 0; i < rows.length; i += 200) {
    const part = rows.slice(i, i + 200).map((r) => ({ workspace_id: WORKSPACE, kind: r.kind, id: r.id, data: r.data, sort: r.sort, origin }));
    const { error } = await client.from("records").upsert(part);
    if (error) throw error;
  }
  sorts.clear();
  for (const r of rows) sorts.set(pendingKey(r.kind, r.id), r.sort);
  knownResetAt = resetAt;
  if (alsoLocal) {
    pending.clear();
    savePending();
    const patch: Record<string, unknown> = { counter: d.counter };
    for (const c of COLLECTIONS) patch[c] = d[c];
    applying = true;
    useStore.setState(patch as Partial<Store>);
    applying = false;
  }
}

function onReset() {
  // the store has already gone back to the starting data; drop queued changes and reset the shared copy
  pending.clear();
  savePending();
  if (!client) return;
  later(async () => {
    if (!signedInPerson) return;
    setStatus("saving");
    const { error } = await client!.from("records").delete().eq("workspace_id", WORKSPACE).neq("kind", "meta");
    if (error) throw error;
    await writeFresh(new Date().toISOString(), false);
    settle();
  });
}

/* ---------- changes from other devices → store ---------- */

type Incoming = { workspace_id?: string; kind?: Kind; id?: string; data?: unknown; sort?: number; origin?: string | null };

function onRemote(payload: { eventType: string; new: Incoming }) {
  if (payload.eventType === "DELETE") return; // deletions only happen in a reset, which the meta record announces
  const r = payload.new;
  if (!r?.kind || !r.id || r.workspace_id !== WORKSPACE || r.origin === origin) return;

  if (r.kind === "meta") {
    const m = r.data as Meta;
    if (m.resetAt && m.resetAt !== knownResetAt) {
      knownResetAt = m.resetAt;
      later(loadAll);
      return;
    }
    if (m.counter > useStore.getState().counter) {
      applying = true;
      useStore.setState({ counter: m.counter });
      applying = false;
    }
    return;
  }
  if (!(COLLECTIONS as readonly string[]).includes(r.kind)) return;
  const k = pendingKey(r.kind, r.id);
  if (pending.has(k)) return; // this device has a newer, unsaved change to the same record
  sorts.set(k, r.sort ?? 0);
  const c = r.kind as Collection;
  const before = list(useStore.getState(), c);
  let next = mergeItem(before, r.data as Item);
  if (c === "audit") next = next.slice(0, AUDIT_LIMIT);
  if (next === before) return;
  applying = true;
  useStore.setState({ [c]: next } as Partial<Store>);
  applying = false;
}

function subscribe() {
  if (channel || !client) return;
  channel = client
    .channel(`records-${WORKSPACE}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "records", filter: `workspace_id=eq.${WORKSPACE}` }, (p) => onRemote(p as unknown as { eventType: string; new: Incoming }))
    .subscribe((state) => {
      if (state === "SUBSCRIBED") {
        // after a dropped connection, catch up on anything missed
        if (subscribedOnce) later(loadAll);
        subscribedOnce = true;
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
        setStatus("offline");
      }
    });
}

/* ---------- start ---------- */

function connect() {
  if (!client) return;
  later(async () => {
    const person = await personOfSession();
    if (!person) {
      signedInPerson = null;
      setStatus("off");
      setAuth("out");
      return;
    }
    setStatus("connecting");
    becomePerson(person);
    await loadAll();
    subscribe();
    settle();
  });
}

/** Connected: show where things stand and send anything still queued. */
function settle() {
  setStatus(pending.size ? "saving" : "live");
  flushSoon(0);
}

/** Called once, after the browser's saved state has loaded. */
export function startSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // no shared database set up: nobody can sign in
  if (!url || !key) return setAuth("out");

  client = createClient(url, key, { auth: { storageKey: "civicintent-auth", persistSession: true, autoRefreshToken: true } });
  loadPending();
  onDemoReset(onReset);
  useStore.subscribe(onStoreChange);
  window.addEventListener("online", () => {
    if (useSync.getState().status === "offline") connect();
    else flushSoon(0);
  });
  window.addEventListener("offline", () => setStatus("offline"));
  connect();
}
