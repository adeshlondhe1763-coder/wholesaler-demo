"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  resolveStockStatus,
  STOCK_LOW_SENTINEL,
} from "../../lib/pricing";
import { isMissingStockStatusError } from "../../lib/productColumns";
import {
  Badge,
  Card,
  Empty,
  Icon,
  PageHeader,
  Stat,
  btn,
} from "../../components/admin/ui";

type LowRow = {
  id: number;
  name: string;
  brand: string;
  in_stock: boolean;
  stock_status?: string | null;
  stock_qty: number | null;
};
type Offer = {
  id: number;
  name: string;
  percent: number;
  ends_at: string;
  product_count: number;
};
type Data = {
  products: number;
  out: number;
  low: number;
  offers: number;
  bin: number;
  lowRows: LowRow[];
  offerRows: Offer[];
};

function endsIn(iso: string) {
  const hours = (new Date(iso).getTime() - Date.now()) / 36e5;
  if (hours < 24) return "Ends today";
  const days = Math.ceil(hours / 24);
  return `Ends in ${days} ${days === 1 ? "day" : "days"}`;
}

export default function Dashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const now = new Date().toISOString();
      const head = { count: "exact" as const, head: true };
      const fetchStats = (useStockStatusCol: boolean) =>
        Promise.all([
          supabase.from("products").select("id", head).is("deleted_at", null),
          useStockStatusCol
            ? supabase
                .from("products")
                .select("id", head)
                .is("deleted_at", null)
                .eq("stock_status", "out_of_stock")
            : supabase
                .from("products")
                .select("id", head)
                .is("deleted_at", null)
                .eq("in_stock", false),
          useStockStatusCol
            ? supabase
                .from("products")
                .select("id", head)
                .is("deleted_at", null)
                .eq("stock_status", "low_stock")
            : supabase
                .from("products")
                .select("id", head)
                .is("deleted_at", null)
                .eq("in_stock", true)
                .not("stock_qty", "is", null)
                .gt("stock_qty", 0)
                .lte("stock_qty", STOCK_LOW_SENTINEL),
          supabase
            .from("sales_overview")
            .select("id", head)
            .is("ended_at", null)
            .gt("ends_at", now),
          supabase
            .from("products")
            .select("id", head)
            .not("deleted_at", "is", null),
          useStockStatusCol
            ? supabase
                .from("products")
                .select("id, name, brand, in_stock, stock_status, stock_qty")
                .is("deleted_at", null)
                .in("stock_status", ["low_stock", "out_of_stock"])
                .order("stock_status", { ascending: false })
                .limit(6)
            : supabase
                .from("products")
                .select("id, name, brand, in_stock, stock_qty")
                .is("deleted_at", null)
                .or(
                  `in_stock.eq.false,and(stock_qty.not.is.null,stock_qty.lte.${STOCK_LOW_SENTINEL})`,
                )
                .limit(6),
          supabase
            .from("sales_overview")
            .select("id, name, percent, ends_at, product_count")
            .is("ended_at", null)
            .gt("ends_at", now)
            .order("ends_at", { ascending: true })
            .limit(5),
        ]);

      let res = await fetchStats(true);
      if (res.some((r) => isMissingStockStatusError(r.error?.message))) {
        res = await fetchStats(false);
      }
      if (cancelled) return;
      const failed = res.find((r) => r.error);
      if (failed?.error) {
        setError(failed.error.message);
        return;
      }
      setData({
        products: res[0].count ?? 0,
        out: res[1].count ?? 0,
        low: res[2].count ?? 0,
        offers: res[3].count ?? 0,
        bin: res[4].count ?? 0,
        lowRows: (res[5].data ?? []) as LowRow[],
        offerRows: (res[6].data ?? []) as Offer[],
      });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={today}
        actions={
          <>
            <Link href="/admin/offers" className={btn.secondary}>
              <Icon name="tag" className="size-4" /> Start an offer
            </Link>
            <Link href="/admin/products/new" className={btn.primary}>
              <Icon name="plus" className="size-4" /> Add product
            </Link>
          </>
        }
      />

      {error && (
        <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Stat
          label="Products"
          value={data?.products ?? null}
          hint={data ? `${data.out} out of stock` : undefined}
          icon="box"
          href="/admin/products"
        />
        <Stat
          label="Needs restocking"
          value={data?.low ?? null}
          hint="Marked as Low stock"
          icon="box"
          tone="amber"
          href="/admin/products"
        />
        <Stat
          label="Live offers"
          value={data?.offers ?? null}
          icon="tag"
          tone="red"
          href="/admin/offers"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card
          title="Running low"
          description="Products marked Low stock or Out of stock"
          flush
        >
          {!data ? (
            <div className="h-40 animate-pulse bg-stone-100" />
          ) : data.lowRows.length === 0 ? (
            <Empty
              title="Nothing is running low"
              text="Products set to Low stock or Out of stock appear here."
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {data.lowRows.map((r) => {
                const st = resolveStockStatus(
                  r.in_stock,
                  r.stock_status,
                  r.stock_qty,
                );
                return (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900">
                        {r.name}
                      </p>
                      <p className="text-xs text-stone-500">{r.brand}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={st === "out_of_stock" ? "red" : "amber"}>
                        {st === "out_of_stock" ? "Out of stock" : "Low stock"}
                      </Badge>
                      <Link
                        href={`/admin/products/${r.id}/edit`}
                        className={btn.small}
                      >
                        Update
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Active offers"
          description="Discounts currently running on the website"
          flush
        >
          {!data ? (
            <div className="h-40 animate-pulse bg-stone-100" />
          ) : data.offerRows.length === 0 ? (
            <Empty
              title="No offers are running"
              text="Start an offer for a brand, a category or the whole range."
              action={
                <Link href="/admin/offers" className={btn.primary}>
                  Start an offer
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-stone-100">
              {data.offerRows.map((o) => (
                <li
                  key={o.id}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-stone-900">
                      {o.name}
                    </p>
                    <p className="text-xs text-stone-500">
                      {o.product_count} products · {endsIn(o.ends_at)}
                    </p>
                  </div>
                  <Badge tone="red">{o.percent}% off</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {data && data.bin > 0 && (
        <p className="mt-6 text-sm text-stone-500">
          {data.bin} {data.bin === 1 ? "product is" : "products are"} in the{" "}
          <Link
            href="/admin/trash"
            className="font-medium text-brand-700 underline"
          >
            recycle bin
          </Link>
          .
        </p>
      )}
    </>
  );
}
