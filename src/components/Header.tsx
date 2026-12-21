"use client";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { BagProduct } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { BagIcon } from "./Icons";
import CartDrawer from "./bag/CartDrawer";

export default function Header({ brand, products = [] }: { brand: string; products?: BagProduct[] }) {
  const t = useTranslations("nav");
  const tb = useTranslations("bag");
  const locale = useLocale();
  const path = usePathname();
  const { count, lastAdded } = useBag();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const closeBag = useCallback(() => setBagOpen(false), []);

  // "Added to bag" confirmation, keyed on the bag's own counter (never on hydration).
  useEffect(() => {
    if (!lastAdded?.n) return;
    setAdded(true);
    const id = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(id);
  }, [lastAdded]);

  useEffect(() => {
    const on = () => setSolid(scrollY > innerHeight * 0.85);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  const links = [{ href: "/shop", label: t("shop") }, { href: "/#looks", label: t("looks") }, { href: "/#new", label: t("drop") }];

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-colors duration-500 ${solid ? "bg-paper/85 text-ink backdrop-blur-md" : "text-forest"}`}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] md:ps-[max(2.5rem,env(safe-area-inset-left))] md:pe-[max(2.5rem,env(safe-area-inset-right))]">
          <Link href="/" className="display text-[22px] tracking-[-0.02em]" aria-label={brand}>{brand}</Link>
          <nav className="hidden items-center gap-8 text-[13px] font-medium md:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="group relative py-1">
                {l.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-current transition-transform duration-300 group-hover:scale-x-100 rtl:origin-right" />
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-5 text-[13px] font-medium">
            <Link href={path} locale={locale === "ar" ? "en" : "ar"} className="hidden md:inline">{t("lang")}</Link>
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label={`${t("bag")} (${count})`}
              aria-haspopup="dialog"
              aria-expanded={bagOpen}
              className="flex items-center gap-1.5"
            >
              <BagIcon className="size-5" />
              <motion.span key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="tabular-nums">{count}</motion.span>
            </button>
            <button className="md:hidden" onClick={() => setOpen(true)} aria-expanded={open}>{t("menu")}</button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[60] flex flex-col bg-forest-900 ps-[max(1.25rem,env(safe-area-inset-left))] pe-[max(1.25rem,env(safe-area-inset-right))] pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-sand"
            initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex h-12 items-center justify-between">
              <span className="display text-[22px]">{brand}</span>
              <button onClick={() => setOpen(false)} className="text-[13px] font-medium">{t("close")}</button>
            </div>
            <nav className="mt-auto flex flex-col gap-2">
              {links.map((l, i) => (
                <motion.div key={l.href} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.07 }}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="display block text-[15vw]">
                    {l.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <Link href={path} locale={locale === "ar" ? "en" : "ar"} className="mt-8 text-sm">{t("lang")}</Link>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {added && (
          <motion.div
            className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.75rem)] z-[55] flex justify-center"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <span aria-live="polite" className="bg-forest px-4 py-2 text-[12px] font-medium text-sand">
              {tb("addedOne")}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <CartDrawer open={bagOpen} onClose={closeBag} products={products} />
    </>
  );
}
