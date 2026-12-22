import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * Server-side Supabase access for the App Router.
 *
 * The storefront must render with no database configured, so nothing here ever
 * throws at import time: an unconfigured project simply gets `null` back and
 * the content layer falls back to `seed.ts`.
 *
 * Content reads use the anon key (RLS gives anon SELECT on the public tables
 * only). Checkout never writes tables directly — it calls the `place_order`
 * RPC through this same anon client.
 */

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const anonKey = () => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

/** True when both public env vars are present and the URL looks like a URL. */
export function isSupabaseConfigured(): boolean {
  const u = url();
  return Boolean(anonKey() && /^https?:\/\/[^/\s]+/i.test(u));
}

/**
 * Request-scoped server client, or `null` when Supabase is not configured.
 * Memoised with `cache` so every call in one request shares one client (and
 * one cookie read) instead of building a new one per component.
 *
 * Cookies are read lazily: only auth calls (`getSession` / `getUser`) touch
 * them, so public content queries stay static-renderable.
 */
export const getSupabaseServer = cache(async () => {
  // A configured catalog can change after the deployment was built.
  await connection();
  if (!isSupabaseConfigured()) return null;
  try {
    return createServerClient(url(), anonKey(), {
      cookies: {
        async getAll() {
          try {
            return (await cookies()).getAll();
          } catch {
            // No request scope (e.g. static generation) — treat as no session.
            return [];
          }
        },
        async setAll(cookiesToSet) {
          try {
            const store = await cookies();
            for (const { name, value, options } of cookiesToSet) {
              store.set(name, value, options);
            }
          } catch {
            // Server Components cannot write cookies; middleware owns refreshes.
          }
        },
      },
    });
  } catch {
    // Bad URL/key shape — behave like "not configured" rather than crash a page.
    return null;
  }
});
