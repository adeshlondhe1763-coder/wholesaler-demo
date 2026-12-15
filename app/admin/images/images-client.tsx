"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Alert,
  Badge,
  Card,
  Empty,
  Icon,
  PageHeader,
  btn,
} from "../../../components/admin/ui";
import {
  buildBulkReportCsv,
  matchBulkImageFiles,
  type BulkMatchEntry,
  type BulkMatchSummary,
  type BulkProductTarget,
  type BulkUploadReportRow,
} from "../../../lib/bulkImageMatch";
import {
  compressProductImage,
  deleteProductImageByPath,
  deleteProductImageByUrl,
  uploadProductImage,
} from "../../../lib/productImage";
import { isRangeNotSatisfiableError } from "../../../lib/productColumns";
import { supabase } from "../../../lib/supabase";

type PreviewItem = {
  entry: BulkMatchEntry<File>;
  thumbUrl: string;
};

const kindTone = {
  matched: "green",
  ambiguous: "amber",
  duplicate: "amber",
  unmatched: "gray",
  invalid: "red",
} as const;

const resultTone = {
  uploaded: "green",
  failed: "red",
  skipped_ambiguous: "amber",
  skipped_duplicate: "amber",
  skipped_unmatched: "gray",
  skipped_invalid: "red",
} as const;

