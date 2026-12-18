"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { refreshCatalogFacets } from "../../../lib/revalidate";
import { supabase } from "../../../lib/supabase";
import {
  resolveProductPacks,
  resolveStockStatus,
  rupees,
  type StockStatus,
} from "../../../lib/pricing";
import {
  isMissingStockStatusError,
  isRangeNotSatisfiableError,
} from "../../../lib/productColumns";
import Confirm from "../../../components/admin/Confirm";
import ProductThumb from "../../../components/ProductThumb";
import {
  Alert,
  Badge,
  Card,
  Empty,
  Icon,
  PageHeader,
  btn,
  field,
} from "../../../components/admin/ui";

type Row = {
  id: number;
  name: string;
  brand: string;
  category: string;
  pack_size: string | null;
  pack_prices?: unknown;
  potency: string | null;
  regular_price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  in_stock: boolean;
  stock_status?: string | null;
  stock_qty: number | null;
  image_url: string | null;
};

const PAGE = 25;
const colsLegacy =
  "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, in_stock, stock_qty, image_url";
const colsWithStatus = `${colsLegacy}, stock_status, pack_prices`;
const statuses = [
  ["all", "All products"],
  ["in", "In stock"],
  ["low", "Low stock"],
  ["out", "Out of stock"],
  ["offer", "On offer"],
  ["no_price", "No price set"],
] as const;

function offerActive(r: Row) {
  return (
    r.sale_price !== null &&
    r.sale_ends_at !== null &&
    new Date(r.sale_ends_at).getTime() > Date.now()
  );
}

function StockSelect({
  row,
  onSaved,
  onError,
}: {
  row: Row;
  onSaved: (patch: Partial<Row> & { id: number }) => void;
  onError: (msg: string) => void;
}) {
  const current = resolveStockStatus(
    row.in_stock,
    row.stock_status,
    row.stock_qty,
  );
  const [saving, setSaving] = useState(false);

  async function onChange(next: StockStatus) {
    if (next === current) return;
    setSaving(true);
    const patchObj: Record<string, unknown> = {
      stock_status: next,
      in_stock: next !== "out_of_stock",
      stock_qty: next === "out_of_stock" ? 0 : next === "low_stock" ? 1 : null,
    };
    onSaved({
      id: row.id,
      stock_status: next,
      in_stock: next !== "out_of_stock",
      stock_qty: patchObj.stock_qty as number | null,
    });
    let { error } = await supabase
      .from("products")
      .update(patchObj)
      .eq("id", row.id);
    if (error && isMissingStockStatusError(error.message)) {
      delete patchObj.stock_status;
      ({ error } = await supabase
        .from("products")
        .update(patchObj)
        .eq("id", row.id));
    }
    setSaving(false);
    if (error) {
      onSaved({
        id: row.id,
        stock_status: row.stock_status ?? current,
        in_stock: row.in_stock,
        stock_qty: row.stock_qty,
      });
      onError(error.message);
    } else {
      await refreshCatalogFacets(row.id).catch(() => {});
    }
  }

  return (
    <select
      className="rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 disabled:opacity-60"
      aria-label={`Stock status for ${row.name}`}
      value={current}
      disabled={saving}
      onChange={(e) => onChange(e.target.value as StockStatus)}
    >
      <option value="in_stock">In stock</option>
      <option value="low_stock">Low stock</option>
      <option value="out_of_stock">Out of stock</option>
    </select>
  );
}

