import "server-only";
import { cache } from "react";
import { getSupabaseServer } from "@/lib/supabase/server";
import {
  looks as seedLooks,
  products as seedProducts,
  sections as seedSections,
  settings as seedSettings,
} from "./seed";
import type { L, Look, Product, Section, SiteSettings } from "./types";
export * from "./types";
// P3: content lives in Supabase; `seed.ts` stays the fallback so the site
// renders with no database at all. Every export below keeps its original
// shape — callers did not change.

// ---------------------------------------------------------------------------
// Row -> storefront mappers. PostgREST rows arrive untyped, so each field is
// narrowed here rather than trusted.
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);

const num = (v: unknown, fallback = 0): number => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return fallback;
};

const strArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

/** jsonb `{en, ar}` -> `L`, tolerating a plain string or a half-filled object. */
function toL(v: unknown, fallback: L): L {
  if (typeof v === "string") return v.trim() ? { en: v, ar: v } : fallback;
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const o = v as Row;
    const en = typeof o.en === "string" ? o.en : "";
    const ar = typeof o.ar === "string" ? o.ar : "";
    if (en.trim() || ar.trim()) return { en: en || ar, ar: ar || en };
  }
  return fallback;
}

function mapProduct(row: Row): Product {
  const slug = str(row.slug);
  const badge = row.badge === "new" || row.badge === "drop" ? row.badge : undefined;
  const floatImage = str(row.float_image);
  return {
    id: str(row.id),
    slug,
    name: toL(row.name, { en: slug, ar: slug }),
    color: toL(row.color, { en: "", ar: "" }),
    colorHex: str(row.color_hex),
    price: num(row.price),
    image: str(row.image),
    lookImage: str(row.look_image),
    ...(floatImage ? { floatImage } : {}),
    spin: strArray(row.spin),
    description: toL(row.description, { en: "", ar: "" }),
    details: Array.isArray(row.details) ? row.details.map((d) => toL(d, { en: "", ar: "" })) : [],
    sizes: strArray(row.sizes),
    stock: num(row.stock),
    category: row.category === "bottoms" ? "bottoms" : "tops",
    ...(badge ? { badge } : {}),
  };
}

function mapLook(row: Row, hotspots: Row[]): Look {
  const id = str(row.id);
  return {
    id,
    image: str(row.image),
    title: toL(row.title, { en: "", ar: "" }),
    bundleDiscount: num(row.bundle_discount),
    hotspots: hotspots
      .filter((h) => str(h.look_id) === id)
      .map((h) => ({ productId: str(h.product_id), x: num(h.x), y: num(h.y) }))
      .filter((h) => h.productId !== ""),
  };
}

const SECTION_TYPES = new Set(["hero", "marquee", "tryTheLook", "rail", "grid", "manifesto"]);

function mapSection(row: Row): Section | null {
  const type = str(row.type);
  if (!SECTION_TYPES.has(type)) return null;
  return {
    id: str(row.id),
    type,
    visible: row.visible !== false,
    data: row.data && typeof row.data === "object" ? row.data : {},
  } as Section;
}

/** Settings are merged over the seed so a partial row can never blank the UI. */
function mapSettings(data: unknown): SiteSettings {
  const d = (data && typeof data === "object" && !Array.isArray(data) ? data : {}) as Partial<SiteSettings>;
  const keep = <T,>(v: T[] | undefined, fallback: T[]) => (Array.isArray(v) && v.length ? v : fallback);
  return {
    brand: typeof d.brand === "string" && d.brand.trim() ? d.brand : seedSettings.brand,
    social: keep(d.social, seedSettings.social),
    footerColumns: keep(d.footerColumns, seedSettings.footerColumns),
    sizeGuide: keep(d.sizeGuide, seedSettings.sizeGuide),
    sizeGuideNote: toL(d.sizeGuideNote, seedSettings.sizeGuideNote),
  };
}

// ---------------------------------------------------------------------------
// Loaders. `cache` scopes each read to one request, so a home page that renders
// three sections still hits the database once. `null` always means "use seed".
// ---------------------------------------------------------------------------

const loadProducts = cache(async (): Promise<Product[] | null> => {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("products")
      .select("id,slug,name,color,color_hex,price,image,look_image,float_image,spin,description,details,sizes,stock,category,badge,sort")
      .order("sort", { ascending: true })
      .order("created_at", { ascending: false });
    const rows = error ? null : (data as Row[] | null);
    if (!rows || rows.length === 0) return null;
    return rows.map(mapProduct);
  } catch {
    return null;
  }
});

const loadLooks = cache(async (): Promise<Look[] | null> => {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  try {
    const [looksRes, hotspotsRes] = await Promise.all([
      supabase.from("looks").select("id,image,title,bundle_discount"),
      supabase.from("look_hotspots").select("look_id,product_id,x,y"),
    ]);
    const lookRows = looksRes.error ? null : (looksRes.data as Row[] | null);
    if (!lookRows || lookRows.length === 0) return null;
    const hotspotRows = hotspotsRes.error ? [] : ((hotspotsRes.data as Row[] | null) ?? []);
    return lookRows.map((row) => mapLook(row, hotspotRows));
  } catch {
    return null;
  }
});

const loadSections = cache(async (): Promise<Section[] | null> => {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("sections")
      .select("id,type,visible,data,sort")
      .order("sort", { ascending: true });
    const rows = error ? null : (data as Row[] | null);
    if (!rows || rows.length === 0) return null;
    const mapped = rows.map(mapSection).filter((s): s is Section => s !== null);
    return mapped.length ? mapped : null;
  } catch {
    return null;
  }
});

const loadSettings = cache(async (): Promise<SiteSettings | null> => {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from("site_settings").select("data").eq("id", 1).maybeSingle();
    if (error || !data) return null;
    return mapSettings((data as Row).data);
  } catch {
    return null;
  }
});

export async function getHome() {
  const [products, looks, sections, settings] = await Promise.all([
    loadProducts(),
    loadLooks(),
    loadSections(),
    loadSettings(),
  ]);

  // Products, looks and sections cross-reference each other by id, so they move
  // between seed and DB as one unit. A half-filled dashboard gets the seed home
  // rather than a page that crashes on a missing product id.
  const db = products && looks && sections ? { products, looks, sections } : null;

  return {
    sections: db?.sections ?? seedSections,
    products: db?.products ?? seedProducts,
    looks: db?.looks ?? seedLooks,
    settings: settings ?? seedSettings,
  };
}

export async function getShop() {
  const [products, settings] = await Promise.all([loadProducts(), loadSettings()]);
  return { products: products ?? seedProducts, settings: settings ?? seedSettings };
}

export async function getProduct(slug: string) {
  const products = (await loadProducts()) ?? seedProducts;
  return products.find((p) => p.slug === slug) ?? null;
}

/**
 * Slug list for `generateStaticParams`. Kept synchronous on purpose: the product
 * route pre-renders with `dynamicParams = false` and calls this synchronously,
 * so changing its return shape would 404 every product page. DB-only slugs are
 * picked up when this and that route's params change together.
 */
export function getProductSlugs() {
  return seedProducts.map((p) => p.slug);
}
