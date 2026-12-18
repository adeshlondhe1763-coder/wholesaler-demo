"use client";

import { useCallback, useEffect, useState } from "react";
import { refreshCatalogFacets } from "../../../lib/revalidate";
import { isRangeNotSatisfiableError } from "../../../lib/productColumns";
import { supabase } from "../../../lib/supabase";
import Confirm from "../../../components/admin/Confirm";
import {
  Alert,
  Card,
  Empty,
  PageHeader,
  btn,
} from "../../../components/admin/ui";

type Row = {
  id: number;
  name: string;
  brand: string;
  pack_size: string | null;
  potency: string | null;
  deleted_at: string;
};

const PAGE = 25;

export default function TrashAdmin() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const from = (page - 1) * PAGE;
    const {
      data,
      count,
      error: err,
    } = await supabase
      .from("products")
      .select("id, name, brand, pack_size, potency, deleted_at", {
        count: "exact",
      })
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false })
      .range(from, from + PAGE - 1);
    if (isRangeNotSatisfiableError(err) && page > 1) {
      const { count: exactCount, error: countErr } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .not("deleted_at", "is", null);
      if (!countErr) {
        const lastPage = Math.max(1, Math.ceil((exactCount ?? 0) / PAGE));
        setPage(lastPage < page ? lastPage : 1);
        return;
      }
    }
    if (err) setError(err.message);
    else {
      setRows((data ?? []) as Row[]);
      setTotal(count ?? 0);
    }
  }, [page]);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  async function restore(r: Row) {
    setError(null);
    const { error: err } = await supabase
      .from("products")
      .update({ deleted_at: null })
      .eq("id", r.id);
    if (isRangeNotSatisfiableError(err) && page > 1) {
      const { count: exactCount, error: countErr } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .not("deleted_at", "is", null);
      if (!countErr) {
        const lastPage = Math.max(1, Math.ceil((exactCount ?? 0) / PAGE));
        setPage(lastPage < page ? lastPage : 1);
        return;
      }
    }
    if (err) setError(err.message);
    else {
      await refreshCatalogFacets(r.id).catch(() => {});
      load();
    }
  }

  async function removeForever() {
    if (!target) return;
    setBusy(true);
    const { error: err } = await supabase
      .from("products")
      .delete()
      .eq("id", target.id);
    setBusy(false);
    setTarget(null);
    if (isRangeNotSatisfiableError(err) && page > 1) {
      const { count: exactCount, error: countErr } = await supabase
        .from("products")
        .select("id", { count: "exact", head: true })
        .not("deleted_at", "is", null);
      if (!countErr) {
        const lastPage = Math.max(1, Math.ceil((exactCount ?? 0) / PAGE));
        setPage(lastPage < page ? lastPage : 1);
        return;
      }
    }
    if (err) setError(err.message);
    else {
      await refreshCatalogFacets(target.id).catch(() => {});
      load();
    }
  }

  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <PageHeader
        title="Recycle bin"
        subtitle="Products you removed. Restore them, or delete them for good."
      />
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <Card flush>
        {rows === null ? (
          <div className="h-40 animate-pulse bg-stone-100" />
        ) : rows.length === 0 ? (
          <Empty
            title="The recycle bin is empty"
            text="Products you remove from the catalogue wait here until you delete them for good."
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-stone-900">
                    {r.name}
                  </p>
                  <p className="text-xs text-stone-500">
                    {[r.brand, r.pack_size]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    · removed{" "}
                    {new Date(r.deleted_at).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={btn.secondary}
                    onClick={() => restore(r)}
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    className={btn.dangerOutline}
                    onClick={() => setTarget(r)}
                  >
                    Delete forever
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {total > PAGE && (
          <div className="flex items-center justify-between border-t border-stone-100 px-5 py-3 text-sm text-stone-600">
            <span>{total} products</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={btn.small}
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span className="tabular-nums">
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
        )}
      </Card>

      <Confirm
        open={target !== null}
        title="Delete permanently?"
        message={
          <>
            <strong>{target?.name}</strong> will be removed for good. This
            cannot be undone.
          </>
        }
        confirmLabel="Delete forever"
        tone="danger"
        busy={busy}
        onConfirm={removeForever}
        onCancel={() => setTarget(null)}
      />
    </>
  );
}
