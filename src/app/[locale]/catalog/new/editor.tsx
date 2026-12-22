"use client";
import { useState } from "react";
import { save } from "./actions";
import { Link } from "@/i18n/navigation";

export default function Editor({ar, signedIn}: {ar:boolean; signedIn:boolean}) {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const t = (en:string, arabic:string) => ar ? arabic : en;
  const messages: Record<string,string> = {
    denied:t("Sign-in or editor permission required.", "راجع تسجيل الدخول وصلاحية إدارة المنتجات."),
    invalid:t("Check slug, price, text and image paths.", "راجع الرابط والسعر والنصوص ومسار الصورة."),
    duplicate:t("This slug or ID already exists.", "الرابط أو المعرّف مستخدم بالفعل."),
    sizes:t("Enter unique pairs like M:3, L:2.", "اكتب كل مقاس مرة واحدة مثل M:3, L:2."),
    failed:t("Could not save. Check connection and migrations.", "تعذر الحفظ. راجع الاتصال وتحديثات قاعدة البيانات."),
  };
  const field = (name:string,label:string,placeholder="",type="text",required=true) =>
    <label className="grid gap-1 text-sm">{label}
      <input className="h-12 w-full border border-ink/30 bg-white px-3" required={required}
        type={type} name={name} placeholder={placeholder} dir="auto" />
    </label>;
  return <form className="grid gap-4" onSubmit={async e => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
    setBusy(true);
    setResult("");
    try {
      const state = await save("",data);
      if (!state || state.startsWith("ok/")) form.reset();
      setResult(state);
    } catch { setResult("failed"); } finally { setBusy(false); }
  }}>
    {signedIn ? <>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("en","Name")}{field("ar","الاسم")}
        {field("slug",t("Product slug","رابط المنتج المختصر"),"cotton-tee")}
        {field("price",t("Price (EGP)","السعر بالجنيه"),"350","number")}
        {field("colorEn","Color")}{field("colorAr","اللون")}
        {field("hex",t("Swatch","عينة اللون"),"","color")}
        <label>{t("Category","الفئة")}<select name="category" className="block h-12 w-full border px-2">
          <option value="tops">{t("Tops","ملابس علوية")}</option>
          <option value="bottoms">{t("Bottoms","ملابس سفلية")}</option>
        </select></label>
      </div>
      {field("quantities",t("Stock by size","المخزون حسب المقاس"),"M:3, L:2, XL:0")}
      {field("image",t("Image URL or local path","رابط الصورة أو مسارها"),"/media/products/base-tee.webp")}
      {field("look",t("Second image (optional)","صورة إضافية اختيارية"),"","text",false)}
      {field("descriptionEn","Description","","text",false)}{field("descriptionAr","الوصف","","text",false)}
    </> : <>{field("email",t("Editor email","بريد المسؤول"),"","email")}{field("password",t("Password","كلمة المرور"),"","password")}</>}
    <button name="action" value={signedIn ? "create":"login"} disabled={busy} className="bg-forest p-4 text-white disabled:opacity-50">
      {busy ? "…" : signedIn ? t("Publish product","نشر المنتج") : t("Sign in","تسجيل الدخول")}
    </button>
    <div role="status">{result.startsWith("ok/") ?
      <Link className="underline" href={"/product/"+result.slice(3)}>{t("Product saved. View product","تم الحفظ. عرض المنتج")}</Link> : messages[result]}</div>
    {signedIn && <button name="action" value="logout" formNoValidate disabled={busy}>{t("Sign out","تسجيل الخروج")}</button>}
  </form>;
}
