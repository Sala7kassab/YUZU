"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseServer } from "@/lib/supabase/server";
import { z } from "zod";

const media = z.string().trim().refine(value => {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!base || !URL.canParse(value, base)) return false;
  const url = new URL(value, base);
  if (url.search || url.hash || url.username || url.password) return false;
  if (value.startsWith("/media/")) return url.pathname.startsWith("/media/");
  return value.startsWith("https://") && url.origin === new URL(base).origin &&
    url.pathname.startsWith("/storage/v1/object/public/");
});
const text = z.string().trim().min(1).max(120);
const product = z.object({
  slug: z.string().trim().max(64).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  en: text, ar: text, colorEn: text, colorAr: text,
  hex: z.string().regex(/^#[0-9a-f]{6}$/i),
  price: z.coerce.number().int().positive().max(1000000),
  category: z.enum(["tops","bottoms"]), image: media,
  look: z.union([z.literal(""),media]),
  descriptionEn: z.string().trim().max(2000), descriptionAr: z.string().trim().max(2000),
  quantities: z.string().trim().min(1).max(800),
});

export async function save(_: string, form: FormData): Promise<string> {
  const db = await getSupabaseServer();
  if (!db) return "failed";
  if (form.get("action") === "logout") {
    await db.auth.signOut({scope: "local"});
    revalidatePath("/[locale]/catalog/new", "page");
    return "";
  }
  if (form.get("action") === "login") {
    const {data, error} = await db.auth.signInWithPassword({
      email: String(form.get("email")).trim(), password: String(form.get("password")),
    });
    if (error) return "denied";
    if (data.user?.app_metadata.yuzu_catalog !== "editor") {
      await db.auth.signOut({scope: "local"});
      return "denied";
    }
    revalidatePath("/[locale]/catalog/new", "page");
    return "";
  }
  const {data: {user}} = await db.auth.getUser();
  if (user?.app_metadata.yuzu_catalog !== "editor") return "denied";
  const parsed = product.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "invalid";
  const p = parsed.data;
  const counts = new Map<string,number>();
  for (const pair of p.quantities.split(/[,،\n]/)) {
    const match = pair.trim().match(/^([^:,،]{1,16}):\s*(\d{1,6})$/);
    const size = match?.[1].trim();
    if (!match || !size || counts.has(size)) return "sizes";
    counts.set(size, Number(match[2]));
  }
  const {error} = await db.from("products").insert({
    id: p.slug, slug: p.slug, name: {en:p.en, ar:p.ar}, category:p.category,
    color: {en:p.colorEn, ar:p.colorAr}, color_hex:p.hex, price:p.price,
    image:p.image, look_image:p.look || p.image,
    description:{en:p.descriptionEn, ar:p.descriptionAr},
    sizes:[...counts.keys()], size_stock:Object.fromEntries(counts),
  });
  if (error) return error.code === "23505" ? "duplicate" : error.code === "42501" ? "denied" : "failed";
  revalidatePath("/[locale]", "layout");
  return "ok/" + p.slug;
}
