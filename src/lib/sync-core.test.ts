import { describe, expect, it } from "vitest";
import { AUDIT_LIMIT, changedItems, mergeItem, rowsToCollections, sortsForList, type Row } from "./sync-core";

describe("changedItems", () => {
  const a = { id: "a", v: 1 };
  const b = { id: "b", v: 1 };

  it("finds nothing when the list did not change", () => {
    const l = [a, b];
    expect(changedItems(l, l)).toEqual([]);
  });

  it("finds a new item and an edited item, not the untouched one", () => {
    const c = { id: "c", v: 1 };
    const b2 = { ...b, v: 2 };
    expect(changedItems([a, b], [c, a, b2])).toEqual([c, b2]);
  });
});

describe("mergeItem", () => {
  const a = { id: "a", v: 1 };

  it("adds a new record at the top", () => {
    const b = { id: "b", v: 1 };
    expect(mergeItem([a], b)).toEqual([b, a]);
  });

  it("replaces a changed record in place", () => {
    const b = { id: "b", v: 1 };
    const a2 = { id: "a", v: 2 };
    expect(mergeItem([b, a], a2)).toEqual([b, a2]);
  });

  it("keeps the same list when the record is identical", () => {
    const l = [a];
    expect(mergeItem(l, { id: "a", v: 1 })).toBe(l);
  });
});

describe("rowsToCollections", () => {
  it("orders each collection newest first and reads the workspace counter", () => {
    const rows: Row[] = [
      { kind: "complaints", id: "old", data: { id: "old" }, sort: 1 },
      { kind: "complaints", id: "new", data: { id: "new" }, sort: 9 },
      { kind: "meta", id: "workspace", data: { counter: 4510, resetAt: "x" }, sort: 0 },
    ];
    const { lists, meta } = rowsToCollections(rows);
    expect(lists.complaints?.map((c) => c.id)).toEqual(["new", "old"]);
    expect(meta).toEqual({ counter: 4510, resetAt: "x" });
  });

  it("keeps only the newest audit entries", () => {
    const rows: Row[] = Array.from({ length: AUDIT_LIMIT + 5 }, (_, i) => ({ kind: "audit", id: `a${i}`, data: { id: `a${i}` }, sort: i }));
    const { lists } = rowsToCollections(rows);
    expect(lists.audit).toHaveLength(AUDIT_LIMIT);
    expect(lists.audit?.[0].id).toBe(`a${AUDIT_LIMIT + 4}`);
  });

  it("loads a list back in the order it was saved", () => {
    const list = [{ id: "x" }, { id: "y" }, { id: "z" }];
    const rows: Row[] = sortsForList(list).map((sort, i) => ({ kind: "bills", id: list[i].id, data: list[i], sort }));
    expect(rowsToCollections(rows).lists.bills).toEqual(list);
  });
});
