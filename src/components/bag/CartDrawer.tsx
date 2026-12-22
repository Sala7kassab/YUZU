"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import type { BagProduct } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import { Button, ButtonLink } from "@/components/ui/Button";
import { BagIcon, Close, Plus } from "@/components/Icons";

const Minus = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="square" aria-hidden>
    <path d="M5 12h14" />
  </svg>
);

const ease = { type: "spring" as const, stiffness: 320, damping: 34, mass: 0.9 };

export default function CartDrawer({
  open,
  onClose,
  products,
}: {
  open: boolean;
  onClose: () => void;
  products: BagProduct[];
}) {
  const locale = useLocale();
  const t = useTranslations("bag");
  const { items, count, chooseSize, remove, setQty } = useBag();
  const pdp = useTranslations("pdp");
  const rtl = locale === "ar";
  const panel = useRef<HTMLDivElement>(null);
  const restore = useRef<HTMLElement | null>(null);

  // Price every line from the catalog we were handed — never from anything the client stored.
  const catalog = new Map(products.map(p => [p.id, p]));
  const missing = items.filter(item => !catalog.has(item.id));
  const lines = items.flatMap((item) => {
    const product = catalog.get(item.id);
    return product ? [{ item, product }] : [];
  });
  const needsSize = lines.some(({item, product}) => product.sizes.length && !product.sizes.includes(item.size ?? ""));
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.item.qty, 0);
  const offscreen = rtl ? "-100%" : "100%";

  useEffect(() => {
    if (!open) return;
    restore.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    const focus = window.setTimeout(() => panel.current?.focus(), 80);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focus);
      restore.current?.focus?.();
    };
  }, [open, onClose]);

  // Freeze the page behind the drawer.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            key="bag-backdrop"
            aria-hidden
            onClick={onClose}
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          />

          <motion.div
            key="bag-panel"
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={t("cart")}
            tabIndex={-1}
            className="absolute inset-y-0 end-0 flex w-full max-w-[440px] flex-col bg-paper text-ink shadow-[0_0_80px_-24px_rgba(15,26,19,0.45)] outline-none"
            initial={{ x: offscreen }}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={ease}
          >
            <div className="flex items-center justify-between gap-4 border-b border-ink/10 ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] pb-4 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
              <h2 className="display text-[22px]">
                {t("cart")}
                <span className="ms-2 text-[13px] tabular-nums text-ink/45">{count}</span>
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("close")}
                className="grid size-10 place-items-center text-ink/60 transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <Close className="size-4" />
              </button>
            </div>

            <div
              data-lenis-prevent
              className="flex-1 overflow-y-auto overscroll-contain ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))]"
            >
              {missing.map(item => (
                <div className="flex items-center justify-between py-4" key={JSON.stringify([item.id, item.size])}>
                  <span>{locale === "ar" ? "منتج لم يعد متاحًا" : "Unavailable item"} · {item.id} {item.size}</span>
                  <button type="button" onClick={() => remove(item.id, item.size)}>{t("remove")}</button>
                </div>
              ))}
              {items.length === 0 ? (
                <div className="flex min-h-full flex-col items-center justify-center gap-3 py-20 text-center">
                  <BagIcon className="size-8 text-ink/25" />
                  <p className="text-[15px] font-medium">{t("empty")}</p>
                  <p className="max-w-[28ch] text-[13px] leading-relaxed text-ink/55">{t("emptyHint")}</p>
                  <ButtonLink href="/shop" onClick={onClose} size="sm" variant="outline" className="mt-2">
                    {t("continue")}
                  </ButtonLink>
                </div>
              ) : (
                <ul>
                  <AnimatePresence initial={false}>
                    {lines.map(({ item, product }) => {
                      const name = pick(product.name, locale);
                      const remaining = product.sizeStock?.[item.size ?? ""] ?? product.stock;
                      const maxed = item.qty >= Math.min(20, remaining);
                      return (
                        <motion.li
                          key={`${item.id}::${item.size ?? ""}`}
                          layout
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0, marginTop: 0, overflow: "hidden" }}
                          transition={{ ...ease, stiffness: 380, damping: 36 }}
                          className="flex gap-4 border-b border-ink/10 py-4"
                        >
                          <div className="relative h-24 w-[76px] shrink-0 overflow-hidden bg-white">
                            <Image src={product.image} alt={name} fill sizes="76px" className="object-cover object-top" />
                          </div>

                          <div className="flex min-w-0 flex-1 flex-col">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-[14px] font-medium">{name}</p>
                                <p className="mt-1 text-[12px] text-ink/55">
                                  {pick(product.color, locale)}
                                </p>
                                {product.sizes.length > 0 && (
                                  <select className="mt-1 max-w-full border p-1" aria-label={pdp("size") + " — " + name}
                                    value={product.sizes.includes(item.size ?? "") ? item.size : ""}
                                    onChange={e => chooseSize(item.id, item.size, e.target.value)}>
                                    <option value="" disabled>{pdp("chooseSize")}</option>
                                    {product.sizes.map(size => <option key={size} value={size}
                                      disabled={product.sizeStock?.[size] === 0 || items.some(i => i !== item && i.id === item.id && i.size === size && i.qty + item.qty > Math.min(20, product.sizeStock?.[size] ?? product.stock))}>{size}</option>)}
                                  </select>
                                )}
                              </div>
                              <p className="shrink-0 text-[13px] tabular-nums">{money(product.price * item.qty, locale)}</p>
                            </div>

                            <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                              <div className="flex items-center border border-ink/15 text-ink">
                                <button
                                  type="button"
                                  onClick={() => setQty(item.id, item.qty - 1, item.size)}
                                  aria-label={`${t("qty")} −`}
                                  className="grid size-10 place-items-center transition-colors hover:bg-ink/5"
                                >
                                  <Minus className="size-3.5" />
                                </button>
                                <span className="w-9 text-center text-[12px] tabular-nums" aria-live="polite">
                                  {item.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setQty(item.id, item.qty + 1, item.size)}
                                  disabled={maxed}
                                  aria-label={`${t("qty")} +`}
                                  className="grid size-10 place-items-center transition-colors hover:bg-ink/5 disabled:pointer-events-none disabled:opacity-30"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                shape="pill"
                                onClick={() => remove(item.id, item.size)}
                                aria-label={`${t("remove")}: ${name}`}
                              >
                                {t("remove")}
                              </Button>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {lines.length > 0 && !missing.length && (
              <div className="border-t border-ink/10 ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="eyebrow text-ink/45">{t("subtotal")}</span>
                  <span className="text-[16px] tabular-nums">{money(subtotal, locale)}</span>
                </div>
                {needsSize ? <p role="status" className="pt-4">{pdp("chooseSize")}</p> : <ButtonLink href="/checkout" onClick={onClose} size="lg" className="mt-4 w-full">
                  {t("checkout")}
                </ButtonLink>}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
