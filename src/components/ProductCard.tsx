"use client";
import Image from "next/image";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import { Link } from "@/i18n/navigation";
import { Expand, Plus } from "./Icons";

export default function ProductCard({
  p,
  priority,
  onQuickView,
}: {
  p: Product;
  priority?: boolean;
  onQuickView?: (id: string) => void;
}) {
  const locale = useLocale();
  const t = useTranslations("product");
  const tq = useTranslations("quick");
  const { add } = useBag();
  const sold = p.stock <= 0;
  const name = pick(p.name, locale);

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-white">
        <Link href={`/product/${p.slug}`} aria-label={name} className="absolute inset-0 z-10">
          <Image
            src={p.image}
            alt={name}
            fill
            sizes="(min-width:1024px) 25vw, 50vw"
            priority={priority}
            className={`object-cover transition-all duration-500 ${sold ? "opacity-70 grayscale" : "group-hover:opacity-0"}`}
          />
          <Image
            src={p.lookImage}
            alt=""
            fill
            sizes="(min-width:1024px) 25vw, 50vw"
            aria-hidden
            className="object-cover object-top opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        </Link>

        {p.badge && !sold && (
          <span
            className={`eyebrow pointer-events-none absolute start-3 top-3 z-20 px-2 py-1 ${
              p.badge === "drop" ? "bg-purple text-white" : "bg-forest text-sand"
            }`}
          >
            {p.badge === "drop" ? "Drop 01" : t("new")}
          </span>
        )}
        {sold && <span className="eyebrow pointer-events-none absolute start-3 top-3 z-20 bg-purple px-2 py-1 text-white">{t("soldOut")}</span>}
        {!sold && p.stock <= 5 && (
          <span className="eyebrow pointer-events-none absolute bottom-3 start-3 z-20 bg-ink/85 px-2 py-1 text-sand">
            {t("lowStock", { n: p.stock })}
          </span>
        )}

        <div className="absolute bottom-3 end-3 z-20 flex items-center gap-2">
          {onQuickView && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => onQuickView(p.id)}
              aria-label={`${tq("quickView")} — ${name}`}
              className="grid size-11 translate-y-2 place-items-center bg-paper/95 text-ink opacity-0 shadow-sm transition-all duration-300 hover:bg-forest hover:text-sand group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100"
            >
              <Expand className="size-4" />
            </motion.button>
          )}
          {!sold && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              aria-label={`${t("add")} — ${name}`}
              onClick={() => add([p.id])}
              className="grid size-11 translate-y-2 place-items-center bg-paper/95 text-ink opacity-0 shadow-sm transition-all duration-300 hover:bg-forest hover:text-sand group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100"
            >
              <Plus className="size-4" />
            </motion.button>
          )}
        </div>
      </div>

      <div className="flex items-start justify-between gap-3 pt-3">
        <div className="min-w-0">
          <h3 className="truncate text-[14px] font-medium">
            <Link href={`/product/${p.slug}`} className="transition-colors hover:text-forest/70">
              {name}
            </Link>
          </h3>
          <p className="eyebrow mt-1 text-ink/45">{pick(p.color, locale)}</p>
        </div>
        <p className="shrink-0 text-[14px] tabular-nums">{money(p.price, locale)}</p>
      </div>
    </motion.article>
  );
}
