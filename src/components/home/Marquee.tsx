import type { L } from "@/lib/content/types";
import { pick } from "@/lib/i18n";

export default function Marquee({ items, locale }: { items: L[]; locale: string }) {
  const row = [...items, ...items];
  return (
    <div className="w-full max-w-full overflow-x-clip border-y border-sand/10 bg-forest py-4 text-sand" aria-label={items.map((i) => pick(i, locale)).join(" · ")}>
      <div className="flex w-max motion-safe:[animation:marquee_32s_linear_infinite] rtl:motion-safe:[animation-name:marquee-rtl]" aria-hidden>
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0">
            {row.map((i, n) => (
              <span key={n} className="eyebrow flex items-center gap-8 px-8">
                {pick(i, locale)}
                <span className="size-1 rounded-full bg-sand/40" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
