"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import { refreshCatalogFacets } from "../../../lib/revalidate";
import Confirm from "../../../components/admin/Confirm";
import {
  Alert,
  Badge,
  Card,
  Empty,
  Field,
  PageHeader,
  btn,
  field,
} from "../../../components/admin/ui";

type Offer = {
  id: number;
  name: string;
  percent: number;
  brand: string | null;
  category: string | null;
  applies_to_all: boolean;
  ends_at: string;
  product_count: number;
};
type Scope = "all" | "brand" | "category" | "both";

const pad = (n: number) => String(n).padStart(2, "0");

function endOfDay(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`;
}

function scopeLabel(o: Offer) {
  if (o.applies_to_all) return "All products";
  return [
    o.brand && `Brand: ${o.brand}`,
    o.category && `Category: ${o.category}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function endsIn(iso: string) {
  const hours = (new Date(iso).getTime() - Date.now()) / 36e5;
  if (hours < 24) return "Ends today";
  const days = Math.ceil(hours / 24);
  return `Ends in ${days} ${days === 1 ? "day" : "days"}`;
}

export default function OffersAdmin() {
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [percent, setPercent] = useState("");
  const [scope, setScope] = useState<Scope>("brand");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [preview, setPreview] = useState<{
    priced: number;
    unpriced: number;
  } | null>(null);

  const [confirmStart, setConfirmStart] = useState(false);
  const [endTarget, setEndTarget] = useState<Offer | "all" | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOffers = useCallback(async () => {
    const { data, error: err } = await supabase
      .from("sales_overview")
      .select(
        "id, name, percent, brand, category, applies_to_all, ends_at, product_count",
      )
      .is("ended_at", null)
      .gt("ends_at", new Date().toISOString())
      .order("ends_at", { ascending: true });
    if (err) setError(err.message);
    else setOffers((data ?? []) as Offer[]);
  }, []);

  useEffect(() => {
    queueMicrotask(loadOffers);
    supabase
      .from("product_brands")
      .select("brand")
      .order("brand")
      .then(({ data }) =>
        setBrands((data ?? []).map((r) => r.brand as string)),
      );
    supabase
      .from("product_categories")
      .select("category")
      .order("category")
      .then(({ data }) =>
        setCategories((data ?? []).map((r) => r.category as string)),
      );
  }, [loadOffers]);

  const needsBrand = scope === "brand" || scope === "both";
  const needsCategory = scope === "category" || scope === "both";

  // How many products would this offer change?
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if ((needsBrand && !brand) || (needsCategory && !category)) {
        queueMicrotask(() => setPreview(null));
        return;
      }
      const scopeFilter = (gtZero: boolean) => {
        let q = supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .is("deleted_at", null);
        if (needsBrand) q = q.eq("brand", brand);
        if (needsCategory) q = q.eq("category", category);
        return gtZero ? q.gt("regular_price", 0) : q.lte("regular_price", 0);
      };
      const [pricedRes, unpricedRes] = await Promise.all([
        scopeFilter(true),
        scopeFilter(false),
      ]);
      if (!cancelled) {
        setPreview({
          priced: pricedRes.count ?? 0,
          unpriced: unpricedRes.count ?? 0,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [scope, brand, category, needsBrand, needsCategory]);

  function problem(): string | null {
    if (!name.trim()) return "Give the offer a name, for example Diwali Sale.";
    const p = Number(percent);
    if (!Number.isFinite(p) || p < 1 || p > 90)
      return "The discount must be between 1% and 90%.";
    if (needsBrand && !brand) return "Choose a brand.";
    if (needsCategory && !category) return "Choose a category.";
    if (!endsAt) return "Choose when the offer ends.";
    if (new Date(endsAt).getTime() <= Date.now())
      return "The end time must be in the future.";
    if (preview && preview.priced === 0) {
      return preview.unpriced > 0
        ? "These products are currently ₹0 (Price on request). Add a regular price (> ₹0) in Products before starting a discount offer."
        : "No priced products match that selection.";
    }
    return null;
  }

  function review() {
    setError(null);
    setSuccess(null);
    const p = problem();
    if (p) {
      setError(p);
      return;
    }
    setConfirmStart(true);
  }

  async function start() {
    setBusy(true);
    const { data, error: err } = await supabase.rpc("apply_sale", {
      p_name: name.trim(),
      p_percent: Number(percent),
      p_ends_at: new Date(endsAt).toISOString(),
      p_brand: needsBrand ? brand : null,
      p_category: needsCategory ? category : null,
      p_all: scope === "all",
    });
    setBusy(false);
    setConfirmStart(false);
    if (err) {
      setError(
        err.message.toLowerCase().includes("no products matched")
          ? "No priced products match that selection. Add a regular price (> ₹0) in Products before starting a discount offer."
          : err.message,
      );
      return;
    }
    try {
      await refreshCatalogFacets();
    } catch {
      setError("Offer was applied, but the cached catalog could not be refreshed.");
      return;
    }
    setSuccess(`“${name.trim()}” is live on ${data} products.`);
    setName("");
    setPercent("");
    setEndsAt("");
    loadOffers();
  }

  async function end() {
    if (!endTarget) return;
    setBusy(true);
    const { error: err } =
      endTarget === "all"
        ? await supabase.rpc("end_all_sales")
        : await supabase.rpc("end_sale", { p_sale_id: endTarget.id });
    setBusy(false);
    setEndTarget(null);
    if (err) {
      setError(
        err.message.toLowerCase().includes("no products matched")
          ? "No priced products match that selection. Add a regular price (> ₹0) in Products before starting a discount offer."
          : err.message,
      );
      return;
    }
    try {
      await refreshCatalogFacets();
    } catch {
      setError("Offer ended, but the cached catalog could not be refreshed.");
      return;
    }
    setSuccess(
      endTarget === "all"
        ? "All offers have ended."
        : `“${endTarget.name}” has ended.`,
    );
    loadOffers();
  }

  const scopes: [Scope, string][] = [
    ["brand", "A brand"],
    ["category", "A category"],
    ["both", "Brand and category"],
    ["all", "All products"],
  ];

  return (
    <>
      <PageHeader
        title="Offers"
        subtitle="Run discounts for a brand, a category or the whole range"
      />

      <div className="mb-4 space-y-3">
        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card
          title="Start an offer"
          description="The discount is applied to regular prices and ends automatically"
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <Field
                label="Offer name"
                required
                hint="Shown to the shop team only"
              >
                <input
                  className={field}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  placeholder="Diwali Sale"
                />
              </Field>
              <Field label="Discount (%)" required>
                <input
                  className={field}
                  inputMode="decimal"
                  value={percent}
                  onChange={(e) =>
                    setPercent(e.target.value.replace(/[^\d.]/g, ""))
                  }
                  placeholder="10"
                />
              </Field>
            </div>

            <div>
              <p className="mb-1 text-xs font-medium text-stone-700">
                Apply to
              </p>
              <div className="flex flex-wrap gap-2">
                {scopes.map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setScope(v)}
                    aria-pressed={scope === v}
                    className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                      scope === v
                        ? "border-brand-800 bg-brand-800 text-white"
                        : "border-stone-300 bg-white text-stone-700 hover:border-brand-600"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {(needsBrand || needsCategory) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {needsBrand && (
                  <Field label="Brand" required>
                    <select
                      className={field}
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                    >
                      <option value="">Choose a brand</option>
                      {brands.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                {needsCategory && (
                  <Field label="Category" required>
                    <select
                      className={field}
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="">Choose a category</option>
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
              </div>
            )}

            <Field label="Offer ends" required>
              <input
                className={field}
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              {[
                ["Tonight", 0],
                ["3 days", 3],
                ["7 days", 7],
                ["30 days", 30],
              ].map(([l, d]) => (
                <button
                  key={l}
                  type="button"
                  className={btn.small}
                  onClick={() => setEndsAt(endOfDay(d as number))}
                >
                  {l}
                </button>
              ))}
            </div>

            <div className="rounded-lg bg-stone-50 px-4 py-3 text-sm text-stone-700">
              {preview === null ? (
                "Choose what the offer applies to."
              ) : preview.priced > 0 ? (
                <>
                  This will discount <strong>{preview.priced}</strong>{" "}
                  {preview.priced === 1 ? "product" : "products"}.
                  {preview.unpriced > 0 && (
                    <p className="mt-1 text-xs text-amber-700">
                      {preview.unpriced}{" "}
                      {preview.unpriced === 1 ? "product is" : "products are"}{" "}
                      priced at ₹0 (Price on request) and will be skipped.
                    </p>
                  )}
                </>
              ) : preview.unpriced > 0 ? (
                <p className="text-amber-800">
                  <strong>{preview.unpriced}</strong>{" "}
                  {preview.unpriced === 1 ? "product is" : "products are"}{" "}
                  currently ₹0 (Price on request). Set regular prices in{" "}
                  <strong>Products</strong> first to run a % discount.
                </p>
              ) : (
                "No products match that selection."
              )}
              <p className="mt-1 text-xs text-stone-500">
                Products already on an offer will move to this one.
              </p>
            </div>

            <button type="button" className={btn.primary} onClick={review}>
              Review and start
            </button>
          </div>
        </Card>

        <Card
          title="Running now"
          description="These offers are live on the website"
          actions={
            offers && offers.length > 1 ? (
              <button
                type="button"
                className={btn.dangerOutline}
                onClick={() => setEndTarget("all")}
              >
                End all
              </button>
            ) : undefined
          }
          flush
        >
          {offers === null ? (
            <div className="h-40 animate-pulse bg-stone-100" />
          ) : offers.length === 0 ? (
            <Empty
              title="No offers are running"
              text="Offers you start will be listed here."
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {offers.map((o) => (
                <li key={o.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-900">
                        {o.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {scopeLabel(o)}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {o.product_count} products · {endsIn(o.ends_at)} (
                        {new Date(o.ends_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                        )
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge tone="red">{o.percent}% off</Badge>
                      <button
                        type="button"
                        className={btn.dangerOutline}
                        onClick={() => setEndTarget(o)}
                      >
                        End offer
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Confirm
        open={confirmStart}
        title="Start this offer?"
        message={
          <>
            <strong>{name.trim()}</strong>: {percent}% off on{" "}
            {preview?.priced ?? 0} products
            {needsBrand && brand ? ` from ${brand}` : ""}
            {needsCategory && category ? ` in ${category}` : ""}, ending{" "}
            {endsAt
              ? new Date(endsAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : ""}
            . It goes live on the website straight away.
          </>
        }
        confirmLabel="Start offer"
        busy={busy}
        onConfirm={start}
        onCancel={() => setConfirmStart(false)}
      />

      <Confirm
        open={endTarget !== null}
        title={endTarget === "all" ? "End all offers?" : "End this offer?"}
        message={
          endTarget === "all" ? (
            <>
              Every running offer will stop and prices return to normal on the
              website.
            </>
          ) : (
            <>
              <strong>
                {endTarget && typeof endTarget === "object"
                  ? endTarget.name
                  : ""}
              </strong>{" "}
              will stop and its products return to their regular prices.
            </>
          )
        }
        confirmLabel="End offer"
        tone="danger"
        busy={busy}
        onConfirm={end}
        onCancel={() => setEndTarget(null)}
      />
    </>
  );
}
