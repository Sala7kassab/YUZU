import type { L } from "./content/types";
export const pick = (l: L, locale: string) => (locale === "ar" ? l.ar : l.en) || l.en;
export const money = (n: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 0 }).format(n);
