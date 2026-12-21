"use client";

import { useLocale } from "next-intl";

export default function StoreError({ reset }: { reset: () => void }) {
  const ar = useLocale() === "ar";
  return (
    <main className="grid min-h-screen place-content-center gap-4 p-6 text-center">
      <p role="alert">{ar ? "تعذر تحميل المتجر." : "We couldn't load the store."}</p>
      <button className="bg-forest p-4 text-white" onClick={() => reset()}>
        {ar ? "حاول مرة أخرى" : "Try again"}
      </button>
    </main>
  );
}
