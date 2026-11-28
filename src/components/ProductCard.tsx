"use client";
import Image from "next/image";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import type { Product } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import { Plus } from "./Icons";

export default function ProductCard({ p, priority }: { p: Product; priority?: boolean }) {
  const locale = useLocale();
  const t = useTranslations("product");
  const { add } = useBag();
  const sold = p.stock <= 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="group">
      <a href="#" className="relative block aspect-[3/4] overflow-hidden bg-white">
        <Image src={p.image} alt={pick(p.name, locale)} fill sizes="(min-width:1024px) 25vw, 50vw" priority={priority}
          className={`object-cover transition-opacity duration-500 ${sold ? "opacity-70 grayscale" : "group-hover:opacity-0"}`} />
        <Image src={p.lookImage} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" aria-hidden
          className="object-cover object-top opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        {p.badge && !sold && (
          <span className={`eyebrow absolute start-3 top-3 px-2 py-1 ${p.badge === "drop" ? "bg-purple text-white" : "bg-forest text-sand"}`}>
            {p.badge === "drop" ? "Drop 01" : t("new")}
          </span>
        )}
        {sold && <span className="eyebrow absolute start-3 top-3 bg-purple px-2 py-1 text-white">{t("soldOut")}</span>}
        {!sold && p.stock <= 5 && <span className="eyebrow absolute bottom-3 start-3 bg-ink/85 px-2 py-1 text-sand">{t("lowStock", { n: p.stock })}</span>}
        {!sold && (
          <motion.button whileTap={{ scale: 0.9 }} aria-label={`${t("add")} — ${pick(p.name, locale)}`}
            onClick={(e) => { e.preventDefault(); add([p.id]); }}
            className="absolute bottom-3 end-3 grid size-11 translate-y-2 place-items-center bg-paper text-ink opacity-0 transition-all duration-300 hover:bg-forest hover:text-sand group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100">
            <Plus className="size-4" />
          </motion.button>
        )}
      </a>
      <div className="flex items-start justify-between gap-3 pt-3">
        <div className="min-w-0">
          <h3 className="truncate text-[14px] font-medium">{pick(p.name, locale)}</h3>
          <p className="eyebrow mt-1 text-ink/45">{pick(p.color, locale)}</p>
        </div>
        <p className="shrink-0 text-[14px] tabular-nums">{money(p.price, locale)}</p>
      </div>
    </motion.article>
  );
}
