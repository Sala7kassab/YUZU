"use client";
import Image from "next/image";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { Section } from "@/lib/content/types";
import { pick } from "@/lib/i18n";
import { Arrow } from "../Icons";

type D = Extract<Section, { type: "hero" }>["data"];
const ease = [0.22, 1, 0.36, 1] as const;

function Countdown({ to }: { to: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(to).getTime() - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [to]);
  if (left === null) return <span className="tabular-nums opacity-0">00:00:00</span>;
  const h = Math.floor(left / 36e5), m = Math.floor((left % 36e5) / 6e4), s = Math.floor((left % 6e4) / 1e3);
  return <span className="tabular-nums" dir="ltr">{[h, m, s].map((n) => String(n).padStart(2, "0")).join(":")}</span>;
}

export default function Hero({ data, brand }: { data: D; brand: string }) {
  const locale = useLocale();
  const t = useTranslations("drop");
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "-18%"]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const wordY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);

  // cursor tilt (desktop), springs keep it soft
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-1, 1], [6, -6]), { stiffness: 80, damping: 18 });
  const ry = useSpring(useTransform(mx, [-1, 1], [-8, 8]), { stiffness: 80, damping: 18 });
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  const lines = pick(data.headline, locale).split("\n");

  return (
    <section id="top" ref={ref} onPointerMove={onMove}
      className="relative h-[100dvh] min-h-[620px] overflow-hidden bg-sand text-forest [perspective:1200px]">
      {/* wordmark behind the product */}
      <motion.div style={{ y: wordY }} className="pointer-events-none absolute inset-x-0 bottom-[3vh] flex justify-center overflow-hidden" aria-hidden dir="ltr">
        {brand.split("").map((c, i) => (
          <motion.span key={i} className="display block text-[clamp(84px,24vw,560px)] md:text-[clamp(120px,30vw,560px)] [font-stretch:125%] leading-[0.8] [text-transform:uppercase]"
            initial={{ y: "105%" }} animate={{ y: "0%" }} transition={{ duration: 1.1, delay: 0.15 + i * 0.08, ease }}>
            {c}
          </motion.span>
        ))}
      </motion.div>

      {/* floating product */}
      <motion.div style={{ y: imgY, scale: imgScale, rotateX: rx, rotateY: ry }}
        className="absolute left-1/2 top-[67%] w-[min(50vw,34dvh,440px)] -translate-x-1/2 -translate-y-1/2 md:top-[52%] md:w-[min(34vw,62vh,440px)]"
        initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 0.5, ease }}>
        <motion.div animate={{ y: [0, -14, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
          <Image src={data.image} alt={pick(data.dropLabel, locale)} width={761} height={1157} priority
            sizes="(min-width: 768px) 440px, 50vw"
            className="h-auto w-full drop-shadow-[0_40px_50px_rgba(18,38,26,0.35)]" />
        </motion.div>
      </motion.div>

      {/* copy */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col px-5 pt-24 md:px-10 md:pt-28">
        <motion.p className="eyebrow max-md:mt-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>{pick(data.eyebrow, locale)}</motion.p>
        <h1 className="display mt-4 max-w-[12ch] text-[clamp(34px,5.2vw,84px)]">
          {lines.map((l, i) => (
            <span key={i} className="block overflow-hidden pb-[0.06em]">
              <motion.span className="block" initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 1, delay: 0.35 + i * 0.1, ease }}>{l}</motion.span>
            </span>
          ))}
        </h1>
        <motion.div className="mt-5 max-w-[34ch] text-[15px] leading-relaxed text-forest/75" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
          {pick(data.sub, locale)}
        </motion.div>
        <motion.a href="#looks" className="group mt-7 inline-flex w-fit items-center gap-3 bg-forest px-6 py-4 text-[13px] font-semibold text-sand"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} whileTap={{ scale: 0.97 }}>
          {pick(data.cta, locale)}
          <Arrow className="size-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </motion.a>

        {/* live drop — purple accent */}
        <motion.div className="absolute end-5 top-[calc(env(safe-area-inset-top)+76px)] md:static md:mb-[max(24px,env(safe-area-inset-bottom))] md:mt-auto flex w-fit items-center gap-3 self-end bg-ink/90 px-4 py-3 text-[12px] text-sand backdrop-blur"
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.4 }}>
          <span className="relative flex size-2">
            <span className="absolute inset-0 rounded-full bg-purple [animation:ping-soft_1.6s_ease-out_infinite]" />
            <span className="relative size-2 rounded-full bg-purple" />
          </span>
          <span className="eyebrow text-purple">{t("live")}</span>
          <span className="opacity-70">{pick(data.dropLabel, locale)} · {t("endsIn")}</span>
          <Countdown to={data.dropEndsAt} />
        </motion.div>
      </div>
    </section>
  );
}
