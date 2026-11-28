import type { Look, Product, Section, SiteSettings } from "./types";

const P = "/media/products/";
const LK = "/media/looks/";

export const products: Product[] = [
  { id: "p1", slug: "grove-hoodie", name: { en: "Grove Hoodie", ar: "هودي جروف" }, color: { en: "Forest", ar: "أخضر غامق" }, colorHex: "#1F3D2B", price: 1650, image: P + "grove-hoodie.webp", lookImage: LK + "look-1.webp", floatImage: LK + "product-hoodie-cut.webp", stock: 24, category: "tops", badge: "drop" },
  { id: "p2", slug: "dune-cargo", name: { en: "Dune Cargo", ar: "كارجو ديون" }, color: { en: "Sand", ar: "بيج" }, colorHex: "#D9C8A6", price: 1450, image: P + "dune-cargo.webp", lookImage: LK + "look-1.webp", stock: 3, category: "bottoms" },
  { id: "p3", slug: "base-tee", name: { en: "Base Tee", ar: "تيشيرت بيز" }, color: { en: "Sand", ar: "بيج" }, colorHex: "#E8DCC4", price: 650, image: P + "base-tee.webp", lookImage: LK + "look-2.webp", stock: 60, category: "tops", badge: "new" },
  { id: "p4", slug: "field-cargo", name: { en: "Field Cargo", ar: "كارجو فيلد" }, color: { en: "Forest", ar: "أخضر غامق" }, colorHex: "#1F3D2B", price: 1450, image: P + "field-cargo.webp", lookImage: LK + "look-2.webp", stock: 18, category: "bottoms" },
  { id: "p5", slug: "drift-zip", name: { en: "Drift Zip Hoodie", ar: "زيب هودي دريفت" }, color: { en: "Sand", ar: "بيج" }, colorHex: "#E8DCC4", price: 1850, image: P + "drift-zip.webp", lookImage: LK + "look-3.webp", stock: 12, category: "tops", badge: "new" },
  { id: "p6", slug: "canopy-crew", name: { en: "Canopy Crew", ar: "سويت شيرت كانوبي" }, color: { en: "Forest", ar: "أخضر غامق" }, colorHex: "#1F3D2B", price: 1350, image: P + "canopy-crew.webp", lookImage: LK + "look-4.webp", stock: 30, category: "tops" },
  { id: "p7", slug: "wash-01-denim", name: { en: "Wash 01 Denim", ar: "جينز ووش 01" }, color: { en: "Light wash", ar: "أزرق فاتح" }, colorHex: "#A9C1D6", price: 1550, image: P + "wash-01-denim.webp", lookImage: LK + "look-4.webp", stock: 0, category: "bottoms" },
];

export const looks: Look[] = [
  { id: "l1", image: LK + "look-1.webp", title: { en: "Grove / Dune", ar: "جروف / ديون" }, bundleDiscount: 10, hotspots: [{ productId: "p1", x: 52, y: 30 }, { productId: "p2", x: 44, y: 66 }] },
  { id: "l2", image: LK + "look-2.webp", title: { en: "Base / Field", ar: "بيز / فيلد" }, bundleDiscount: 10, hotspots: [{ productId: "p3", x: 50, y: 28 }, { productId: "p4", x: 55, y: 62 }] },
  { id: "l3", image: LK + "look-3.webp", title: { en: "Drift layer", ar: "لير دريفت" }, bundleDiscount: 10, hotspots: [{ productId: "p5", x: 36, y: 40 }] },
  { id: "l4", image: LK + "look-4.webp", title: { en: "Canopy / Wash 01", ar: "كانوبي / ووش 01" }, bundleDiscount: 10, hotspots: [{ productId: "p6", x: 46, y: 30 }, { productId: "p7", x: 54, y: 62 }] },
];

export const sections: Section[] = [
  { id: "s-hero", type: "hero", visible: true, data: {
    eyebrow: { en: "Drop 01 — Fall / Winter 26", ar: "دروب 01 — خريف / شتاء 26" },
    headline: { en: "Cut wide.\nWorn your way.", ar: "قَصّة واسعة.\nوتلبسها على مزاجك." },
    sub: { en: "Heavyweight unisex basics in forest and sand, built to be lived in.", ar: "أساسيات unisex تقيلة بالأخضر والبيج، معمولة عشان تعيش فيها." },
    cta: { en: "Shop the drop", ar: "تسوّق الدروب" },
    image: LK + "product-hoodie-cut.webp",
    dropLabel: { en: "Grove Hoodie", ar: "هودي جروف" },
    dropEndsAt: "2026-12-04T20:00:00+02:00",
  } },
  { id: "s-marquee", type: "marquee", visible: true, data: { items: [
    { en: "Unisex sizing XS–XXL", ar: "مقاسات unisex من XS لـ XXL" },
    { en: "Free shipping over 2,000 EGP", ar: "شحن مجاني فوق 2,000 جنيه" },
    { en: "Cash on delivery, all governorates", ar: "الدفع عند الاستلام لكل المحافظات" },
    { en: "14-day exchange", ar: "استبدال خلال 14 يوم" },
  ] } },
  { id: "s-looks", type: "tryTheLook", visible: true, data: {
    title: { en: "Try the look.", ar: "جرّب اللوك." },
    sub: { en: "Four fits, styled head to toe. Tap a dot to see the piece.", ar: "أربع لوكات كاملة. دوس على النقطة عشان تشوف القطعة." },
    lookIds: ["l1", "l2", "l3", "l4"],
  } },
  { id: "s-rail", type: "rail", visible: true, data: { eyebrow: { en: "Layer up", ar: "طبقات" }, productIds: ["p1", "p5", "p6", "p3"] } },
  { id: "s-manifesto", type: "manifesto", visible: true, data: {
    text: { en: "No uniform. No gender rules. Just heavy cotton, wide cuts and colors that go with everything you already own.", ar: "مفيش يونيفورم. مفيش قواعد لولاد أو بنات. قطن تقيل، قصّات واسعة، وألوان بتمشي مع كل حاجة في دولابك." },
  } },
  { id: "s-grid", type: "grid", visible: true, data: { title: { en: "New in", ar: "وصل جديد" }, productIds: ["p3", "p5", "p1", "p6", "p2", "p4", "p7"] } },
];

export const settings: SiteSettings = {
  brand: "YUZU",
  social: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "TikTok", href: "https://tiktok.com" },
  ],
  footerColumns: [
    { title: { en: "Shop", ar: "المتجر" }, links: [{ label: { en: "New in", ar: "وصل جديد" }, href: "#new" }, { label: { en: "Looks", ar: "اللوكات" }, href: "#looks" }, { label: { en: "Drop 01", ar: "دروب 01" }, href: "#top" }] },
    { title: { en: "Help", ar: "المساعدة" }, links: [{ label: { en: "Track order", ar: "تتبع طلبك" }, href: "#" }, { label: { en: "Shipping & returns", ar: "الشحن والاستبدال" }, href: "#" }, { label: { en: "Size guide", ar: "دليل المقاسات" }, href: "#" }] },
  ],
};
