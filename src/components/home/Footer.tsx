import { useLocale, useTranslations } from "next-intl";
import type { SiteSettings } from "@/lib/content/types";
import { pick } from "@/lib/i18n";
import { Link } from "@/i18n/navigation";

export default function Footer({ settings }: { settings: SiteSettings }) {
  const t = useTranslations("footer");
  const locale = useLocale();
  const year = new Date().getFullYear();
  return (
    <footer className="section-dark">
      <div className="mx-auto max-w-[1600px] px-5 py-16 md:px-10 md:py-24">
        <div className="grid gap-12 md:grid-cols-[1fr_auto]">
          <div className="max-w-md">
            <p className="display text-[clamp(40px,8vw,96px)] leading-[0.85] text-sand" dir="ltr">YUZU</p>
            <form className="mt-8 flex border-b border-sand/30 pb-2 focus-within:border-sand" action="#">
              <input type="email" required placeholder={t("newsletter")} aria-label={t("email")}
                className="w-full bg-transparent text-[14px] text-sand placeholder:text-sand/40 focus:outline-none" />
              <button className="eyebrow shrink-0 ps-4 text-sand hover:text-white">{t("join")}</button>
            </form>
          </div>
          <div className="grid grid-cols-2 gap-10">
            {settings.footerColumns.map((c) => (
              <div key={pick(c.title, locale)}>
                <p className="eyebrow text-sand/45">{pick(c.title, locale)}</p>
                <ul className="mt-4 space-y-2.5 text-[13px]">
                  {c.links.map((l) => (
                    <li key={pick(l.label, locale)}><Link className="text-sand/80 transition-colors hover:text-sand" href={l.href}>{pick(l.label, locale)}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-sand/15 pt-6 text-[12px] text-sand/45">
          <p>© {year} YUZU. {t("rights")}</p>
          <div className="flex gap-5">
            {settings.social.map((s) => (
              <a key={s.label} href={s.href} className="transition-colors hover:text-sand">{s.label}</a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
