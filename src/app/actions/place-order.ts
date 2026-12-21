"use server";

import { z } from "zod";
import { getTranslations } from "next-intl/server";
import { getShop } from "@/lib/content";
import {
  MAX_CART_LINES,
  cartLineSchema,
  checkoutCustomerSchema,
  computeTotalsSafe,
} from "@/lib/pricing";
import { getSupabaseServer, isSupabaseConfigured } from "@/lib/supabase/server";

/**
 * Cash-on-delivery checkout.
 *
 * The client only ever sends ids, sizes, quantities and the customer's contact
 * details. Everything money-shaped is rebuilt here from the catalog and then
 * again inside `place_order(customer, items)`, which is the only write path
 * into `orders` (anon has no table grants). Nothing is ever written table-side
 * from this file, and a store with no database gets `not_configured` rather
 * than a fake success.
 */

export type PlaceOrderCode = "not_configured" | "invalid" | "failed";

type CustomerField = "name" | "phone" | "governorate" | "address" | "notes";

type FailureReason =
  | "empty_cart"
  | "invalid_line"
  | "unknown_product"
  | "insufficient_stock"
  | "validation"
  | "unexpected";

export type PlaceOrderResult =
  | { ok: true; orderNumber: string; total: number }
  | {
      ok: false;
      code: PlaceOrderCode;
      /** Already translated for the caller's locale — safe to show as a fallback. */
      message: string;
      /** Machine-readable detail so the client can pick a more specific line. */
      reason?: FailureReason;
      /** Customer fields that failed validation, if any. */
      fields?: CustomerField[];
    };

type Locale = "en" | "ar";

const CUSTOMER_FIELDS: readonly string[] = ["name", "phone", "governorate", "address", "notes"];

const isCustomerField = (v: unknown): v is CustomerField =>
  typeof v === "string" && CUSTOMER_FIELDS.includes(v);

/** `locale` is caller-controlled: anything that isn't "ar" is served in English. */
const asLocale = (v: unknown): Locale =>
  v && typeof v === "object" && (v as { locale?: unknown }).locale === "ar" ? "ar" : "en";

const inputSchema = z.object({
  customer: checkoutCustomerSchema,
  items: z.array(cartLineSchema).min(1, "cart is empty").max(MAX_CART_LINES),
  locale: z.enum(["en", "ar"]).catch("en"),
});

/** `checkout.errors.<key>` in the caller's locale, or the key itself if a catalog is missing. */
async function messageFor(locale: Locale, key: string): Promise<string> {
  try {
    const t = await getTranslations({ locale, namespace: "checkout" });
    return t(`errors.${key}`);
  } catch {
    return key;
  }
}

/** PostgREST tells us the migration was never applied — that is "not configured", not "failed". */
function isMissingSchema(error: { code?: string; message?: string }): boolean {
  const code = error.code ?? "";
  if (code === "PGRST202" || code === "PGRST205" || code === "42883" || code === "42P01") return true;
  const message = error.message ?? "";
  return /could not find the function|function .* does not exist|schema cache|relation .* does not exist/i.test(
    message,
  );
}

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = inputSchema.safeParse(input);

  if (!parsed.success) {
    const locale = asLocale(input);
    const fields = [
      ...new Set(parsed.error.issues.map((issue) => issue.path[1]).filter(isCustomerField)),
    ];
    return {
      ok: false,
      code: "invalid",
      reason: "validation",
      ...(fields.length ? { fields } : {}),
      message: await messageFor(locale, "invalid"),
    };
  }

  const { customer, items, locale } = parsed.data;

  // No database means no orders. Say so plainly — never return a fabricated number.
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: "not_configured",
      message: await messageFor(locale, "notConfigured"),
    };
  }
  const supabase = await getSupabaseServer();
  if (!supabase) {
    return {
      ok: false,
      code: "not_configured",
      message: await messageFor(locale, "notConfigured"),
    };
  }

  // Price the cart against the same catalog the storefront renders, so an
  // unknown or sold-out piece is caught before it reaches the database.
  const { products } = await getShop();
  const priced = computeTotalsSafe(items, products);
  if (!priced.ok) {
    const reason: FailureReason = priced.error;
    const key =
      reason === "empty_cart" ? "empty" : reason === "unknown_product" ? "unavailable" : "invalid";
    return { ok: false, code: "invalid", reason, message: await messageFor(locale, key) };
  }

  if (priced.totals.lines.some(line => !line.available)) {
    return { ok: false, code: "invalid", reason: "insufficient_stock", message: await messageFor(locale, "stock") };
  }

  // The RPC rebuilds each line from `products` and discards anything price-like.
  const args: Record<string, unknown> = {
    customer: {
      name: customer.name,
      phone: customer.phone,
      governorate: customer.governorate,
      address: customer.address,
      ...(customer.notes ? { notes: customer.notes } : {}),
    },
    items: items.map((line) => ({
      id: line.id,
      qty: line.qty,
      ...(line.size ? { size: line.size } : {}),
    })),
  };

  const { data, error } = await supabase.rpc("place_order", args);

  if (error) {
    if (isMissingSchema(error)) {
      return {
        ok: false,
        code: "not_configured",
        message: await messageFor(locale, "notConfigured"),
      };
    }
    console.error("[place-order] rpc failed", error);
    return {
      ok: false,
      code: "failed",
      reason: "unexpected",
      message: await messageFor(locale, "failed"),
    };
  }

  const row =
    data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;

  if (!row) {
    console.error("[place-order] empty rpc response");
    return { ok: false, code: "failed", reason: "unexpected", message: await messageFor(locale, "failed") };
  }

  if (row.ok === true) {
    const orderNumber = typeof row.order_number === "string" ? row.order_number.trim() : "";
    if (!orderNumber) {
      console.error("[place-order] response missing order_number", row);
      return {
        ok: false,
        code: "failed",
        reason: "unexpected",
        message: await messageFor(locale, "failed"),
      };
    }
    const total =
      typeof row.total === "number" && Number.isFinite(row.total) ? row.total : priced.totals.total;
    return { ok: true, orderNumber, total: Math.round(total) };
  }

  // place_order answers every expected rejection as {ok:false, error:'...'}.
  const dbError = typeof row.error === "string" ? row.error : "";

  switch (dbError) {
    case "unknown_product":
      return {
        ok: false,
        code: "invalid",
        reason: "unknown_product",
        message: await messageFor(locale, "unavailable"),
      };
    case "insufficient_stock":
      return {
        ok: false,
        code: "invalid",
        reason: "insufficient_stock",
        message: await messageFor(locale, "stock"),
      };
    case "empty_cart":
      return {
        ok: false,
        code: "invalid",
        reason: "empty_cart",
        message: await messageFor(locale, "empty"),
      };
    case "invalid_customer":
    case "invalid_item":
    case "invalid_qty":
    case "too_many_lines":
    case "invalid_line":
      return {
        ok: false,
        code: "invalid",
        reason: "validation",
        message: await messageFor(locale, "invalid"),
      };
    default:
      // The function's own exception handler returns `sqlerrm` here; keep it out
      // of the UI and leave a breadcrumb for the server logs instead.
      console.error("[place-order] unexpected database error", dbError);
      return {
        ok: false,
        code: "failed",
        reason: "unexpected",
        message: await messageFor(locale, "failed"),
      };
  }
}
