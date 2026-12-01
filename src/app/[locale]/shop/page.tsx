import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getShop } from "@/lib/content";
import Header from "@/components/Header";
import Footer from "@/components/home/Footer";
import ShopCatalog from "@/components/shop/ShopCatalog";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "shop" });
  return { title: `${t("title")} — YUZU`, description: t("sub") };
}

export default async function ShopPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { products, settings } = await getShop();
  const t = await getTranslations("shop");

  return (
    <>
      <Header brand={settings.brand} products={products} />
      <main className="pt-16">
        <section className="bg-paper px-5 pb-8 pt-14 md:px-10 md:pt-20">
          <div className="mx-auto max-w-[1600px]">
            <p className="eyebrow text-ink/45">{t("eyebrow")}</p>
            <h1 className="display mt-2 text-[clamp(42px,7vw,104px)] text-ink">{t("title")}</h1>
            <p className="mt-3 max-w-[48ch] text-[14px] leading-relaxed text-ink/60">{t("sub")}</p>
          </div>
        </section>
        <ShopCatalog products={products} />
      </main>
      <Footer settings={settings} />
    </>
  );
}
