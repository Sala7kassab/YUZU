// Shapes mirror the Supabase tables (P3). Everything here is dashboard-editable.
export type L = { en: string; ar: string };

export type Product = {
  id: string;
  slug: string;
  name: L;
  color: L;
  colorHex: string;
  price: number; // EGP, display only — totals are always recomputed server-side
  image: string; // detail crop
  lookImage: string; // full model shot (hover)
  floatImage?: string; // cut-out on transparency
  spin?: string[]; // 360° frame sequence, ordered (dashboard uploads these)
  description: L;
  details: L[];
  sizes: string[];
  stock: number;
  sizeStock?: Record<string, number>;
  category: "tops" | "bottoms";
  badge?: "new" | "drop";
};

export type BagProduct = Pick<Product, "id" | "slug" | "name" | "price" | "stock" | "sizeStock" | "sizes" | "image" | "color">;

export type Hotspot = { productId: string; x: number; y: number }; // % of image
export type Look = { id: string; image: string; title: L; hotspots: Hotspot[]; bundleDiscount: number };

type Base<T extends string, D> = { id: string; type: T; visible: boolean; data: D };
export type Section =
  | Base<"hero", { eyebrow: L; headline: L; sub: L; cta: L; image: string; video?: string; dropLabel: L; dropEndsAt: string }>
  | Base<"marquee", { items: L[] }>
  | Base<"tryTheLook", { title: L; sub: L; lookIds: string[] }>
  | Base<"rail", { eyebrow: L; productIds: string[] }>
  | Base<"grid", { title: L; productIds: string[] }>
  | Base<"manifesto", { text: L }>;

export type SiteSettings = {
  brand: string;
  social: { label: string; href: string }[];
  footerColumns: { title: L; links: { label: L; href: string }[] }[];
  sizeGuide: { size: string; chest: string; length: string }[];
  sizeGuideNote: L;
};
