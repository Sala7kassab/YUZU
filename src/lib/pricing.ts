import { z } from "zod";
import type { L, Product } from "./content/types";

/**
 * Cart pricing — the single source of truth for money.
 *
 * These are pure functions with no I/O so they can run in a server action, a
 * route handler, or the RPC's mirror on the client for optimistic display.
 * Whatever a client sends, only `id` / `size` / `qty` are read: every price
 * and every total here comes from the catalog (DB rows, or seed fallback).
 */

/**
 * Every constant below is mirrored by `place_order()` in
 * `supabase/migrations/0001_init.sql`. Change one, change the other: the RPC is
 * what actually charges the customer, this file is what the UI promises.
 */

/** Free shipping kicks in at or above this subtotal (EGP, integer). */
export const FREE_SHIPPING_THRESHOLD = 2000;
/** Flat nationwide shipping below the threshold (EGP, integer). */
export const SHIPPING_FLAT = 60;
/** Hard cap per cart line so a tampered payload can't price a whole warehouse. */
export const MAX_QTY_PER_LINE = 20;
/** Hard cap on distinct lines, matching the bag UI. */
export const MAX_CART_LINES = 40;

/** A cart line as it travels over the wire: ids and qty only, never prices. */
export type CartLine = { id: string; size?: string; qty: number };

/** The slice of a product pricing actually needs. */
export type CatalogItem = Pick<Product, "id" | "slug" | "name" | "price" | "stock" | "sizeStock" | "sizes">;

export type PricedLine = {
  id: string;
  slug: string;
  name: L;
  size?: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  stock: number;
  /** qty <= stock. Advisory only — the DB re-checks stock under a row lock. */
  available: boolean;
};

export type Totals = {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  lines: PricedLine[];
};

export const cartLineSchema = z.object({
  id: z.string().trim().min(1, "id required").max(64),
  size: z.string().trim().min(1).max(16).optional(),
  qty: z.number().int("qty must be a whole number").min(1, "qty must be at least 1").max(MAX_QTY_PER_LINE),
});

export const cartLinesSchema = z.array(cartLineSchema).max(MAX_CART_LINES);

/** `+20 1012345678`, `01012345678`, `00201012345678` all normalise to digits. */
const EGYPT_PHONE = /^\+?\d{10,15}$/;

/** The 27 governorates, used by the checkout `<select>` and for validation. */
export const EGYPT_GOVERNORATES: { id: string; label: L }[] = [
  { id: "cairo", label: { en: "Cairo", ar: "القاهرة" } },
  { id: "giza", label: { en: "Giza", ar: "الجيزة" } },
  { id: "alexandria", label: { en: "Alexandria", ar: "الإسكندرية" } },
  { id: "qalyubia", label: { en: "Qalyubia", ar: "القليوبية" } },
  { id: "port-said", label: { en: "Port Said", ar: "بورسعيد" } },
  { id: "suez", label: { en: "Suez", ar: "السويس" } },
  { id: "ismailia", label: { en: "Ismailia", ar: "الإسماعيلية" } },
  { id: "damietta", label: { en: "Damietta", ar: "دمياط" } },
  { id: "dakahlia", label: { en: "Dakahlia", ar: "الدقهلية" } },
  { id: "sharqia", label: { en: "Sharqia", ar: "الشرقية" } },
  { id: "gharbia", label: { en: "Gharbia", ar: "الغربية" } },
  { id: "monufia", label: { en: "Monufia", ar: "المنوفية" } },
  { id: "beheira", label: { en: "Beheira", ar: "البحيرة" } },
  { id: "kafr-el-sheikh", label: { en: "Kafr El Sheikh", ar: "كفر الشيخ" } },
  { id: "fayoum", label: { en: "Fayoum", ar: "الفيوم" } },
  { id: "beni-suef", label: { en: "Beni Suef", ar: "بني سويف" } },
  { id: "minya", label: { en: "Minya", ar: "المنيا" } },
  { id: "asyut", label: { en: "Asyut", ar: "أسيوط" } },
  { id: "sohag", label: { en: "Sohag", ar: "سوهاج" } },
  { id: "qena", label: { en: "Qena", ar: "قنا" } },
  { id: "luxor", label: { en: "Luxor", ar: "الأقصر" } },
  { id: "aswan", label: { en: "Aswan", ar: "أسوان" } },
  { id: "red-sea", label: { en: "Red Sea", ar: "البحر الأحمر" } },
  { id: "new-valley", label: { en: "New Valley", ar: "الوادي الجديد" } },
  { id: "matrouh", label: { en: "Matrouh", ar: "مطروح" } },
  { id: "north-sinai", label: { en: "North Sinai", ar: "شمال سيناء" } },
  { id: "south-sinai", label: { en: "South Sinai", ar: "جنوب سيناء" } },
];

