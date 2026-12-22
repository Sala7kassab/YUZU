import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { bagCatalog, getShop } from "@/lib/content";
import Header from "@/components/Header";
import Footer from "@/components/home/Footer";
import CheckoutForm from "@/components/checkout/CheckoutForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: `${t("title")} — YUZU`, description: t("sub") };
}

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // The bag lives in localStorage, so the summary is priced in the client form;
  // this shell only needs the catalog (for names/prices/images) and the chrome.
  const shop = await getShop();
  const products = bagCatalog(shop.products);
  const { settings } = shop;
  const t = await getTranslations("checkout");

  return (
    <>
      <Header brand={settings.brand} products={products} />
      <main className="pt-16">
        <section className="bg-paper px-5 pb-6 pt-14 md:px-10 md:pt-20">
          <div className="mx-auto max-w-[1600px]">
            <p className="eyebrow text-ink/45">{t("eyebrow")}</p>
            <h1 className="display mt-2 text-[clamp(42px,7vw,104px)] text-ink">{t("title")}</h1>
            <p className="mt-3 max-w-[48ch] text-[14px] leading-relaxed text-ink/60">{t("sub")}</p>
          </div>
        </section>
        <CheckoutForm products={products} />
      </main>
      <Footer settings={settings} />
    </>
  );
}
