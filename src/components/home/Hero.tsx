"use client";
import Image from "next/image";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { Section } from "@/lib/content/types";
import { pick } from "@/lib/i18n";
import { Arrow } from "../Icons";
import { ButtonLink } from "@/components/ui/Button";

type D = Extract<Section, { type: "hero" }>["data"];
const ease = [0.22, 1, 0.36, 1] as const;
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='120' height='120' filter='url(%23n)'/></svg>\")";

function useDropTime(to: string) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    const deadline = Date.parse(to);
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      const remaining = Number.isFinite(deadline) ? Math.max(0, deadline - Date.now()) : 0;
      setLeft(Math.ceil(remaining / 1000) * 1000);
      if (remaining > 0) timer = setTimeout(tick, Math.min(1000, remaining));
    }
    tick();
    return () => clearTimeout(timer);
  }, [to]);
  return left;
}

function Countdown({ left }: { left: number }) {
  const h = Math.floor(left / 36e5), m = Math.floor((left % 36e5) / 6e4), s = Math.floor((left % 6e4) / 1e3);
  return <span className="tabular-nums" dir="ltr">{[h, m, s].map((n) => String(n).padStart(2, "0")).join(":")}</span>;
}

export default function Hero({ data, brand }: { data: D; brand: string }) {
  const left = useDropTime(data.dropEndsAt);
  const locale = useLocale();
  const t = useTranslations("drop");
  const reduce = useReducedMotion();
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
    if (e.pointerType !== "mouse" || reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  const lines = pick(data.headline, locale).split("\n");
  // A dashboard-uploaded hero clip plays full-bleed; the cut-out still is the poster/fallback.
  const hasVideo = !!data.video && !reduce;

  return (
    <section id="top" ref={ref} onPointerMove={onMove}
      className="relative h-[100svh] min-h-[620px] overflow-hidden bg-sand text-forest [perspective:1200px]">
      {hasVideo && (
        <>
          <motion.video style={{ y: imgY, scale: imgScale }} aria-label={pick(data.dropLabel, locale)}
            className="absolute inset-0 size-full object-cover" autoPlay muted loop playsInline preload="metadata" poster={data.image}>
            <source src={data.video} type="video/mp4" />
          </motion.video>
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(232,220,196,0.94)_0%,rgba(232,220,196,0.84)_40%,rgba(232,220,196,0.06)_68%,rgba(232,220,196,0.65)_100%)] md:bg-[linear-gradient(90deg,rgba(232,220,196,0.94)_0%,rgba(232,220,196,0.55)_42%,rgba(232,220,196,0)_68%)]" />
        </>
      )}

      {/* wordmark behind the product */}
      <motion.div style={{ y: wordY }} className="pointer-events-none absolute inset-x-0 bottom-[3vh] flex justify-center overflow-hidden" aria-hidden dir="ltr">
        {brand.split("").map((c, i) => (
          <motion.span key={i} className="display block text-[clamp(84px,24vw,560px)] md:text-[clamp(120px,30vw,560px)] [font-stretch:125%] leading-[0.8] [text-transform:uppercase]"
            initial={{ y: "105%" }} animate={{ y: "0%" }} transition={{ duration: 1.1, delay: 0.15 + i * 0.08, ease }}>
            {c}
          </motion.span>
        ))}
      </motion.div>

      {/* floating product (used until a hero clip is uploaded) */}
      {!hasVideo && (
        <motion.div style={{ y: imgY, scale: imgScale, rotateX: rx, rotateY: ry }}
          className="absolute left-1/2 top-[67%] w-[min(50vw,34svh,440px)] -translate-x-1/2 -translate-y-1/2 md:top-[52%] md:w-[min(34vw,62svh,440px)]"
          initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 0.5, ease }}>
          <motion.div animate={reduce ? undefined : { y: [0, -14, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
            <Image src={data.image} alt={pick(data.dropLabel, locale)} width={761} height={1157} priority
              sizes="(min-width: 768px) 440px, 50vw"
              className="h-auto w-full drop-shadow-[0_40px_50px_rgba(18,38,26,0.35)]" />
          </motion.div>
        </motion.div>
      )}

      {/* film grain + edge label */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[5] opacity-[0.05] mix-blend-multiply" style={{ backgroundImage: GRAIN }} />
      <div aria-hidden className="pointer-events-none absolute end-6 top-1/2 z-[6] hidden -translate-y-1/2 text-[10px] tracking-[0.35em] text-forest/40 md:block [writing-mode:vertical-rl]">
        DROP 01 — FALL / WINTER 26
      </div>

      {/* copy */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1600px] flex-col ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] pt-24 md:ps-[max(2.5rem,env(safe-area-inset-left))] md:pe-[max(2.5rem,env(safe-area-inset-right))] md:pt-28">
        <motion.p className="eyebrow max-md:mt-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>{pick(data.eyebrow, locale)}</motion.p>
        <h1 className="display mt-4 max-w-[12ch] text-[clamp(34px,5.2vw,84px)]">
          {lines.map((l, i) => (
            <span key={i} className="block overflow-hidden pb-[0.06em]">
              <motion.span className="block" initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 1, delay: 0.35 + i * 0.1, ease }}>{l}</motion.span>
            </span>
          ))}
        </h1>
        <motion.div className="mt-5 max-w-[34ch] text-[15px] leading-relaxed text-forest" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
          {pick(data.sub, locale)}
        </motion.div>
        <motion.div className="mt-7 w-fit" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }}>
          <ButtonLink href="/#looks" icon={<Arrow className="size-4 rtl:rotate-180" />}>
            {pick(data.cta, locale)}
          </ButtonLink>
        </motion.div>

        {/* live drop — purple accent */}
        {left > 0 && <motion.div className="max-w-[calc(100%-2.5rem)] max-md:gap-2 max-md:px-2 absolute end-[max(1.25rem,env(safe-area-inset-right))] top-[calc(env(safe-area-inset-top)+76px)] md:static md:mb-[max(24px,env(safe-area-inset-bottom))] md:mt-auto flex w-fit items-center gap-3 self-end bg-ink/90 px-4 py-3 text-[12px] text-sand backdrop-blur"
          initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.4 }}>
          <span className="relative flex size-2">
            <span className="absolute inset-0 rounded-full bg-purple [animation:ping-soft_1.6s_ease-out_infinite]" />
            <span className="relative size-2 rounded-full bg-purple" />
          </span>
          <span className="eyebrow text-purple">{t("live")}</span>
          <span className="min-w-0 truncate">{pick(data.dropLabel, locale)} · {t("endsIn")}</span>
          <Countdown left={left} />
        </motion.div>}
      </div>
    </section>
  );
}
