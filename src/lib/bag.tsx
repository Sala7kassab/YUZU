"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

// Client bag holds ids + qty only. Prices/totals are computed on the server at checkout (P3).
type Item = { id: string; qty: number };
type Bag = { items: Item[]; count: number; add: (ids: string[]) => void };
const Ctx = createContext<Bag>({ items: [], count: 0, add: () => {} });

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem("yuzu-bag") || "[]")); } catch {}
  }, []);
  const add = useCallback((ids: string[]) => {
    setItems((cur) => {
      const next = [...cur];
      for (const id of ids) {
        const hit = next.find((i) => i.id === id);
        if (hit) hit.qty += 1; else next.push({ id, qty: 1 });
      }
      localStorage.setItem("yuzu-bag", JSON.stringify(next));
      return next;
    });
  }, []);
  return <Ctx.Provider value={{ items, count: items.reduce((s, i) => s + i.qty, 0), add }}>{children}</Ctx.Provider>;
}
export const useBag = () => useContext(Ctx);