export const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2, "name too short").max(60, "name too long"),
  phone: z
    .string()
    .trim()
    .regex(EGYPT_PHONE, "phone must be 10-15 digits, optionally starting with +"),
  governorate: z.string().trim().min(2, "governorate required").max(60),
  address: z.string().trim().min(8, "address too short").max(200, "address too long"),
  notes: z
    .string()
    .trim()
    .max(500, "notes too long")
    .optional()
    .transform((v) => v || undefined),
});

export type CheckoutCustomer = z.infer<typeof checkoutCustomerSchema>;

/** Full checkout payload: a customer plus at least one line. */
export const checkoutSchema = z.object({
  customer: checkoutCustomerSchema,
  lines: cartLinesSchema.min(1, "cart is empty"),
});

/** Thrown when a line points at a product the catalog does not know. */
export class PricingError extends Error {
  code: "unknown_product";
  productId: string;
  constructor(productId: string) {
    super(`Unknown product: ${productId}`);
    this.name = "PricingError";
    this.code = "unknown_product";
    this.productId = productId;
  }
}

/** Flat shipping rule: free at/above 2,000 EGP, 60 EGP below it, 0 for an empty cart. */
export function shippingFor(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
}

const round = (n: number) => Math.round(n);

/**
 * Price a cart against the catalog.
 *
 * - Throws `ZodError` when a line is malformed (missing id, qty < 1, ...).
 * - Throws `PricingError` when a line references an unknown product.
 * - Merges duplicate `id` + `size` lines, keeping first-seen order.
 * - Never trusts client prices; `discount` is 0 until real promo codes land
 *   (the `place_order` RPC applies the same rule, so the two can't disagree).
 * - An empty cart prices to all zeros — use `computeTotalsSafe` at checkout
 *   where an empty cart must be rejected instead.
 */
export function computeTotals(lines: CartLine[], catalog: readonly CatalogItem[]): Totals {
  const parsed = cartLinesSchema.parse(lines);
  const byId = new Map(catalog.map((p) => [p.id, p]));

  const merged = new Map<string, CartLine>();
  for (const l of parsed) {
    const key = `${l.id}\u0000${l.size ?? ""}`;
    const hit = merged.get(key);
    if (hit) hit.qty = Math.min(hit.qty + l.qty, Number.MAX_SAFE_INTEGER);
    else merged.set(key, { ...l });
  }

  const requested = new Map<string, number>();
  for (const line of merged.values()) requested.set(line.id, (requested.get(line.id) ?? 0) + line.qty);
  const priced: PricedLine[] = [];
  let subtotal = 0;
  for (const l of merged.values()) {
    const product = byId.get(l.id);
    if (!product) throw new PricingError(l.id);
    const stock = product.sizeStock ? (product.sizeStock[l.size ?? ""] ?? 0) : product.stock;
    const quantity = product.sizeStock ? l.qty : (requested.get(l.id) ?? 0);
    const unitPrice = round(product.price);
    const lineTotal = round(unitPrice * l.qty);
    subtotal += lineTotal;
    priced.push({
      id: product.id,
      slug: product.slug,
      name: product.name,
      size: l.size,
      qty: l.qty,
      unitPrice,
      lineTotal,
      stock,
      available: quantity <= stock,
    });
  }

  const discount = 0;
  const shipping = shippingFor(subtotal);
  return { subtotal, discount, shipping, total: subtotal - discount + shipping, lines: priced };
}

export type TotalsResult =
  | { ok: true; totals: Totals }
  | { ok: false; error: "empty_cart" | "invalid_line" | "unknown_product"; productId?: string };

/**
 * Non-throwing wrapper for checkout: same maths, but every failure comes back
 * as a code so a server action can map it to a translated message.
 */
export function computeTotalsSafe(lines: unknown, catalog: readonly CatalogItem[]): TotalsResult {
  const parsed = cartLinesSchema.safeParse(lines);
  if (!parsed.success) return { ok: false, error: "invalid_line" };
  const byId = new Map(catalog.map(p => [p.id, p]));
  for (const line of parsed.data) {
    const product = byId.get(line.id);
    if (product && (product.sizes.length ? !product.sizes.includes(line.size ?? "") : line.size !== undefined)) {
      return { ok: false, error: "invalid_line" };
    }
  }
  if (parsed.data.length === 0) return { ok: false, error: "empty_cart" };
  try {
    return { ok: true, totals: computeTotals(parsed.data, catalog) };
  } catch (err) {
    if (err instanceof PricingError) return { ok: false, error: "unknown_product", productId: err.productId };
    return { ok: false, error: "invalid_line" };
  }
}
