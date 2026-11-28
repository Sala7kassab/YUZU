import { useLocale } from "next-intl";
import type { L } from "@/lib/content/types";
import { pick } from "@/lib/i18n";

export default function Manifesto({ text }: { text: L }) {
  const locale = useLocale();
  return (
    <section className="border-b border-ink/10 bg-paper py-28 text-center md:py-40">
      <p className="mx-auto max-w-[24ch] text-[clamp(22px,3.4vw,44px)] font-medium leading-snug tracking-[-0.02em] text-forest md:max-w-[28ch]">
        {pick(text, locale)}
      </p>
    </section>
  );
}
