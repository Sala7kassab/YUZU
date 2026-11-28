"use client";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useBag } from "@/lib/bag";
import { BagIcon } from "./Icons";

export default function Header({ brand }: { brand: string }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const path = usePathname();
  const { count } = useBag();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setSolid(scrollY > innerHeight * 0.85);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  const links = [{ href: "#new", label: t("shop") }, { href: "#looks", label: t("looks") }, { href: "#top", label: t("drop") }];

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-colors duration-500 ${solid ? "bg-paper/85 text-ink backdrop-blur-md" : "text-forest"}`}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between px-5 md:px-10">
          <Link href="/" className="display text-[22px] tracking-[-0.02em]" aria-label={brand}>{brand}</Link>
          <nav className="hidden items-center gap-8 text-[13px] font-medium md:flex">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="group relative py-1">
                {l.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-current transition-transform duration-300 group-hover:scale-x-100 rtl:origin-right" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-5 text-[13px] font-medium">
            <Link href={path} locale={locale === "ar" ? "en" : "ar"} className="hidden md:inline">{t("lang")}</Link>
            <button className="flex items-center gap-1.5" aria-label={`${t("bag")} (${count})`}>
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
            className="fixed inset-0 z-[60] flex flex-col bg-forest-900 px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+24px)] text-sand"
            initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex h-12 items-center justify-between">
              <span className="display text-[22px]">{brand}</span>
              <button onClick={() => setOpen(false)} className="text-[13px] font-medium">{t("close")}</button>
            </div>
            <nav className="mt-auto flex flex-col gap-2">
              {links.map((l, i) => (
                <motion.a key={l.href} href={l.href} onClick={() => setOpen(false)} className="display text-[15vw]"
                  initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.07 }}>
                  {l.label}
                </motion.a>
              ))}
            </nav>
            <Link href={path} locale={locale === "ar" ? "en" : "ar"} className="mt-8 text-sm">{t("lang")}</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
