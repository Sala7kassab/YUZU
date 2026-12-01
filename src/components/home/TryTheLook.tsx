"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { L, Look, Product } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import { Arrow, Plus } from "../Icons";

export default function TryTheLook({ title, sub, looks, products }: { title: L; sub: L; looks: Look[]; products: Product[] }) {
  const locale = useLocale();
  const t = useTranslations("look");
  const tp = useTranslations("product");
  const { add } = useBag();
  const [active, setActive] = useState(0);
  const [focus, setFocus] = useState<string | null>(null);
  const n = looks.length;
  const dir = locale === "ar" ? -1 : 1;
  const look = looks[active];
  const items = look.hotspots.map((h) => products.find((p) => p.id === h.productId)).filter((p): p is Product => !!p);
  const available = items.filter((p) => p.stock > 0);
  const total = available.reduce((s, p) => s + p.price, 0);
  const bundle = Math.round(total * (1 - look.bundleDiscount / 100));
  const go = (d: number) => { setActive((a) => (a + d + n) % n); setFocus(null); };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(document.activeElement as HTMLElement)?.closest?.("#looks")) return;
      if (e.key === "ArrowRight") go(dir);
      if (e.key === "ArrowLeft") go(-dir);
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  });

  return (
    <section id="looks" className="scroll-mt-16 bg-white text-ink">
      <div className="mx-auto grid max-w-[1600px] border-b border-ink/10 lg:grid-cols-[1fr_400px]">
        {/* stage */}
        <div className="relative overflow-hidden px-5 pt-16 md:px-10 lg:pt-24">
          <div className="flex items-end justify-between gap-6">
            <div>
              <h2 className="display text-[clamp(40px,6vw,92px)]">{pick(title, locale)}</h2>
              <p className="mt-3 max-w-[40ch] text-[13px] text-ink/60">{pick(sub, locale)}</p>
            </div>
            <div className="hidden shrink-0 items-center gap-2 md:flex">
              <span className="me-3 text-[12px] tabular-nums text-ink/50" dir="ltr">{String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
              <button onClick={() => go(-1)} aria-label={t("prev")} className="grid size-11 place-items-center border border-ink/15 transition-colors hover:bg-ink hover:text-paper"><Arrow className="size-4 rotate-180 rtl:rotate-0" /></button>
              <button onClick={() => go(1)} aria-label={t("next")} className="grid size-11 place-items-center border border-ink/15 transition-colors hover:bg-ink hover:text-paper"><Arrow className="size-4 rtl:rotate-180" /></button>
            </div>
          </div>

          <motion.div className="relative mt-4 h-[min(68svh,700px)] min-h-[420px] cursor-grab touch-pan-y active:cursor-grabbing"
            drag="x" dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={0.15} dragSnapToOrigin
            onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 50) go(i.offset.x < 0 ? dir : -dir); }}>
            {looks.map((l, i) => {
              let o = i - active;
              if (o > n / 2) o -= n;
              if (o < -n / 2) o += n;
              const abs = Math.abs(o);
              const isActive = o === 0;
              return (
                <motion.div key={l.id} className="absolute bottom-0 left-1/2 aspect-[3/4] h-full"
                  initial={false}
                  animate={{ x: `${-50 + o * dir * 78}%`, scale: isActive ? 1 : 0.8, opacity: abs > 1 ? 0 : isActive ? 1 : 0.55, filter: `blur(${isActive ? 0 : 5}px)`, zIndex: 10 - abs }}
                  transition={{ type: "spring", stiffness: 140, damping: 24 }}
                  style={{ transformOrigin: "50% 100%" }}
                  onClick={() => !isActive && (setActive(i), setFocus(null))}>
                  <Image src={l.image} alt={pick(l.title, locale)} fill sizes="(min-width: 1024px) 40vw, 80vw" draggable={false}
                    className="select-none object-cover mix-blend-multiply" priority={i === 0} />
                  {isActive && l.hotspots.map((h, k) => {
                    const p = products.find((x) => x.id === h.productId);
                    if (!p) return null;
                    const on = focus === p.id;
                    return (
                      <motion.button key={h.productId} aria-label={t("hotspot", { name: pick(p.name, locale) })}
                        className="absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center"
                        style={{ left: `${h.x}%`, top: `${h.y}%` }}
                        initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.35 + k * 0.1 }}
                        onClick={(e) => { e.stopPropagation(); setFocus(on ? null : p.id); }}>
                        <span className="absolute size-3 rounded-full bg-paper [animation:ping-soft_2s_ease-out_infinite]" />
                        <span className={`relative size-3.5 rounded-full border-2 border-paper shadow-[0_0_0_1px_rgba(15,26,19,.25)] transition-colors ${on ? "bg-forest" : "bg-paper"}`} />
                      </motion.button>
                    );
                  })}
                </motion.div>
              );
            })}
            <div className="pointer-events-none absolute inset-x-[15%] bottom-0 h-6 rounded-[50%] bg-ink/10 blur-xl" />
          </motion.div>
        </div>

        {/* panel */}
        <aside className="flex flex-col border-ink/10 lg:border-s">
          <div className="flex items-center justify-between px-5 pb-4 pt-8 md:px-8 lg:pt-24">
            <p className="text-[15px] font-medium">{t("inThisLook")}</p>
            <div className="flex gap-2 md:hidden">
              <button onClick={() => go(-1)} aria-label={t("prev")} className="grid size-10 place-items-center border border-ink/15"><Arrow className="size-4 rotate-180 rtl:rotate-0" /></button>
              <button onClick={() => go(1)} aria-label={t("next")} className="grid size-10 place-items-center border border-ink/15"><Arrow className="size-4 rtl:rotate-180" /></button>
            </div>
          </div>
          <div className="relative min-h-[240px] flex-1 px-5 md:px-8">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.ul key={look.id} className="divide-y divide-ink/10 border-t border-ink/10"
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.35 }}>
                {items.map((p, i) => {
                  const sold = p.stock <= 0;
                  return (
                    <li key={p.id} className={`flex items-center gap-4 py-4 transition-colors duration-300 ${focus === p.id ? "bg-sand-50" : ""}`}>
                      <span className="w-4 text-[11px] tabular-nums text-ink/40">{i + 1}</span>
                      <div className="relative h-[92px] w-[74px] shrink-0 overflow-hidden bg-white">
                        <Image src={p.image} alt="" fill sizes="74px" className="object-cover mix-blend-multiply" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="eyebrow text-ink/45">YUZU · {pick(p.color, locale)}</p>
                        <p className="mt-1 truncate text-[14px] font-medium">{pick(p.name, locale)}</p>
                        <p className="mt-1 text-[13px] tabular-nums">
                          {sold ? <span className="font-semibold text-purple">{tp("soldOut")}</span> : money(p.price, locale)}
                          {!sold && p.stock <= 5 && <span className="ms-2 text-[11px] text-purple">{tp("lowStock", { n: p.stock })}</span>}
                        </p>
                      </div>
                      <motion.button whileTap={{ scale: 0.85 }} disabled={sold} onClick={() => add([p.id])} aria-label={`${tp("add")} — ${pick(p.name, locale)}`}
                        className="grid size-10 place-items-center border border-ink/15 transition-colors hover:bg-forest hover:text-sand disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink">
                        <Plus className="size-4" />
                      </motion.button>
                    </li>
                  );
                })}
              </motion.ul>
            </AnimatePresence>
          </div>
          {available.length > 1 && (
            <div className="mt-6 border-t border-ink/10 px-5 py-6 md:px-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[14px] font-medium">{t("complete")}</p>
                  <p className="mt-1 text-[12px] text-ink/55">{t("save", { n: available.length, p: look.bundleDiscount })}</p>
                </div>
                <div className="text-end tabular-nums">
                  <p className="text-[12px] text-ink/40 line-through">{money(total, locale)}</p>
                  <p className="text-[18px] font-semibold">{money(bundle, locale)}</p>
                </div>
              </div>
              <motion.button whileTap={{ scale: 0.98 }} onClick={() => add(available.map((p) => p.id))}
                className="mt-4 w-full bg-forest py-4 text-[13px] font-semibold text-sand transition-colors hover:bg-forest-900">
                {t("addAll")}
              </motion.button>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
