import { setRequestLocale } from "next-intl/server";
import { getSupabaseServer } from "@/lib/supabase/server";
import Editor from "./editor";

export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const db = await getSupabaseServer();
  const user = db && (await db.auth.getUser()).data.user;
  return <main className="mx-auto max-w-2xl px-5 py-12">
    <p className="eyebrow">YUZU / Catalog</p>
    <h1 className="my-6 text-3xl font-semibold">{locale === "ar" ? "إضافة منتج" : "Add product"}</h1>
    {db ? <Editor ar={locale === "ar"} signedIn={user?.app_metadata.yuzu_catalog === "editor"} />
      : <p>{locale === "ar" ? "اتصال Supabase غير مُعدّ." : "Supabase is not configured."}</p>}
  </main>;
}
