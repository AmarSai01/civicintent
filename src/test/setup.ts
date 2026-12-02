/* Tests run in Node, which has no browser storage. The app store saves to localStorage,
   so give it a small in-memory one. */
const data = new Map<string, string>();
const memory: Storage = {
  get length() {
    return data.size;
  },
  clear: () => data.clear(),
  getItem: (k) => data.get(k) ?? null,
  key: (i) => [...data.keys()][i] ?? null,
  removeItem: (k) => void data.delete(k),
  setItem: (k, v) => void data.set(k, String(v)),
};
Object.defineProperty(globalThis, "localStorage", { value: memory, configurable: true, writable: true });
