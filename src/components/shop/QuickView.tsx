"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Check, Close, Plus } from "@/components/Icons";

export default function QuickView({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const locale = useLocale();
  const t = useTranslations("quick");
  const tp = useTranslations("product");
  const tPdp = useTranslations("pdp");
  const { addItem } = useBag();
  const [size, setSize] = useState<string | null>(null);
  const [need, setNeed] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setSize(null);
    setNeed(false);
    setAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, onClose]);

  // lock the page behind the sheet (Lenis keeps scrolling window otherwise)
  useEffect(() => {
    if (!product) return;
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
  }, [product]);

  const sold = !!product && product.stock <= 0;

  const onAdd = () => {
    if (!product || sold) return;
    if (product.sizes.length && !size) {
      setNeed(true);
      return;
    }
    addItem(product.id, size ?? undefined);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <AnimatePresence>
      {product && (
        <>
          <motion.button
            aria-label={tPdp("close")}
            className="fixed inset-0 z-[70] bg-ink/45 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={pick(product.name, locale)}
            initial={{ y: 64, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 64, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 32 }}
            data-lenis-prevent
            className="fixed inset-x-0 bottom-0 z-[71] max-h-[88dvh] touch-pan-y overflow-y-auto overscroll-contain bg-paper p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] ps-[max(20px,env(safe-area-inset-left))] pe-[max(20px,env(safe-area-inset-right))] md:inset-x-auto md:inset-y-0 md:end-0 md:w-[440px] md:max-h-none md:p-7 md:ps-[max(28px,env(safe-area-inset-left))] md:pe-[max(28px,env(safe-area-inset-right))]"
          >
            <div className="flex items-start justify-between gap-4">
              <p className="eyebrow text-ink/45">{t("quickView")}</p>
              <button onClick={onClose} aria-label={tPdp("close")} className="grid size-9 place-items-center hover:bg-ink/5">
                <Close className="size-4" />
              </button>
            </div>

            <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden bg-white">
              <Image src={product.lookImage} alt={pick(product.name, locale)} fill sizes="(min-width:768px) 400px, 100vw" className="object-cover object-top" />
            </div>

            <h2 className="display mt-4 text-[28px]">{pick(product.name, locale)}</h2>
            <div className="mt-2 flex items-center gap-3 text-[14px]">
              <span className="tabular-nums">{money(product.price, locale)}</span>
              <span className="text-ink/45">·</span>
              <span className="text-ink/55">{pick(product.color, locale)}</span>
              {sold && <span className="eyebrow ms-auto bg-purple px-2 py-1 text-white">{tp("soldOut")}</span>}
            </div>

            <div className="mt-5">
              <p className="text-[12px] font-medium">{tp("add")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setSize(s);
                      setNeed(false);
                    }}
                    disabled={product.sizeStock?.[s] === 0}
                    style={{ opacity: product.sizeStock?.[s] === 0 ? 0.4 : 1 }}
                    aria-pressed={size === s}
                    className={`relative h-10 min-w-11 border px-3 text-[12px] transition-colors ${
                      size === s ? "border-forest text-sand" : "border-ink/15 hover:border-ink/40"
                    }`}
                  >
                    {size === s && <motion.span layoutId={`qv-size-${product.id}`} className="absolute inset-0 bg-forest" />}
                    <span className="relative">{s}</span>
                  </button>
                ))}
              </div>
              {need && !size && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-[12px] text-purple">
                  {tPdp("chooseSize")}
                </motion.p>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <Button
                onClick={onAdd}
                disabled={sold}
                className="w-full"
                icon={added ? <Check className="size-4" /> : <Plus className="size-4" />}
              >
                {sold ? tp("soldOut") : added ? tp("added") : tp("add")}
              </Button>
              <ButtonLink href={`/product/${product.slug}`} variant="outline" className="w-full" onClick={onClose}>
                {t("viewFull")}
              </ButtonLink>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
