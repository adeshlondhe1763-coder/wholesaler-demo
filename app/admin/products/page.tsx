"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { refreshCatalogFacets } from "../../../lib/revalidate";
import { supabase } from "../../../lib/supabase";
import { LOW_STOCK_AT, rupees } from "../../../lib/pricing";
import Confirm from "../../../components/admin/Confirm";
import {
  Alert,
  Badge,
  Card,
  Empty,
  Icon,
  PageHeader,
  Toggle,
  btn,
  field,
} from "../../../components/admin/ui";

type Row = {
  id: number;
  name: string;
  brand: string;
  category: string;
  pack_size: string | null;
  potency: string | null;
  regular_price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  in_stock: boolean;
  stock_qty: number | null;
  image_url: string | null;
};

const PAGE = 25;
const cols =
  "id, name, brand, category, pack_size, potency, regular_price, sale_price, sale_ends_at, in_stock, stock_qty, image_url";
const statuses = [
  ["all", "All products"],
  ["in", "In stock"],
  ["low", "Low stock"],
  ["out", "Out of stock"],
  ["offer", "On offer"],
] as const;

function offerActive(r: Row) {
  return (
    r.sale_price !== null &&
    r.sale_ends_at !== null &&
    new Date(r.sale_ends_at).getTime() > Date.now()
  );
}

function StockCell({
  row,
  onSaved,
}: {
  row: Row;
  onSaved: (patch: Partial<Row> & { id: number }) => void;
}) {
  const [val, setVal] = useState(
    row.stock_qty === null ? "" : String(row.stock_qty),
  );
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  async function commit() {
    const trimmed = val.trim();
    const next = trimmed === "" ? null : Math.floor(Number(trimmed));
    if (next !== null && (!Number.isFinite(next) || next < 0)) {
      setVal(row.stock_qty === null ? "" : String(row.stock_qty));
      return;
    }
    if (next === row.stock_qty) return;
    setState("saving");
    const { data, error } = await supabase
      .from("products")
      .update({ stock_qty: next })
      .eq("id", row.id)
      .select("id, stock_qty, in_stock")
      .single();
    if (error || !data) {
      setState("error");
      return;
    }
    setState("idle");
    onSaved(data as Partial<Row> & { id: number });
  }

  return (
    <div className="flex items-center gap-2">
      <input
        className={`w-20 rounded-md border px-2 py-1 text-sm tabular-nums outline-none focus:ring-2 focus:ring-brand-600/20 ${
          state === "error"
            ? "border-rose-400"
            : "border-stone-300 focus:border-brand-600"
        }`}
        inputMode="numeric"
        placeholder="—"
        aria-label={`Stock for ${row.name}`}
        value={val}
        onChange={(e) => setVal(e.target.value.replace(/\D/g, "").slice(0, 6))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
      />
      {state === "saving" && (
        <span className="text-xs text-stone-500">Saving…</span>
      )}
      {state === "error" && (
        <span className="text-xs text-rose-600">Not saved</span>
      )}
    </div>
  );
}

export default function ProductsAdmin() {
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<(typeof statuses)[number][0]>("all");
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
    supabase
      .from("product_categories")
      .select("category")
      .order("category")
      .then(({ data }) =>
        setCategories((data ?? []).map((r) => r.category as string)),
      );
  }, []);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    let query = supabase
      .from("products")
      .select(cols, { count: "exact" })
      .is("deleted_at", null)
      .order("name");
    const safe = q.replace(/[,()%*\\"]/g, " ").trim();
    if (safe)
      query = query.or(
        `name.ilike.%${safe}%,brand.ilike.%${safe}%,marg_code.ilike.%${safe}%`,
      );
    if (category) query = query.eq("category", category);
    if (status === "in") query = query.eq("in_stock", true);
    if (status === "out") query = query.eq("in_stock", false);
    if (status === "low")
      query = query.not("stock_qty", "is", null).lte("stock_qty", LOW_STOCK_AT);
    if (status === "offer")
      query = query
        .not("sale_price", "is", null)
        .gt("sale_ends_at", new Date().toISOString());
    const from = (page - 1) * PAGE;
    const {
      data,
      count,
      error: err,
    } = await query.range(from, from + PAGE - 1);
    if (id !== reqId.current) return;
    if (err) setError(err.message);
    else {
      setRows((data ?? []) as Row[]);
      setTotal(count ?? 0);
    }
    setLoading(false);
  }, [q, category, status, page]);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  function patch(p: Partial<Row> & { id: number }) {
    setRows((rs) => rs.map((r) => (r.id === p.id ? { ...r, ...p } : r)));
  }

  async function toggleStock(row: Row, next: boolean) {
    patch({ id: row.id, in_stock: next });
    const { error: err } = await supabase
      .from("products")
      .update({ in_stock: next })
      .eq("id", row.id);
    if (err) {
      patch({ id: row.id, in_stock: row.in_stock });
      setError(err.message);
    }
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
      await refreshCatalogFacets().catch(() => {});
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
          <Link href="/admin/products/new" className={btn.primary}>
            <Icon name="plus" className="size-4" /> Add product
          </Link>
        }
      />

      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <Card flush>
        <div className="grid gap-3 border-b border-stone-100 p-4 sm:grid-cols-[1fr_11rem_11rem]">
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
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y divide-stone-100 ${loading ? "opacity-60" : ""}`}
            >
              {rows.map((r) => {
                const onOffer = offerActive(r);
                const low =
                  r.stock_qty !== null &&
                  r.stock_qty > 0 &&
                  r.stock_qty <= LOW_STOCK_AT;
                return (
                  <tr key={r.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-stone-100 text-stone-400">
                          {r.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={r.image_url}
                              alt=""
                              className="size-full object-cover"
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
                            {[r.brand, r.potency, r.pack_size]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {onOffer ? (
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
                      ) : (
                        <span className="font-medium text-stone-900">
                          {rupees(r.regular_price)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StockCell
                        key={`${r.id}-${r.stock_qty}`}
                        row={r}
                        onSaved={patch}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {!r.in_stock ? (
                        <Badge tone="red">Out of stock</Badge>
                      ) : low ? (
                        <Badge tone="amber">Low stock</Badge>
                      ) : (
                        <Badge tone="green">In stock</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Toggle
                        checked={r.in_stock}
                        onChange={(v) => toggleStock(r, v)}
                        label={`${r.name} available`}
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
