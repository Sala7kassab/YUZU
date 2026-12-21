"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

// Client bag holds ids + sizes + qty only. Prices/totals are computed on the server at checkout.
export type BagItem = { id: string; size?: string; qty: number };
type LastAdded = { id: string; size?: string; n: number } | null;

type Bag = {
  items: BagItem[];
  count: number;
  subtotalIds: string[]; // one product id per line, in order — price these server-side
  lastAdded: LastAdded;
  add: (ids: string[]) => void;
  addItem: (id: string, size?: string) => void;
  chooseSize: (id: string, previous: string | undefined, size: string) => void;
  remove: (id: string, size?: string) => void;
  setQty: (id: string, qty: number, size?: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "yuzu-bag";
const MAX_QTY = 20;

const Ctx = createContext<Bag>({
  items: [],
  count: 0,
  subtotalIds: [],
  lastAdded: null,
  add: () => {},
  addItem: () => {},
  chooseSize: () => {},
  remove: () => {},
  setQty: () => {},
  clear: () => {},
});

const sameLine = (i: BagItem, id: string, size?: string) => i.id === id && (i.size ?? "") === (size ?? "");
const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, n));

// Stored payload is untrusted: keep only well-formed lines, drop anything else.
function parse(raw: string | null): BagItem[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const out: BagItem[] = [];
    for (const row of data) {
      if (!row || typeof row !== "object") continue;
      const id = (row as BagItem).id;
      if (typeof id !== "string" || !id) continue;
      const size = (row as BagItem).size;
      const qty = Number((row as BagItem).qty);
      out.push({
        id,
        ...(typeof size === "string" && size ? { size } : {}),
        qty: clamp(Number.isFinite(qty) ? Math.floor(qty) : 1),
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [lastAdded, setLastAdded] = useState<LastAdded>(null);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    try {
      setItems(parse(localStorage.getItem(STORAGE_KEY)));
    } catch { /* Storage may be disabled. */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  // Quick adds await an explicit size in the drawer.
  const add = useCallback((ids: string[]) => {
    if (!ids.length) return;
    setItems((cur) => {
      const next = cur.map((i) => ({ ...i }));
      for (const id of ids) {
        const hit = next.find((i) => sameLine(i, id));
        if (hit) hit.qty = clamp(hit.qty + 1);
        else next.push({ id, qty: 1 });
      }
      return next;
    });
    const last = ids[ids.length - 1];
    setLastAdded((p) => ({ id: last, n: (p?.n ?? 0) + 1 }));
  }, []);

  const addItem = useCallback((id: string, size?: string) => {
    if (!id) return;
    setItems((cur) => {
      const next = cur.map((i) => ({ ...i }));
      const hit = next.find((i) => sameLine(i, id, size));
      if (hit) hit.qty = clamp(hit.qty + 1);
      else next.push(size ? { id, size, qty: 1 } : { id, qty: 1 });
      return next;
    });
    setLastAdded((p) => ({ id, size, n: (p?.n ?? 0) + 1 }));
  }, []);

  const chooseSize = useCallback((id: string, previous: string | undefined, size: string) => {
    setItems(cur => {
      const source = cur.find(i => sameLine(i, id, previous));
      if (!source || previous === size) return cur;
      const dest = cur.find(i => sameLine(i, id, size));
      if (!dest) return cur.map(i => i === source ? { ...i, size } : i);
      if (source.qty + dest.qty > MAX_QTY) return cur;
      return cur.filter(i => i !== source).map(i => i === dest ? { ...i, qty: i.qty + source.qty } : i);
    });
  }, []);

  const remove = useCallback((id: string, size?: string) => {
    setItems(cur => cur.filter(i => !sameLine(i, id, size)));
  }, []);

  // qty <= 0 removes the line.
  const setQty = useCallback((id: string, qty: number, size?: string) => {
    const n = Math.floor(Number(qty));
    setItems((cur) => {
      if (!Number.isFinite(n) || n <= 0) return cur.filter((i) => !sameLine(i, id, size));
      return cur.map((i) => (sameLine(i, id, size) ? { ...i, qty: clamp(n) } : i));
    });
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotalIds = items.map((i) => i.id);

  return (
    <Ctx.Provider value={{ items, count, subtotalIds, lastAdded, add, addItem, chooseSize, remove, setQty, clear }}>
      {children}
    </Ctx.Provider>
  );
}

export const useBag = () => useContext(Ctx);