export default function ProductsAdmin() {
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<(typeof statuses)[number][0]>("all");
  const [brand, setBrand] = useState("");
  const [brands, setBrands] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [binRow, setBinRow] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setQ(qInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [qInput]);

  useEffect(() => {
    Promise.all([
      supabase.from("product_brands").select("brand").order("brand"),
      supabase
        .from("product_categories")
        .select("category")
        .order("category"),
    ]).then(([brandRes, catRes]) => {
      setBrands(
        (brandRes.data ?? [])
          .map((r) => r.brand)
          .filter((b): b is string => typeof b === "string" && b.length > 0),
      );
      setCategories(
        (catRes.data ?? [])
          .map((r) => r.category)
          .filter((c): c is string => typeof c === "string" && c.length > 0),
      );
    });
  }, []);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    const buildFilteredQuery = (useStockStatusCol: boolean, head = false) => {
      let query = supabase
        .from("products")
        .select(useStockStatusCol ? colsWithStatus : colsLegacy, {
          count: "exact",
          head,
        })
        .is("deleted_at", null);
      if (!head) query = query.order("name");
      const safe = q.replace(/[,()%*\\"]/g, " ").trim();
      if (safe)
        query = query.or(
          `name.ilike.%${safe}%,brand.ilike.%${safe}%,marg_code.ilike.%${safe}%`,
        );
      if (brand) query = query.eq("brand", brand);
      if (category) query = query.eq("category", category);
      if (useStockStatusCol) {
        if (status === "in") query = query.eq("stock_status", "in_stock");
        if (status === "low") query = query.eq("stock_status", "low_stock");
        if (status === "out") query = query.eq("stock_status", "out_of_stock");
      } else {
        if (status === "in") query = query.eq("in_stock", true);
        if (status === "out") query = query.eq("in_stock", false);
        if (status === "low")
          query = query
            .eq("in_stock", true)
            .not("stock_qty", "is", null)
            .gt("stock_qty", 0)
            .lte("stock_qty", 5);
      }
      if (status === "offer")
        query = query
          .not("sale_price", "is", null)
          .gt("sale_ends_at", new Date().toISOString());
      if (status === "no_price") query = query.lte("regular_price", 0);
      if (head) return query;
      const from = (page - 1) * PAGE;
      return query.range(from, from + PAGE - 1);
    };

    let useStockStatusCol = true;
    let { data, count, error: err } = await buildFilteredQuery(true);
    if (err && isMissingStockStatusError(err.message)) {
      useStockStatusCol = false;
      ({ data, count, error: err } = await buildFilteredQuery(false));
    }
    if (id !== reqId.current) return;
    if (isRangeNotSatisfiableError(err) && page > 1) {
      const { count: exactCount, error: countErr } = await buildFilteredQuery(
        useStockStatusCol,
        true,
      );
      if (id !== reqId.current) return;
      if (!countErr) {
        const lastPage = Math.max(1, Math.ceil((exactCount ?? 0) / PAGE));
        setPage(lastPage < page ? lastPage : 1);
        return;
      }
    }
    if (err) setError(err.message);
    else {
      setRows((data ?? []) as unknown as Row[]);
      setTotal(count ?? 0);
    }
    setLoading(false);
  }, [q, brand, category, status, page]);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  function patch(p: Partial<Row> & { id: number }) {
    setRows((rs) => rs.map((r) => (r.id === p.id ? { ...r, ...p } : r)));
  }

  async function moveToBin() {
    if (!binRow) return;
    setBusy(true);
    const { error: err } = await supabase
      .from("products")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", binRow.id);
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      await refreshCatalogFacets(binRow.id).catch(() => {});
      setRows((rs) => rs.filter((r) => r.id !== binRow.id));
      setTotal((t) => Math.max(0, t - 1));
    }
    setBinRow(null);
  }

  const pages = Math.max(1, Math.ceil(total / PAGE));
  const from = total === 0 ? 0 : (page - 1) * PAGE + 1;
  const to = Math.min(total, page * PAGE);

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Search, filter and update your catalogue"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/import" className={btn.secondary}>
              <Icon name="upload" className="size-4" /> Import Excel
            </Link>
            <Link href="/admin/products/new" className={btn.primary}>
              <Icon name="plus" className="size-4" /> Add product
            </Link>
          </div>
        }
      />

      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <Card flush>
        <div className="grid gap-3 border-b border-stone-100 p-4 sm:grid-cols-[1fr_10rem_11rem_11rem]">
          <div className="relative">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400"
            />
            <input
              className={`${field} pl-9`}
              placeholder="Search by name, brand or Marg code"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              aria-label="Search products"
            />
          </div>
          <select
            className={field}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as (typeof statuses)[number][0]);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            {statuses.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select
            className={field}
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by brand"
          >
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            className={field}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock status</th>
                <th className="px-4 py-3">Update stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y divide-stone-100 ${loading ? "opacity-60" : ""}`}
            >
              {rows.map((r) => {
                const onOffer = offerActive(r);
                const stockState = resolveStockStatus(
                  r.in_stock,
                  r.stock_status,
                  r.stock_qty,
                );
                return (
                  <tr key={r.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-100 text-stone-400">
                          {r.image_url ? (
                            <ProductThumb
                              category={r.category}
                              imageUrl={r.image_url}
                              name={r.name}
                              brand={r.brand}
                              potency={r.potency}
                              size={80}
                              imgPadding="p-0"
                              backdrop={false}
                              className="size-full overflow-hidden bg-stone-100"
                            />
                          ) : (
                            <Icon name="image" className="size-5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-stone-900">
                            {r.name}
                          </p>
                          <p className="truncate text-xs text-stone-500">
                            {[r.brand, r.pack_size]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {(() => {
                        const resolved = resolveProductPacks(r);
                        if (!resolved.packs.some((p) => p.hasPrice)) {
                          return <Badge tone="amber">No price set</Badge>;
                        }
                        if (resolved.hasDistinctPrices) {
                          return (
                            <div>
                              <span className="font-medium text-stone-900">
                                {rupees(resolved.minUnitPrice)} –{" "}
                                {rupees(resolved.maxUnitPrice)}
                              </span>
                              <div className="mt-0.5 text-[11px] text-stone-500">
                                {resolved.packs.length} pack sizes
                              </div>
                            </div>
                          );
                        }
                        if (onOffer) {
                          return (
                            <div>
                              <span className="font-semibold text-emerald-700">
                                {rupees(r.sale_price as number)}
                              </span>{" "}
                              <span className="text-xs text-rose-600 line-through">
                                {rupees(r.regular_price)}
                              </span>
                              <div className="mt-0.5">
                                <Badge tone="red">Offer</Badge>
                              </div>
                            </div>
                          );
                        }
                        return (
                          <span className="font-medium text-stone-900">
                            {rupees(r.regular_price)}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3">
                      {stockState === "out_of_stock" ? (
                        <Badge tone="red">Out of stock</Badge>
                      ) : stockState === "low_stock" ? (
                        <Badge tone="amber">Low stock</Badge>
                      ) : (
                        <Badge tone="green">In stock</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StockSelect
                        row={r}
                        onSaved={patch}
                        onError={setError}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/products/${r.id}/edit`}
                          className={btn.small}
                        >
                          <Icon name="pencil" className="size-3.5" /> Edit
                        </Link>
                        <button
                          type="button"
                          className={btn.dangerOutline}
                          onClick={() => setBinRow(r)}
                        >
                          <Icon name="trash" className="size-3.5" /> Bin
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!loading && rows.length === 0 && (
            <Empty
              title="No products match"
              text="Try a different search or clear the filters."
              action={
                <button
                  type="button"
                  className={btn.secondary}
                  onClick={() => {
                    setQInput("");
                    setStatus("all");
                    setBrand("");
                    setCategory("");
                  }}
                >
                  Clear filters
                </button>
              }
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-4 py-3 text-sm text-stone-600">
          <span>
            {total === 0 ? "No products" : `Showing ${from}–${to} of ${total}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className={btn.small}
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span className="px-2 tabular-nums">
              Page {page} of {pages}
            </span>
            <button
              type="button"
              className={btn.small}
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </Card>

      <Confirm
        open={binRow !== null}
        title="Move to the recycle bin?"
        message={
          <>
            <strong>{binRow?.name}</strong> will disappear from the website. You
            can restore it from the recycle bin at any time.
          </>
        }
        confirmLabel="Move to bin"
        tone="danger"
        busy={busy}
        onConfirm={moveToBin}
        onCancel={() => setBinRow(null)}
      />
    </>
  );
}
