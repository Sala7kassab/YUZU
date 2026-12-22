"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { L, Product, SiteSettings } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { Check, Close, Plus, Rotate } from "@/components/Icons";
import Spin360 from "./Spin360";

export default function ProductView({
  p,
  guide,
  note,
}: {
  p: Product;
  guide: SiteSettings["sizeGuide"];
  note: L;
}) {
  const locale = useLocale();
  const t = useTranslations("pdp");
  const tp = useTranslations("product");
  const { addItem } = useBag();

  const sold = p.stock <= 0;
  const shots = [p.image, p.lookImage, ...(p.floatImage ? [p.floatImage] : [])];
  const [shot, setShot] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [need, setNeed] = useState(false);
  const [added, setAdded] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  // Sticky bar only after the main add button scrolls off the top (no flash on load).
  useEffect(() => {
    const onScroll = () => {
      const el = addRef.current;
      setShowBar(!!el && el.getBoundingClientRect().bottom < 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // lock the page while the size guide is open
  useEffect(() => {
    if (!guideOpen) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingInlineEnd;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingInlineEnd = `${gap}px`;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingInlineEnd = prevPadding;
    };
  }, [guideOpen]);

  const onAdd = () => {
    if (sold) return;
    if (p.sizes.length && !size) {
      setNeed(true);
      return;
    }
    addItem(p.id, size ?? undefined);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  const addLabel = sold ? tp("soldOut") : added ? tp("added") : tp("add");

  return (
    <div className="bg-paper text-ink">
      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <nav className="flex items-center gap-2 py-6 text-[12px] text-ink/50">
          <Link href="/shop" className="transition-colors hover:text-ink">
            {t("back")}
          </Link>
          <span aria-hidden>/</span>
          <span className="truncate text-ink/70">{pick(p.name, locale)}</span>
        </nav>

        <div className="grid gap-10 pb-24 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          {/* gallery */}
          <div className="min-w-0">
            {shot === 0 ? (
              <Spin360 frames={p.spin} image={p.image} alt={pick(p.name, locale)} priority />
            ) : (
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-white">
                <Image
                  src={shots[shot]}
                  alt={pick(p.name, locale)}
                  fill
                  sizes="(min-width: 1024px) 52vw, 100vw"
                  priority
                  className="object-cover object-top"
                />
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => setShot(0)}
                aria-label="360"
                aria-pressed={shot === 0}
                className={`relative grid h-16 w-14 shrink-0 place-items-center overflow-hidden border bg-white transition-colors ${
                  shot === 0 ? "border-forest" : "border-ink/10 hover:border-ink/30"
                }`}
              >
                <Rotate className="size-5 text-forest" />
              </button>
              {shots.slice(1).map((src, i) => {
                const index = i + 1;
                return (
                  <button
                    key={src}
                    onClick={() => setShot(index)}
                    aria-pressed={shot === index}
                    className={`relative h-16 w-14 shrink-0 overflow-hidden border bg-white transition-colors ${
                      shot === index ? "border-forest" : "border-ink/10 hover:border-ink/30"
                    }`}
                  >
                    <Image src={src} alt="" fill sizes="56px" className="object-cover object-top" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* info */}
          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <p className="eyebrow text-ink/45">YUZU · {pick(p.color, locale)}</p>
            <h1 className="display mt-3 text-[clamp(36px,4.6vw,64px)]">{pick(p.name, locale)}</h1>

            <div className="mt-4 flex items-center gap-3">
              <p className="text-[18px] tabular-nums">{money(p.price, locale)}</p>
              <span className="size-3 rounded-full border border-ink/15" style={{ background: p.colorHex }} aria-hidden />
              {sold ? (
                <span className="eyebrow bg-purple px-2 py-1 text-white">{tp("soldOut")}</span>
              ) : p.stock <= 5 ? (
                <span className="eyebrow text-purple">{tp("lowStock", { n: p.stock })}</span>
              ) : null}
            </div>

            <p className="mt-6 max-w-[46ch] text-[14px] leading-relaxed text-ink/70">{pick(p.description, locale)}</p>

            <div className="mt-8">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium">{t("size")}</p>
                <button onClick={() => setGuideOpen(true)} className="text-[12px] text-ink/55 underline underline-offset-4 transition-colors hover:text-ink">
                  {t("sizeGuide")}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {p.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setSize(s);
                      setNeed(false);
                    }}
                    disabled={p.sizeStock?.[s] === 0}
                    style={{ opacity: p.sizeStock?.[s] === 0 ? 0.4 : 1 }}
                    aria-pressed={size === s}
                    className={`relative h-11 min-w-12 border px-3 text-[13px] transition-colors ${
                      size === s ? "border-forest text-sand" : "border-ink/15 text-ink hover:border-ink/40"
                    }`}
                  >
                    {size === s && (
                      <motion.span
                        layoutId={`pdp-size-${p.id}`}
                        className="absolute inset-0 bg-forest"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative">{s}</span>
                  </button>
                ))}
              </div>
              {need && !size && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-[12px] text-purple">
                  {t("chooseSize")}
                </motion.p>
              )}
            </div>

            <div ref={addRef} className="mt-7">
              <Button
                onClick={onAdd}
                disabled={sold}
                size="lg"
                className="w-full"
                icon={added ? <Check className="size-4" /> : <Plus className="size-4" />}
                aria-label={addLabel}
              >
                <span aria-live="polite">{addLabel}</span>
              </Button>
            </div>

            <div className="mt-10 border-t border-ink/10 pt-6">
              <p className="eyebrow text-ink/45">{t("details")}</p>
              <ul className="mt-3 space-y-2 text-[13px] text-ink/70">
                {p.details.map((d) => (
                  <li key={d.en} className="flex gap-2">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-forest/50" aria-hidden />
                    {pick(d, locale)}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* sticky add-to-cart */}
      <AnimatePresence>
        {showBar && (
          <motion.div
            initial={{ y: 90 }}
            animate={{ y: 0 }}
            exit={{ y: 90 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)] backdrop-blur-md"
          >
            <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-3 md:px-10">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{pick(p.name, locale)}</p>
                <p className="text-[12px] tabular-nums text-ink/55">
                  {money(p.price, locale)}
                  {size ? ` · ${size}` : ""}
                </p>
              </div>
              <Button onClick={onAdd} disabled={sold} icon={added ? <Check className="size-4" /> : <Plus className="size-4" />}>
                {sold ? tp("soldOut") : added ? tp("added") : tp("add")}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* size guide */}
      <AnimatePresence>
        {guideOpen && (
          <motion.div
            className="fixed inset-0 z-[80] grid place-items-center bg-ink/45 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setGuideOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t("sizeGuide")}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="max-h-[85svh] w-full max-w-md touch-pan-y overflow-y-auto overscroll-contain bg-paper p-6 text-ink"
            >
              <div className="flex items-start justify-between gap-4">
                <h2 className="display text-[26px]">{t("sizeGuide")}</h2>
                <button onClick={() => setGuideOpen(false)} aria-label={t("close")} className="grid size-9 place-items-center hover:bg-ink/5">
                  <Close className="size-4" />
                </button>
              </div>
              <table className="mt-5 w-full border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-ink/15 text-start text-ink/55">
                    <th className="py-2 text-start font-medium">{t("size")}</th>
                    <th className="py-2 text-start font-medium">{t("chest")}</th>
                    <th className="py-2 text-start font-medium">{t("length")}</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.map((r) => (
                    <tr key={r.size} className="border-b border-ink/10 tabular-nums">
                      <td className="py-2 font-medium">{r.size}</td>
                      <td className="py-2">{r.chest}</td>
                      <td className="py-2">{r.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-4 text-[12px] leading-relaxed text-ink/55">{pick(note, locale)}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
