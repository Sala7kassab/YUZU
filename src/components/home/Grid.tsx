import { useLocale } from "next-intl";
import type { L, Product } from "@/lib/content/types";
import { pick } from "@/lib/i18n";
import ProductCard from "../ProductCard";

export default function Grid({ title, products }: { title: L; products: Product[] }) {
  const locale = useLocale();
  return (
    <section id="new" className="scroll-mt-16 bg-paper px-5 py-16 md:px-10 md:py-24">
      <div className="mx-auto max-w-[1600px]">
        <h2 className="display mb-10 text-[clamp(32px,5vw,72px)] text-ink">{pick(title, locale)}</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
          {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 2} />)}
        </div>
      </div>
    </section>
  );
}
