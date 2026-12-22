import { setRequestLocale } from "next-intl/server";
import { getHome } from "@/lib/content";
import Header from "@/components/Header";
import Hero from "@/components/home/Hero";
import Marquee from "@/components/home/Marquee";
import TryTheLook from "@/components/home/TryTheLook";
import Rail from "@/components/home/Rail";
import Manifesto from "@/components/home/Manifesto";
import Grid from "@/components/home/Grid";
import Footer from "@/components/home/Footer";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { sections, products, looks, settings } = await getHome();
  const byId = new Map(products.map(p => [p.id, p]));
  const resolve = (ids: string[]) => ids?.flatMap(id => byId.get(id) ?? []) ?? [];

  return (
    <>
      <Header brand={settings.brand} products={products} />
      <main>
        {sections.filter((s) => s.visible).map((s) => {
          switch (s.type) {
            case "hero":
              return <Hero key={s.id} data={s.data} brand={settings.brand} />;
            case "marquee":
              return <Marquee key={s.id} items={s.data.items} locale={locale} />;
            case "tryTheLook": {
              const selected = looks.filter(l => s.data.lookIds?.includes(l.id) &&
                l.hotspots.some(h => byId.has(h.productId)));
              return selected.length ? <TryTheLook key={s.id} title={s.data.title} sub={s.data.sub}
                looks={selected} products={products} /> : null;
            }
            case "rail": {
              const selected = resolve(s.data.productIds);
              return selected.length ? <Rail key={s.id} eyebrow={s.data.eyebrow} products={selected} /> : null;
            }
            case "manifesto":
              return <Manifesto key={s.id} text={s.data.text} />;
            case "grid": {
              const selected = resolve(s.data.productIds);
              return <Grid key={s.id} title={s.data.title} products={selected.length ? selected : products.slice(0, 8)} />;
            }
          }
        })}
      </main>
      <Footer settings={settings} />
    </>
  );
}
