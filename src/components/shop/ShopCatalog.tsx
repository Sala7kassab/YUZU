"use client";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { Product } from "@/lib/content/types";
import ProductCard from "@/components/ProductCard";
import QuickView from "./QuickView";

type Cat = "all" | "tops" | "bottoms";
type Sort = "new" | "low" | "high";

export default function ShopCatalog({ products }: { products: Product[] }) {
  const t = useTranslations("shop");
  const [cat, setCat] = useState<Cat>("all");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState<Sort>("new");
  const [quick, setQuick] = useState<string | null>(null);

  const list = useMemo(() => {
    let l = products.filter((p) => cat === "all" || p.category === cat);
    if (inStock) l = l.filter((p) => p.stock > 0);
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    return l;
  }, [products, cat, inStock, sort]);

  const quickProduct = quick ? products.find((p) => p.id === quick) ?? null : null;

  const cats: { id: Cat; label: string }[] = [
    { id: "all", label: t("all") },
    { id: "tops", label: t("tops") },
    { id: "bottoms", label: t("bottoms") },
  ];

  return (
    <section className="bg-paper pb-24">
      <div className="sticky top-16 z-30 border-y border-ink/10 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-5 py-3 md:px-10">
          <div className="flex items-center gap-1">
            {cats.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                aria-pressed={cat === c.id}
                className={`relative h-9 px-4 text-[12px] font-medium transition-colors ${
                  cat === c.id ? "text-sand" : "text-ink/60 hover:text-ink"
                }`}
              >
                {cat === c.id && (
                  <motion.span
                    layoutId="shop-cat"
                    className="absolute inset-0 bg-forest"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <span className="relative">{c.label}</span>
              </button>
            ))}
          </div>

          <div className="ms-auto flex items-center gap-3">
            <button
              onClick={() => setInStock(!inStock)}
              aria-pressed={inStock}
              className={`h-9 border px-3 text-[12px] transition-colors ${
                inStock ? "border-forest bg-forest text-sand" : "border-ink/15 text-ink/65 hover:border-ink/40"
              }`}
            >
              {t("inStock")}
            </button>
            <label className="flex items-center gap-2 text-[12px] text-ink/55">
              <span className="max-md:sr-only">{t("sort")}</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-9 border border-ink/15 bg-paper px-2 text-[12px] text-ink outline-none focus:border-forest"
              >
                <option value="new">{t("newest")}</option>
                <option value="low">{t("priceAsc")}</option>
                <option value="high">{t("priceDesc")}</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1600px] px-5 pt-6 md:px-10">
        <p className="text-[12px] tabular-nums text-ink/45">{t("results", { n: list.length })}</p>

        <motion.div layout className="mt-4 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.map((p, i) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <ProductCard p={p} priority={i < 2} onQuickView={setQuick} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && <p className="py-24 text-center text-[14px] text-ink/50">{t("empty")}</p>}
      </div>

      <QuickView product={quickProduct} onClose={() => setQuick(null)} />
    </section>
  );
}
