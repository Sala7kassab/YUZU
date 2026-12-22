"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { BagProduct } from "@/lib/content/types";
import { useBag } from "@/lib/bag";
import { money, pick } from "@/lib/i18n";
import {
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD,
  checkoutCustomerSchema,
  computeTotalsSafe,
} from "@/lib/pricing";
import { placeOrder } from "@/app/actions/place-order";
import type { PlaceOrderCode } from "@/app/actions/place-order";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Arrow, Check } from "@/components/Icons";

type Field = "name" | "phone" | "governorate" | "address" | "notes";
type FormValues = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "error"; code: PlaceOrderCode; reason?: string; message: string }
  | { kind: "done"; orderNumber: string; total: number };

const EMPTY: FormValues = { name: "", phone: "", governorate: "", address: "", notes: "" };

const FIELD_ORDER: Field[] = ["name", "phone", "governorate", "address", "notes"];

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** Phones typed in Arabic-Indic digits, with spaces or dashes, become a plain 01… number. */
function normalizePhone(v: string) {
  return v
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[\s()\-.]/g, "");
}

const isField = (v: unknown): v is Field => typeof v === "string" && FIELD_ORDER.includes(v as Field);

export default function CheckoutForm({ products }: { products: BagProduct[] }) {
  const locale = useLocale();
  const t = useTranslations("checkout");
  const { items, count, clear } = useBag();

  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  // localStorage is read after mount, so the first paint must not claim "empty bag".
  const [ready, setReady] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => setReady(true), []);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // Only lines the catalog still knows can be priced; anything else is a stale bag.
  const known = items.filter((i) => byId.has(i.id));
  const missing = items.filter((i) => !byId.has(i.id));
  const priced = computeTotalsSafe(known, products);
  const totals = priced.ok ? priced.totals : null;
  const pending = status.kind === "submitting";

  const submitError =
    status.kind === "error"
      ? status.code === "not_configured"
        ? t("errors.notConfigured")
        : status.code === "failed"
          ? t("errors.failed")
          : status.reason === "insufficient_stock"
            ? t("errors.stock")
            : status.reason === "unknown_product"
              ? t("errors.unavailable")
              : status.reason === "empty_cart"
                ? t("errors.empty")
                : t("errors.invalid")
      : null;

  const overStock = new Map(totals?.lines.filter(l => !l.available).map(l => [JSON.stringify([l.id, l.size]), l.stock]));
  const blocked = overStock.size > 0 || known.length === 0 || missing.length > 0 || !priced.ok;
  // Some bag lines cannot be priced at all (delisted product, or a broken line).
  const unavailable = missing.length > 0 || !priced.ok;

  function set(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));
    if (status.kind === "error") setStatus({ kind: "idle" });
  }

  function validate(clean: FormValues): Errors {
    const parsed = checkoutCustomerSchema.safeParse(clean);
    if (parsed.success) return {};
    const out: Errors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (isField(field) && !out[field]) out[field] = t(`errors.${field}`);
    }
    return out;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || blocked) return;

    const clean: FormValues = {
      name: values.name.trim(),
      phone: normalizePhone(values.phone),
      governorate: values.governorate,
      address: values.address.trim(),
      notes: values.notes.trim(),
    };

    const found = validate(clean);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setStatus({ kind: "idle" });
      const first = FIELD_ORDER.find((f) => found[f]);
      if (first) formRef.current?.querySelector<HTMLElement>(`#co-${first}`)?.focus();
      return;
    }

    setErrors({});
    setStatus({ kind: "submitting" });

    try {
      const result = await placeOrder({
        customer: clean,
        items: known.map((i) => ({ id: i.id, qty: i.qty, ...(i.size ? { size: i.size } : {}) })),
        locale: locale === "ar" ? "ar" : "en",
      });

      if (result.ok) {
        clear();
        setStatus({ kind: "done", orderNumber: result.orderNumber, total: result.total });
        return;
      }

      if (result.code === "invalid" && result.fields?.length) {
        const next: Errors = {};
        for (const field of result.fields) if (isField(field)) next[field] = t(`errors.${field}`);
        setErrors(next);
      }
      setStatus({ kind: "error", code: result.code, reason: result.reason, message: result.message });
    } catch {
      setStatus({ kind: "error", code: "failed", reason: "unexpected", message: t("errors.failed") });
    }
  }

  // ---- states -------------------------------------------------------------

  if (!ready) {
    return (
      <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10">
        <div className="h-64 animate-pulse border border-ink/10 bg-ink/[0.03]" aria-hidden />
      </div>
    );
  }

  if (status.kind === "done") {
    return (
      <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10">
        <div className="mx-auto max-w-xl border border-ink/10 bg-sand-50 p-6 md:p-10">
          <span className="grid size-12 place-items-center bg-forest text-sand">
            <Check className="size-5" />
          </span>
          <h2 className="display mt-6 text-[clamp(30px,5vw,52px)] text-ink">{t("successTitle")}</h2>
          <p className="mt-3 text-[14px] leading-relaxed text-ink/65">{t("successBody")}</p>

          <dl className="mt-8 border-t border-ink/10 pt-5 text-[13px]">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="eyebrow text-ink/45">{t("orderNumber")}</dt>
              <dd dir="ltr" className="tabular-nums tracking-wide text-ink">
                {status.orderNumber}
              </dd>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-4">
              <dt className="eyebrow text-ink/45">{t("dueOnDelivery")}</dt>
              <dd className="text-[16px] tabular-nums text-ink">{money(status.total, locale)}</dd>
            </div>
          </dl>

          <ButtonLink href="/shop" size="lg" className="mt-8 w-full" icon={<Arrow className="size-4 rtl:-scale-x-100" />}>
            {t("successCta")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10">
        <div className="mx-auto flex max-w-xl flex-col items-center border border-ink/10 bg-sand-50 px-6 py-16 text-center">
          <p className="text-[16px] font-medium text-ink">{t("empty")}</p>
          <p className="mt-2 max-w-[34ch] text-[13px] leading-relaxed text-ink/60">{t("emptyHint")}</p>
          <ButtonLink href="/shop" variant="outline" size="md" className="mt-6">
            {t("emptyCta")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  // ---- checkout -----------------------------------------------------------

  const describedBy = (field: Field) => (errors[field] ? `co-${field}-error` : undefined);

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-24 md:px-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-16">
        {/* Summary: first on phones, right-hand column from lg. */}
        <aside className="row-start-1 lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24">
          <div className="border border-ink/10 bg-sand-50">
            <div className="flex items-baseline justify-between gap-4 border-b border-ink/10 px-5 py-4">
              <h2 className="eyebrow text-ink/50">{t("summary")}</h2>
              <p className="text-[12px] tabular-nums text-ink/45">{t("pieces", { n: count })}</p>
            </div>

            <ul className="max-h-[46svh] overflow-y-auto overscroll-contain px-5 py-2">
              {known.map((line) => {
                const product = byId.get(line.id);
                if (!product) return null;
                const name = pick(product.name, locale);
                const limit = overStock.get(JSON.stringify([line.id, line.size]));
                return (
                  <li key={`${line.id}::${line.size ?? ""}`} className="flex gap-3 border-b border-ink/10 py-3 last:border-b-0">
                    <div className="relative h-16 w-12 shrink-0 overflow-hidden bg-white">
                      <Image src={product.image} alt={name} fill sizes="48px" className="object-cover object-top" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ink">{name}</p>
                      <p className="mt-0.5 text-[12px] text-ink/55">
                        {pick(product.color, locale)}
                        {line.size ? ` · ${line.size}` : ""} · ×{line.qty}
                      </p>
                      {limit !== undefined ? (
                        <p className="mt-1 text-[11px] text-purple">
                          {limit <= 0 ? t("soldOut") : t("stockLeft", { n: limit })}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-[13px] tabular-nums text-ink">
                      {money(product.price * line.qty, locale)}
                    </p>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-ink/10 px-5 py-4 text-[13px]">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink/55">{t("subtotal")}</span>
                <span className="tabular-nums text-ink">{money(totals?.subtotal ?? 0, locale)}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-4">
                <span className="text-ink/55">{t("shipping")}</span>
                <span className="tabular-nums text-ink">
                  {totals && totals.shipping === 0 ? t("free") : money(totals?.shipping ?? 0, locale)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-ink/45">
                {t("freeOver", { amount: money(FREE_SHIPPING_THRESHOLD, locale) })}
              </p>
              <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-ink/10 pt-3">
                <span className="eyebrow text-ink/50">{t("total")}</span>
                <span className="text-[18px] tabular-nums text-ink">{money(totals?.total ?? 0, locale)}</span>
              </div>
            </div>

            <div className="border-t border-ink/10 bg-forest px-5 py-4 text-sand">
              <p className="text-[13px] font-semibold">{t("codTitle")}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-sand/70">{t("codBody")}</p>
            </div>
          </div>
        </aside>

        <div className="row-start-2 lg:col-start-1 lg:row-start-1">
          <form ref={formRef} onSubmit={onSubmit} noValidate className="max-w-2xl">
            <h2 className="eyebrow mb-5 text-ink/50">{t("details")}</h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t("name")} htmlFor="co-name" error={errors.name} errorId="co-name-error" className="sm:col-span-2">
                <input
                  id="co-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={values.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder={t("namePlaceholder")}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={describedBy("name")}
                  className={inputCls(Boolean(errors.name))}
                />
              </Field>

              <Field
                label={t("phone")}
                htmlFor="co-phone"
                error={errors.phone}
                errorId="co-phone-error"
                hint={errors.phone ? undefined : t("phoneHint")}
              >
                <input
                  id="co-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  value={values.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  onBlur={(e) => setValues((v) => ({ ...v, phone: normalizePhone(e.target.value) }))}
                  placeholder={t("phonePlaceholder")}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={describedBy("phone")}
                  className={`${inputCls(Boolean(errors.phone))} text-start`}
                />
              </Field>

              <Field label={t("governorate")} htmlFor="co-governorate" error={errors.governorate} errorId="co-governorate-error">
                <select
                  id="co-governorate"
                  name="governorate"
                  value={values.governorate}
                  onChange={(e) => set("governorate", e.target.value)}
                  aria-invalid={Boolean(errors.governorate)}
                  aria-describedby={describedBy("governorate")}
                  className={`${inputCls(Boolean(errors.governorate))} ${values.governorate ? "" : "text-ink/40"}`}
                >
                  <option value="" disabled>
                    {t("governoratePlaceholder")}
                  </option>
                  {EGYPT_GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.id} className="text-ink">
                      {pick(g.label, locale)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label={t("address")}
                htmlFor="co-address"
                error={errors.address}
                errorId="co-address-error"
                className="sm:col-span-2"
              >
                <textarea
                  id="co-address"
                  name="address"
                  rows={2}
                  autoComplete="street-address"
                  value={values.address}
                  onChange={(e) => set("address", e.target.value)}
                  placeholder={t("addressPlaceholder")}
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={describedBy("address")}
                  className={`${inputCls(Boolean(errors.address))} min-h-[76px] resize-y py-3`}
                />
              </Field>

              <Field label={t("notes")} htmlFor="co-notes" error={errors.notes} errorId="co-notes-error" className="sm:col-span-2">
                <textarea
                  id="co-notes"
                  name="notes"
                  rows={2}
                  value={values.notes}
                  maxLength={500}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder={t("notesPlaceholder")}
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={describedBy("notes")}
                  className={`${inputCls(Boolean(errors.notes))} min-h-[76px] resize-y py-3`}
                />
              </Field>
            </div>

            {unavailable && (
              <p role="alert" className="mt-6 border border-purple/40 bg-purple/5 p-3 text-[13px] text-ink">
                {t("unavailable")}{" "}
                <ButtonLink href="/shop" variant="ghost" size="sm" shape="pill" className="ms-1 align-middle">
                  {t("unavailableCta")}
                </ButtonLink>
              </p>
            )}

            {submitError && !unavailable && (
              <p role="alert" className="mt-6 border border-purple/40 bg-purple/5 p-3 text-[13px] text-ink">
                {submitError}
              </p>
            )}

            <p aria-live="polite" className="mt-6 flex items-baseline justify-between gap-4 border-t border-ink/10 pt-4">
              <span className="eyebrow text-ink/45">{t("total")}</span>
              <span className="text-[18px] tabular-nums text-ink">{money(totals?.total ?? 0, locale)}</span>
            </p>

            <Button
              type="submit"
              size="lg"
              disabled={pending || blocked}
              aria-busy={pending}
              className="mt-4 w-full"
              icon={<Arrow className="size-4 rtl:-scale-x-100" />}
            >
              {pending ? t("submitting") : t("submit")}
            </Button>

            <p className="mt-3 text-[11px] leading-relaxed text-ink/45">{t("recheck")}</p>
          </form>
        </div>
      </div>
    </div>
  );
}

function inputCls(invalid: boolean) {
  return `h-12 w-full border bg-transparent px-3 text-ink transition-colors placeholder:text-ink/35 focus:outline-none ${
    invalid ? "border-purple focus:border-purple" : "border-ink/15 focus:border-ink/60"
  }`;
}

function Field({
  label,
  htmlFor,
  error,
  errorId,
  hint,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  errorId: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="eyebrow mb-2 block text-ink/50">
        {label}
      </label>
      {children}
      {error ? (
        <p id={errorId} className="mt-1.5 text-[12px] text-purple">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] text-ink/45">{hint}</p>
      ) : null}
    </div>
  );
}
