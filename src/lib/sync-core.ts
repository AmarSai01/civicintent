/* The parts of the shared-database sync that need no network, kept apart so they can be tested.
   The app keeps every change in the browser first; sync.ts copies changes to the database and
   folds in changes made on other devices. */

/** The store collections that live in the shared database. Language, text size, the open form
    and the chosen person stay in each browser. */
export const COLLECTIONS = ["people", "documents", "applications", "bills", "complaints", "payments", "audit"] as const;
export type Collection = (typeof COLLECTIONS)[number];
export type Kind = Collection | "meta";

export interface Row {
  kind: Kind;
  id: string;
  data: unknown;
  sort: number;
}

export interface Meta {
  /** the highest number used for application and complaint ids, so devices do not hand out the same one */
  counter: number;
  /** set when someone resets the demo; other devices then load everything again */
  resetAt: string;
}

export const META_ID = "workspace";
/** Only the newest audit entries are kept in the browser (the store keeps 500). */
export const AUDIT_LIMIT = 500;

type WithId = { id: string };

/** Items that are new or changed between two versions of a list. The store never edits an
    item in place (it always makes a new object), so a new object means a change. */
export function changedItems<T extends WithId>(prev: readonly T[], next: readonly T[]): T[] {
  if (prev === next) return [];
  const before = new Set<T>(prev);
  return next.filter((item) => !before.has(item));
}

/** Puts one record from another device into a list: replaces the item with the same id, or adds
    it at the top (lists show newest first). Returns the same list when nothing differs. */
export function mergeItem<T extends WithId>(list: readonly T[], item: T): readonly T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [item, ...list];
  if (sameData(list[i], item)) return list;
  const copy = list.slice();
  copy[i] = item;
  return copy;
}

/** Builds each collection from database rows, newest (highest sort) first. */
export function rowsToCollections(rows: readonly Row[]): { lists: Partial<Record<Collection, WithId[]>>; meta: Meta | null } {
  const lists: Partial<Record<Collection, WithId[]>> = {};
  let meta: Meta | null = null;
  const sorted = [...rows].sort((a, b) => b.sort - a.sort);
  for (const r of sorted) {
    if (r.kind === "meta") {
      if (r.id === META_ID) meta = r.data as Meta;
      continue;
    }
    (lists[r.kind] ??= []).push(r.data as WithId);
  }
  if (lists.audit && lists.audit.length > AUDIT_LIMIT) lists.audit = lists.audit.slice(0, AUDIT_LIMIT);
  return { lists, meta };
}

/** Sort numbers for a whole list so that loading it back keeps the same order (first item highest). */
export function sortsForList(list: readonly WithId[]): number[] {
  return list.map((_, i) => list.length - i);
}

export function sameData(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Pending changes are keyed by kind and id, so a record changed twice is sent once. */
export const pendingKey = (kind: Kind, id: string) => `${kind}:${id}`;
