import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getProduct, bagCatalog, getShop } from "@/lib/content";
import { pick } from "@/lib/i18n";
import Header from "@/components/Header";
import Footer from "@/components/home/Footer";
import ProductView from "@/components/product/ProductView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  return { title: `${pick(p.name, locale)} — YUZU`, description: pick(p.description, locale) };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const product = await getProduct(slug);
  if (!product) notFound();
  const shop = await getShop();
  const products = bagCatalog(shop.products);
  const { settings } = shop;

  return (
    <>
      <Header brand={settings.brand} products={products} />
      <main className="pt-16">
        <ProductView p={product} guide={settings.sizeGuide} note={settings.sizeGuideNote} />
      </main>
      <Footer settings={settings} />
    </>
  );
}
