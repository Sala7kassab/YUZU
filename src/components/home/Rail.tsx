"use client";
import Image from "next/image";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useRef } from "react";
import type { L, Product } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import { Arrow } from "../Icons";

// Pinned dark section: products slide horizontally as you scroll, active one scales up.
export default function Rail({ eyebrow, products }: { eyebrow: L; products: Product[] }) {
  const locale = useLocale();
  const t = useTranslations("product");
  const { add } = useBag();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const n = products.length;
  const active = useTransform(scrollYProgress, (v) => Math.min(n - 1, Math.max(0, Math.floor(v * n))));
  // snap slide-by-slide with a spring instead of a continuous slide
  const sx = useSpring(useTransform(active, (a) => -a * 100), { stiffness: 120, damping: 22 });
  // % of the track's own width — the track is exactly one slide wide, so each step
  // moves one slide without ever depending on vw (which includes the notch area).
  const x = useTransform(sx, (v) => `${v}%`);

  return (
    <section ref={ref} className="section-dark relative h-[380vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        <div className="z-10 flex items-end justify-between px-5 pb-6 pt-24 md:px-10">
          <p className="eyebrow text-purple">{pick(eyebrow, locale)}</p>
          <ProgressDots count={n} active={active} />
        </div>
        <motion.div style={{ x }} className="flex flex-1" dir="ltr">
          {products.map((p, i) => <Slide key={p.id} p={p} index={i} active={active} />)}
        </motion.div>
        <div className="flex items-center justify-center gap-2 pb-[max(28px,env(safe-area-inset-bottom))] text-sand/50">
          <span className="eyebrow">{t("shopNow")}</span>
          <Arrow className="size-4 rtl:rotate-180" />
        </div>
      </div>
    </section>
  );

  function Slide({ p, index }: { p: Product; index: number; active: typeof active }) {
    const sold = p.stock <= 0;
    const img = p.floatImage ?? p.image;
    return (
      <div className="flex h-full w-full shrink-0 basis-full items-center" dir={locale === "ar" ? "rtl" : "ltr"}>
        <div className="mx-auto grid w-full max-w-[1400px] items-center gap-6 px-5 md:grid-cols-2 md:px-10">
          <div className="order-2 md:order-1">
            <motion.p className="text-[12px] tabular-nums text-sand/40" dir="ltr">{String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</motion.p>
            <h3 className="display mt-2 text-[clamp(38px,7vw,96px)] text-sand">{pick(p.name, locale)}</h3>
            <p className="mt-3 text-[14px] text-sand/60">{pick(p.color, locale)} · {money(p.price, locale)}</p>
            <button disabled={sold} onClick={() => add([p.id])}
              className="mt-6 inline-flex items-center gap-3 bg-sand px-6 py-4 text-[13px] font-semibold text-forest-900 transition-colors hover:bg-white disabled:opacity-40">
              {sold ? t("soldOut") : t("add")}
              {!sold && <Arrow className="size-4 rtl:rotate-180" />}
            </button>
          </div>
          <div className="relative order-1 mx-auto aspect-[4/5] w-[min(100%,46svh)] md:order-2 md:w-full md:max-w-[520px]">
            <Image src={img} alt={pick(p.name, locale)} fill sizes="(min-width:768px) 42vw, 90vw"
              className="object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.4)]" />
          </div>
        </div>
      </div>
    );
  }
}

function ProgressDots({ count, active }: { count: number; active: import("motion/react").MotionValue<number> }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: count }).map((_, i) => (
        <Dot key={i} i={i} active={active} />
      ))}
    </div>
  );
}
function Dot({ i, active }: { i: number; active: import("motion/react").MotionValue<number> }) {
  const w = useTransform(active, (v) => (Math.round(v) === i ? 28 : 8));
  const o = useTransform(active, (v) => (Math.round(v) === i ? 1 : 0.35));
  return <motion.span style={{ width: w, opacity: o }} className="h-1 rounded-full bg-sand" />;
}