export default function BulkImagesAdmin() {
  const [products, setProducts] = useState<BulkProductTarget[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<BulkMatchSummary<File> | null>(null);
  const [previews, setPreviews] = useState<PreviewItem[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [report, setReport] = useState<BulkUploadReportRow[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const thumbUrlsRef = useRef<string[]>([]);

  const revokeAll = useCallback((urls: string[]) => {
    for (const u of urls) URL.revokeObjectURL(u);
  }, []);

  const loadProducts = useCallback(async () => {
    setError(null);
    const all: BulkProductTarget[] = [];
    const pageSize = 1000;
    for (let from = 0; ; from += pageSize) {
      const { data, error: err } = await supabase
        .from("products")
        .select("id, name, brand, potency, pack_size, marg_code, image_url")
        .is("deleted_at", null)
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);
      if (isRangeNotSatisfiableError(err) && from > 0) break;
      if (err) {
        setError(err.message);
        return;
      }
      const batch = (data ?? []) as BulkProductTarget[];
      all.push(...batch);
      if (batch.length < pageSize) break;
    }
    setProducts(all);
  }, []);

  useEffect(() => {
    queueMicrotask(loadProducts);
    return () => {
      revokeAll(thumbUrlsRef.current);
    };
  }, [loadProducts, revokeAll]);

  function onPickFiles(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (picked.length === 0 || !products) return;

    setError(null);
    setReport(null);
    const nextSummary = matchBulkImageFiles(picked, products);

    revokeAll(thumbUrlsRef.current);
    const nextPreviews: PreviewItem[] = nextSummary.entries.map((entry) => ({
      entry,
      thumbUrl:
        entry.kind !== "invalid" ? URL.createObjectURL(entry.file) : "",
    }));
    thumbUrlsRef.current = nextPreviews
      .map((p) => p.thumbUrl)
      .filter(Boolean);

    setSummary(nextSummary);
    setPreviews(nextPreviews);
  }

  function clearSelection() {
    revokeAll(thumbUrlsRef.current);
    thumbUrlsRef.current = [];
    setSummary(null);
    setPreviews([]);
    setProgress(null);
  }

  async function confirmUpload() {
    if (!summary || running) return;
    const matchedEntries = summary.entries.filter((e) => e.kind === "matched");
    if (matchedEntries.length === 0) return;

    setRunning(true);
    setError(null);
    setReport(null);
    setProgress({ done: 0, total: matchedEntries.length });

    const rows: BulkUploadReportRow[] = [];
    let completed = 0;

    for (const entry of summary.entries) {
      if (entry.kind !== "matched" || !entry.product) {
        const resultMap = {
          ambiguous: "skipped_ambiguous",
          duplicate: "skipped_duplicate",
          unmatched: "skipped_unmatched",
          invalid: "skipped_invalid",
        } as const;
        rows.push({
          filename: entry.file.name,
          result: resultMap[entry.kind === "matched" ? "unmatched" : entry.kind],
          matchType: entry.matchType ?? "",
          productId: entry.product ? String(entry.product.id) : "",
          margCode: entry.product?.marg_code ?? "",
          productName: entry.product?.name ?? "",
          details: entry.reason ?? "Skipped",
          imageUrl: "",
        });
        continue;
      }

      const product = entry.product;
      const oldImageUrl = product.image_url;
      let uploadedPath: string | null = null;

      try {
        const compressed = await compressProductImage(entry.file);
        const uploaded = await uploadProductImage(
          supabase,
          product.id,
          compressed,
        );
        uploadedPath = uploaded.path;

        const { error: dbErr } = await supabase
          .from("products")
          .update({ image_url: uploaded.publicUrl })
          .eq("id", product.id);

        if (dbErr) {
          await deleteProductImageByPath(supabase, uploadedPath);
          throw new Error(dbErr.message);
        }

        if (oldImageUrl && oldImageUrl !== uploaded.publicUrl) {
          await deleteProductImageByUrl(supabase, oldImageUrl);
        }

        rows.push({
          filename: entry.file.name,
          result: "uploaded",
          matchType: entry.matchType ?? "",
          productId: String(product.id),
          margCode: product.marg_code ?? "",
          productName: product.name,
          details: `${Math.max(1, Math.round(compressed.blob.size / 1024))} KB ${compressed.ext.toUpperCase()}${oldImageUrl ? " (replaced previous)" : ""}`,
          imageUrl: uploaded.publicUrl,
        });
      } catch (err) {
        rows.push({
          filename: entry.file.name,
          result: "failed",
          matchType: entry.matchType ?? "",
          productId: String(product.id),
          margCode: product.marg_code ?? "",
          productName: product.name,
          details:
            err instanceof Error ? err.message : "Upload failed.",
          imageUrl: "",
        });
      } finally {
        completed++;
        setProgress({ done: completed, total: matchedEntries.length });
      }
    }

    setRunning(false);
    setReport(rows);
    clearSelection();
    await loadProducts();
  }

  function downloadCsvReport() {
    if (!report) return;
    const csv = buildBulkReportCsv(report);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bulk-image-upload-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const ambiguousItems = previews.filter((p) => p.entry.kind === "ambiguous");
  const unmatchedItems = previews.filter((p) => p.entry.kind === "unmatched");
  const duplicateItems = previews.filter((p) => p.entry.kind === "duplicate");

  const uploadedCount =
    report?.filter((r) => r.result === "uploaded").length ?? 0;
  const failedCount = report?.filter((r) => r.result === "failed").length ?? 0;
  const skippedCount =
    report?.filter((r) => r.result.startsWith("skipped_")).length ?? 0;

  return (
    <>
      <PageHeader
        title="Bulk images"
        subtitle="Match image filenames by Marg code first, or numeric product ID (e.g. 12.jpg)"
      />

      <div className="mb-4 space-y-3">
        {error && <Alert tone="error">{error}</Alert>}
        <Alert tone="info">
          Accepted formats: JPG, PNG, WebP (up to 10 MB each). Images are
          resized to max 800 px and compressed under 150 KB in your browser.
          Nothing is uploaded until you click <strong>Confirm upload</strong>.
        </Alert>
      </div>

      <Card>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={onPickFiles}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={btn.primary}
              onClick={() => fileRef.current?.click()}
              disabled={products === null || running}
            >
              <Icon name="upload" className="size-4" /> Select image files
            </button>
            {summary && (
              <button
                type="button"
                className={btn.secondary}
                onClick={clearSelection}
                disabled={running}
              >
                Clear selection
              </button>
            )}
          </div>
          {products !== null && (
            <span className="text-xs text-stone-500">
              {products.length} active products loaded for matching
            </span>
          )}
        </div>

        {progress && running && (
          <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50 p-4">
            <div className="flex items-center justify-between text-sm font-medium text-brand-900">
              <span>Uploading and updating products…</span>
              <span className="tabular-nums">
                {progress.done} / {progress.total}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-200">
              <div
                className="h-full bg-brand-700 transition-all"
                style={{
                  width: `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </Card>

      {summary && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-emerald-700">Matched</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-900">
                {summary.counts.matched}
              </p>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
              <p className="text-xs font-medium text-indigo-700">
                Will overwrite
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-indigo-900">
                {summary.counts.overwrites}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-medium text-amber-800">Ambiguous</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-900">
                {summary.counts.ambiguous}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-medium text-amber-800">Duplicate</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-900">
                {summary.counts.duplicate}
              </p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs font-medium text-stone-600">Unmatched</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-stone-900">
                {summary.counts.unmatched}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-xs font-medium text-rose-700">Invalid</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-rose-900">
                {summary.counts.invalid}
              </p>
            </div>
          </div>

          {ambiguousItems.length > 0 && (
            <Card
              title="Ambiguous filenames (skipped)"
              description="These filenames match the Marg code of one product and the numeric ID of another, or match multiple products"
              flush
            >
              <ul className="divide-y divide-stone-100 text-sm">
                {ambiguousItems.map(({ entry }) => (
                  <li key={entry.file.name} className="px-5 py-3">
                    <p className="font-medium text-stone-900">
                      {entry.file.name}
                    </p>
                    <p className="text-xs text-amber-800">{entry.reason}</p>
                    {entry.ambiguousProducts && (
                      <p className="mt-1 text-xs text-stone-500">
                        Candidates:{" "}
                        {entry.ambiguousProducts
                          .map(
                            (p) =>
                              `#${p.id} ${p.name}${p.marg_code ? ` (Marg: ${p.marg_code})` : ""}`,
                          )
                          .join(" vs ")}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {duplicateItems.length > 0 && (
            <Card
              title="Duplicate target conflicts (skipped)"
              description="Multiple selected files resolve to the same product"
              flush
            >
              <ul className="divide-y divide-stone-100 text-sm">
                {duplicateItems.map(({ entry }) => (
                  <li key={entry.file.name} className="px-5 py-3">
                    <p className="font-medium text-stone-900">
                      {entry.file.name}
                    </p>
                    <p className="text-xs text-amber-800">{entry.reason}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {unmatchedItems.length > 0 && (
            <Card
              title="Unmatched files (skipped)"
              description="Rename these files to a product's Marg code or numeric ID and select again"
              flush
            >
              <ul className="divide-y divide-stone-100 text-sm">
                {unmatchedItems.map(({ entry }) => (
                  <li
                    key={entry.file.name}
                    className="flex items-center justify-between px-5 py-2.5"
                  >
                    <span className="font-medium text-stone-800">
                      {entry.file.name}
                    </span>
                    <span className="text-xs text-stone-500">
                      Stem: <code>{entry.stem || "—"}</code>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card
            title="Preview"
            description="Review matched products and overwrites before uploading"
            actions={
              <button
                type="button"
                className={btn.primary}
                onClick={confirmUpload}
                disabled={summary.counts.matched === 0 || running}
              >
                {running
                  ? "Uploading…"
                  : `Confirm upload (${summary.counts.matched})`}
              </button>
            }
            flush
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Thumbnail</th>
                    <th className="px-4 py-3">Filename</th>
                    <th className="px-4 py-3">Matched product</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {previews.map(({ entry, thumbUrl }) => (
                    <tr key={`${entry.file.name}-${entry.file.size}`}>
                      <td className="px-4 py-3">
                        <span className="flex size-12 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                          {thumbUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumbUrl}
                              alt={entry.file.name}
                              className="size-full object-contain p-1"
                            />
                          ) : (
                            <Icon name="image" className="size-5 text-stone-400" />
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-stone-900">
                          {entry.file.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {Math.max(1, Math.round(entry.file.size / 1024))} KB
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {entry.product ? (
                          <div>
                            <p className="font-medium text-stone-900">
                              {entry.product.name}
                            </p>
                            <p className="text-xs text-stone-500">
                              {[
                                `#${entry.product.id}`,
                                entry.product.brand,
                                entry.product.pack_size,
                                entry.product.marg_code
                                  ? `Marg: ${entry.product.marg_code}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-stone-500">
                            {entry.reason ?? "—"}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone={kindTone[entry.kind]}>
                            {entry.kind === "matched"
                              ? entry.overwrites
                                ? "Overwrites existing"
                                : "New image"
                              : entry.kind}
                          </Badge>
                          {entry.matchType && entry.kind === "matched" && (
                            <Badge tone="blue">
                              {entry.matchType === "marg_code"
                                ? "Marg code"
                                : "Product ID"}
                            </Badge>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {report && (
        <Card
          className="mt-6"
          title="Upload report"
          description={`${uploadedCount} uploaded · ${failedCount} failed · ${skippedCount} skipped`}
          actions={
            <button
              type="button"
              className={btn.secondary}
              onClick={downloadCsvReport}
            >
              Download report (CSV)
            </button>
          }
          flush
        >
          {report.length === 0 ? (
            <Empty title="No files processed" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="px-4 py-3">Filename</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {report.map((r, i) => (
                    <tr key={`${r.filename}-${i}`}>
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {r.filename}
                      </td>
                      <td className="px-4 py-3 text-stone-700">
                        {r.productId ? `#${r.productId} ${r.productName}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={resultTone[r.result]}>{r.result}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600">
                        {r.details}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
