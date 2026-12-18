"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Confirm from "../../../components/admin/Confirm";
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
import { rupees, type StockStatus } from "../../../lib/pricing";
import {
  isMissingStockStatusError,
  isRangeNotSatisfiableError,
} from "../../../lib/productColumns";
import {
  CATALOG_FIELD_DEFS,
  STOREFRONT_CATEGORIES,
  autoDetectColumnMapping,
  buildCatalogImportPreview,
  buildImportReportCsv,
  downloadSampleCatalogXlsx,
  isPriceListMode,
  parseSpreadsheetFile,
  type CatalogTargetField,
  type ColumnMapping,
  type ExistingCatalogProduct,
  type ImportReportRow,
  type RawSpreadsheetData,
} from "../../../lib/productExcelImport";
import { refreshCatalogFacets } from "../../../lib/revalidate";
import { supabase } from "../../../lib/supabase";

const MAPPING_STORAGE_KEY = "suman-catalog-import-mapping-v1";
const BATCH_SIZE = 300;

type LastBatch = {
  id: number;
  filename: string | null;
  created_at: string;
  summary: {
    new?: number;
    updated?: number;
    unchanged?: number;
    errors?: number;
  } | null;
};

type ExecutionSummary = {
  batchId: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: number;
  reportRows: ImportReportRow[];
};

const stockTone: Record<StockStatus, "green" | "amber" | "red"> = {
  in_stock: "green",
  low_stock: "amber",
  out_of_stock: "red",
};

const stockLabel: Record<StockStatus, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};

type SetupIssue = "missing_schema" | "missing_grants" | null;

function classifySetupError(message: string | undefined | null): SetupIssue {
  if (!message) return null;
  const lower = message.toLowerCase();
  if (lower.includes("permission denied")) {
    return "missing_grants";
  }
  if (
    lower.includes("does not exist") ||
    lower.includes("could not find") ||
    lower.includes("schema cache")
  ) {
    return "missing_schema";
  }
  return null;
}

function loadSavedMapping(): ColumnMapping | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(MAPPING_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ColumnMapping) : null;
  } catch {
    return null;
  }
}

function saveMapping(mapping: ColumnMapping) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MAPPING_STORAGE_KEY, JSON.stringify(mapping));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

type SnapshotResult = {
  products: ExistingCatalogProduct[];
  lastBatch: LastBatch | null;
  setupIssue: SetupIssue;
  setupDetail: string | null;
  error: string | null;
};

async function fetchCatalogSnapshot(): Promise<SnapshotResult> {
  const all: ExistingCatalogProduct[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    let { data, error: prodErr } = await supabase
      .from("products")
      .select(
        "id, marg_code, name, brand, category, pack_size, pack_prices, potency, regular_price, in_stock, stock_qty, stock_status, deleted_at",
      )
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);

    if (isMissingStockStatusError(prodErr?.message)) {
      const legacy = await supabase
        .from("products")
        .select(
          "id, marg_code, name, brand, category, pack_size, potency, regular_price, in_stock, stock_qty, deleted_at",
        )
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);
      data = (legacy.data ?? []).map((row) => ({
        ...row,
        stock_status: null,
        pack_prices: [],
      }));
      prodErr = legacy.error;
    }

    if (isRangeNotSatisfiableError(prodErr) && from > 0) break;
    if (prodErr) {
      return {
        products: [],
        lastBatch: null,
        setupIssue: null,
        setupDetail: null,
        error: prodErr.message,
      };
    }

    const chunk = (data as ExistingCatalogProduct[]) ?? [];
    all.push(...chunk);
    if (chunk.length < pageSize) break;
  }

  const { data: batchData, error: batchErr } = await supabase
    .from("import_batches")
    .select("id, filename, created_at, summary")
    .eq("kind", "catalog")
    .is("undone_at", null)
    .order("id", { ascending: false })
    .limit(1);

  if (batchErr) {
    const issue = classifySetupError(batchErr.message);
    if (issue) {
      return {
        products: all,
        lastBatch: null,
        setupIssue: issue,
        setupDetail: batchErr.message,
        error: null,
      };
    }
    return {
      products: all,
      lastBatch: null,
      setupIssue: null,
      setupDetail: null,
      error: batchErr.message,
    };
  }

  return {
    products: all,
    lastBatch: (batchData?.[0] as LastBatch | undefined) ?? null,
    setupIssue: null,
    setupDetail: null,
    error: null,
  };
}

export default function ImportProductsAdmin() {
  const [existingProducts, setExistingProducts] = useState<ExistingCatalogProduct[] | null>(
    null,
  );
  const [lastBatch, setLastBatch] = useState<LastBatch | null>(null);
  const [setupIssue, setSetupIssue] = useState<SetupIssue>(null);
  const [setupDetail, setSetupDetail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<RawSpreadsheetData | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [downloadingSample, setDownloadingSample] = useState(false);

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [executionResult, setExecutionResult] = useState<ExecutionSummary | null>(null);

  const [confirmUndo, setConfirmUndo] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [showAllPreviewRows, setShowAllPreviewRows] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  function applySnapshot(res: SnapshotResult) {
    if (res.error) {
      setError(res.error);
      return;
    }
    setExistingProducts(res.products);
    setSetupIssue(res.setupIssue);
    setSetupDetail(res.setupDetail);
    setLastBatch(res.lastBatch);
  }

  async function loadSnapshot() {
    setError(null);
    const res = await fetchCatalogSnapshot();
    applySnapshot(res);
  }

  useEffect(() => {
    let cancelled = false;
    fetchCatalogSnapshot().then((res) => {
      if (cancelled) return;
      applySnapshot(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const preview = useMemo(() => {
    if (!parsedData || !existingProducts) return null;
    return buildCatalogImportPreview(parsedData.rows, mapping, existingProducts);
  }, [parsedData, mapping, existingProducts]);

  const priceJumpCount = useMemo(() => {
    if (!preview) return 0;
    return preview.updatedRows.filter((r) => r.priceJumpWarning).length;
  }, [preview]);

  async function handleDownloadSample() {
    setError(null);
    setDownloadingSample(true);
    try {
      await downloadSampleCatalogXlsx("suman-products-sample.xlsx");
      setNotice("Downloaded suman-products-sample.xlsx with sample rows and column instructions.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create the sample Excel file.",
      );
    } finally {
      setDownloadingSample(false);
    }
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setNotice(null);
    setExecutionResult(null);

    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setError("The selected file has no data rows.");
        setParsedData(null);
        setFileName(null);
        return;
      }

      const detected = autoDetectColumnMapping(parsed.headers, loadSavedMapping());
      setFileName(file.name);
      setParsedData(parsed);
      setMapping(detected);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read the uploaded file.",
      );
      setParsedData(null);
      setFileName(null);
    }
  }

  function handleClearFile() {
    setFileName(null);
    setParsedData(null);
    setMapping({});
    setExecutionResult(null);
    setError(null);
    setNotice(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleMappingChange(fieldKey: CatalogTargetField, headerValue: string) {
    setMapping((prev) => {
      const next: ColumnMapping = { ...prev };
      if (!headerValue) {
        delete next[fieldKey];
      } else {
        // Ensure two target fields are not accidentally bound to the same column header.
        for (const k of Object.keys(next) as CatalogTargetField[]) {
          if (k !== fieldKey && next[k] === headerValue) {
            delete next[k];
          }
        }
        next[fieldKey] = headerValue;
      }
      saveMapping(next);
      return next;
    });
  }

  async function handleRunImport() {
    if (!preview || running) return;
    const toSend = [...preview.newRows, ...preview.updatedRows];
    if (toSend.length === 0) return;

    setRunning(true);
    setError(null);
    setNotice(null);
    setProgress({ done: 0, total: toSend.length });

    try {
      const { data: batchId, error: startErr } = await supabase.rpc(
        "start_import_batch",
        {
          p_kind: "catalog",
          p_filename: fileName,
          p_mapped_columns: preview.mappedDbColumns,
          p_summary: {
            new: preview.newRows.length,
            updated: preview.updatedRows.length,
            unchanged: preview.unchangedCount,
            errors: preview.errors.length,
          },
        },
      );

      if (startErr || typeof batchId !== "number") {
        const issue = classifySetupError(startErr?.message);
        if (issue) {
          setSetupIssue(issue);
          setSetupDetail(startErr?.message ?? null);
          throw new Error(
            issue === "missing_grants"
              ? "Import permissions are missing in Supabase. Run supabase/migrations/20261216_import_grants.sql first."
              : "Import functions or schema cache were not found in Supabase. Run supabase/migrations/20261213_import_readiness.sql and 20261216_import_grants.sql first.",
          );
        }
        throw new Error(startErr?.message || "Failed to start import batch.");
      }

      let createdCount = 0;
      let updatedCount = 0;
      let unchangedCount = preview.unchangedCount;
      let errorCount = preview.errors.length;

      const reportRows: ImportReportRow[] = preview.errors.map((eRow) => ({
        marg_code: eRow.marg_code,
        name: eRow.name,
        result: "error",
        detail: eRow.reason,
      }));

      const itemByCode = new Map<
        string,
        { name: string; expected: "created" | "updated" }
      >();
      for (const r of preview.newRows) {
        itemByCode.set(r.marg_code, { name: r.name, expected: "created" });
      }
      for (const r of preview.updatedRows) {
        itemByCode.set(r.marg_code, { name: r.name, expected: "updated" });
      }

      for (let i = 0; i < toSend.length; i += BATCH_SIZE) {
        const chunk = toSend.slice(i, i + BATCH_SIZE);
        const payloads = chunk.map((item) => item.payload);

        const { data: res, error: batchErr } = await supabase.rpc(
          "import_products_batch",
          {
            p_batch_id: batchId,
            p_rows: payloads,
            p_mapped_columns: preview.mappedDbColumns,
          },
        );

        if (batchErr) {
          throw new Error(
            `Batch ${Math.floor(i / BATCH_SIZE) + 1} failed: ${batchErr.message}`,
          );
        }

        const parsedRes = (res ?? {}) as {
          created?: number;
          updated?: number;
          unchanged?: number;
          errors?: { marg_code?: string | null; reason?: string }[];
        };

        createdCount += parsedRes.created ?? 0;
        updatedCount += parsedRes.updated ?? 0;
        unchangedCount += parsedRes.unchanged ?? 0;

        const rpcErrors = parsedRes.errors ?? [];
        const failedCodes = new Set<string>();
        for (const errRow of rpcErrors) {
          const code = errRow.marg_code ?? "";
          if (code) failedCodes.add(code);
          errorCount += 1;
          reportRows.push({
            marg_code: code,
            name: itemByCode.get(code)?.name ?? "",
            result: "error",
            detail: errRow.reason ?? "Database import error",
          });
        }

        for (const item of chunk) {
          if (failedCodes.has(item.marg_code)) continue;
          const meta = itemByCode.get(item.marg_code);
          reportRows.push({
            marg_code: item.marg_code,
            name: meta?.name ?? item.name,
            result: meta?.expected ?? "updated",
            detail:
              meta?.expected === "created"
                ? "Added to products table"
                : "Updated mapped columns",
          });
        }

        setProgress({
          done: Math.min(toSend.length, i + chunk.length),
          total: toSend.length,
        });
      }

      await refreshCatalogFacets();
      saveMapping(mapping);
      await loadSnapshot();

      setExecutionResult({
        batchId,
        created: createdCount,
        updated: updatedCount,
        unchanged: unchangedCount,
        errors: errorCount,
        reportRows,
      });
      setNotice(
        `Import complete: ${createdCount} added, ${updatedCount} updated, ${unchangedCount} unchanged${errorCount > 0 ? `, ${errorCount} errors` : ""}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setRunning(false);
      setProgress(null);
    }
  }

  async function handleUndoLastBatch() {
    if (!lastBatch || undoing) return;
    setUndoing(true);
    setError(null);
    setNotice(null);

    try {
      const { data, error: undoErr } = await supabase.rpc("undo_import_batch", {
        p_batch_id: lastBatch.id,
      });
      if (undoErr) {
        throw new Error(undoErr.message);
      }

      const res = (data ?? {}) as {
        restored?: number;
        hard_deleted?: number;
        kept_as_deleted?: number;
      };

      await refreshCatalogFacets();
      await loadSnapshot();
      setExecutionResult(null);
      setNotice(
        `Undid import #${lastBatch.id}: restored ${res.restored ?? 0} updated products, removed ${res.hard_deleted ?? 0} newly created products${res.kept_as_deleted ? `, moved ${res.kept_as_deleted} edited items to recycle bin` : ""}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not undo import.");
    } finally {
      setUndoing(false);
      setConfirmUndo(false);
    }
  }

  function handleDownloadReportCsv() {
    if (!executionResult) return;
    const csv = buildImportReportCsv(executionResult.reportRows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `import-report-batch-${executionResult.batchId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const actionableCount =
    (preview?.newRows.length ?? 0) + (preview?.updatedRows.length ?? 0);

  const priceListMode = isPriceListMode(mapping);

  return (
    <>
      <PageHeader
        title="Import Excel / CSV"
        subtitle="Add or update medicines from Marg ERP by matching Marg code. Nothing changes until you confirm the preview."
        back={{ href: "/admin/products", label: "Products" }}
        actions={
          <button
            type="button"
            onClick={handleDownloadSample}
            disabled={downloadingSample}
            className={btn.secondary}
          >
            {downloadingSample ? "Preparing sample..." : "Download sample Excel (.xlsx)"}
          </button>
        }
      />

      {setupIssue === "missing_grants" && (
        <div className="mb-4">
          <Alert tone="warning">
            <p>
              Import permissions are missing for admin accounts. Run{" "}
              <code className="font-mono text-xs">
                supabase/migrations/20261216_import_grants.sql
              </code>{" "}
              in your Supabase SQL Editor and refresh this page.
            </p>
            {setupDetail && (
              <p className="mt-1 font-mono text-xs opacity-80">
                Supabase returned: {setupDetail}
              </p>
            )}
          </Alert>
        </div>
      )}

      {setupIssue === "missing_schema" && (
        <div className="mb-4">
          <Alert tone="warning">
            <p>
              Import tables/functions were not found in Supabase yet. Run{" "}
              <code className="font-mono text-xs">
                supabase/migrations/20261213_import_readiness.sql
              </code>{" "}
              and{" "}
              <code className="font-mono text-xs">
                supabase/migrations/20261216_import_grants.sql
              </code>{" "}
              in the Supabase SQL Editor before running an import.
            </p>
            {setupDetail && (
              <p className="mt-1 font-mono text-xs opacity-80">
                Supabase returned: {setupDetail}
              </p>
            )}
          </Alert>
        </div>
      )}

      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {notice && (
        <div className="mb-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-stone-900">
            1. Prepare or upload your file
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Upload an <code className="font-mono text-xs">.xlsx</code> or{" "}
            <code className="font-mono text-xs">.csv</code> file. Existing
            medicines match only by <strong>marg_code</strong>. Photos,
            English/Marathi descriptions, and active offers are never
            overwritten.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className={`${btn.primary} cursor-pointer`}>
              <Icon name="upload" className="size-4" />
              {fileName ? "Choose another file" : "Choose Excel / CSV file"}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.csv"
                onChange={handleFileSelect}
                disabled={running || existingProducts === null}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={handleDownloadSample}
              disabled={downloadingSample}
              className={btn.secondary}
            >
              {downloadingSample ? "Downloading..." : "Download sample Excel"}
            </button>

            {fileName && (
              <button
                type="button"
                onClick={handleClearFile}
                disabled={running}
                className={btn.small}
              >
                Clear file
              </button>
            )}
          </div>

          {fileName && parsedData && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stone-600">
              <span>
                Loaded <strong>{fileName}</strong> — {parsedData.rows.length}{" "}
                data rows across {parsedData.headers.length} columns.
              </span>
              {preview && (
                <a
                  href="#import-preview"
                  className="font-semibold text-brand-800 underline underline-offset-2"
                >
                  Jump to preview ({preview.newRows.length} new,{" "}
                  {preview.updatedRows.length} update,{" "}
                  {preview.errors.length} errors ↓)
                </a>
              )}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-stone-900">
            Excel columns & rules
          </h2>
          <ul className="mt-2 space-y-1.5 text-xs text-stone-600">
            <li>
              <strong>marg_code</strong> (required): unique Marg item code
            </li>
            <li>
              <strong>name</strong> & <strong>regular_price</strong>: required
              for new products
            </li>
            <li>
              <strong>brand, category, pack_size, pack_prices</strong>: optional
            </li>
            <li>
              <strong>stock_status</strong>:{" "}
              <code className="font-mono">in_stock</code>,{" "}
              <code className="font-mono">low_stock</code>, or{" "}
              <code className="font-mono">out_of_stock</code> (numeric{" "}
              <code className="font-mono">stock_qty</code> also accepted)
            </li>
            <li className="pt-1 text-stone-500">
              Categories: {STOREFRONT_CATEGORIES.join(", ")}
            </li>
          </ul>
        </Card>
      </div>

      {lastBatch && (
        <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="text-sm">
            <span className="font-semibold text-stone-900">
              Last import #{lastBatch.id}
            </span>{" "}
            {lastBatch.filename && (
              <span className="text-stone-600">({lastBatch.filename})</span>
            )}
            <div className="mt-0.5 text-xs text-stone-500">
              {new Date(lastBatch.created_at).toLocaleString()} ·{" "}
              {lastBatch.summary?.new ?? 0} added,{" "}
              {lastBatch.summary?.updated ?? 0} updated
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmUndo(true)}
            disabled={running || undoing || setupIssue !== null}
            className={btn.dangerOutline}
          >
            Undo last import
          </button>
        </Card>
      )}

      {parsedData && (
        <Card className="mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-stone-900">
                2. Map spreadsheet columns
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                Matching columns were auto-selected and saved for future Marg
                uploads. Only mapped columns are updated on existing items.
              </p>
            </div>
            <Badge tone={mapping.marg_code || priceListMode ? "green" : "red"}>
              {mapping.marg_code
                ? `Matching on: ${mapping.marg_code}`
                : priceListMode
                  ? "Price list mode: matching Brand + Product Name + Pack Size"
                  : "Select Marg code column"}
            </Badge>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATALOG_FIELD_DEFS.map((def) => {
              const selected = mapping[def.key] ?? "";
              return (
                <label key={def.key} className="block">
                  <span className="mb-1 flex items-center justify-between text-xs font-medium text-stone-700">
                    <span>
                      {def.label}
                      {def.required === "always" && (
                        <span className="text-rose-600"> *</span>
                      )}
                    </span>
                    {def.required === "new_only" && (
                      <span className="text-[11px] text-stone-400">
                        required if new
                      </span>
                    )}
                  </span>
                  <select
                    value={selected}
                    onChange={(e) => handleMappingChange(def.key, e.target.value)}
                    disabled={running}
                    className={field}
                  >
                    <option value="">-- Ignore column --</option>
                    {parsedData.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-stone-500">
                    {def.hint}
                  </span>
                </label>
              );
            })}
          </div>
        </Card>
      )}

      {preview && (
        <div id="import-preview" className="mt-6 space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="text-xs font-medium text-stone-500">
                New medicines
              </div>
              <div className="mt-1 text-2xl font-semibold text-emerald-700">
                {preview.newRows.length}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-medium text-stone-500">
                To update
              </div>
              <div className="mt-1 text-2xl font-semibold text-brand-800">
                {preview.updatedRows.length}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-medium text-stone-500">
                Unchanged (skipped)
              </div>
              <div className="mt-1 text-2xl font-semibold text-stone-600">
                {preview.unchangedCount}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs font-medium text-stone-500">
                Errors (skipped)
              </div>
              <div
                className={`mt-1 text-2xl font-semibold ${
                  preview.errors.length > 0 ? "text-rose-700" : "text-stone-600"
                }`}
              >
                {preview.errors.length}
              </div>
            </Card>
          </div>

          {priceJumpCount > 0 && (
            <Alert tone="warning">
              {priceJumpCount} existing item{priceJumpCount === 1 ? "" : "s"}{" "}
              change price by more than 30%. Check the highlighted rows below
              before confirming.
            </Alert>
          )}

          <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="text-sm text-stone-700">
              {actionableCount > 0 ? (
                <>
                  Ready to save{" "}
                  <strong>
                    {preview.newRows.length} new + {preview.updatedRows.length}{" "}
                    updated
                  </strong>{" "}
                  products in batches of {BATCH_SIZE}.
                </>
              ) : (
                "No new or changed products to save."
              )}
              {progress && (
                <div className="mt-1 text-xs font-medium text-brand-800">
                  Saving batch... {progress.done} / {progress.total} rows
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {executionResult && (
                <button
                  type="button"
                  onClick={handleDownloadReportCsv}
                  className={btn.secondary}
                >
                  Download report (CSV)
                </button>
              )}
              <button
                type="button"
                onClick={handleRunImport}
                disabled={running || actionableCount === 0 || setupIssue !== null}
                className={btn.primary}
              >
                {running
                  ? "Importing..."
                  : `Confirm import (${actionableCount})`}
              </button>
            </div>
          </Card>

          {preview.updatedRows.length > 0 && (
            <Card className="overflow-hidden">
              <div className="border-b border-stone-200 px-5 py-3">
                <h3 className="text-sm font-semibold text-stone-900">
                  Existing products to update ({preview.updatedRows.length})
                </h3>
              </div>
              <div className="max-h-96 overflow-auto">
                <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
                  <thead className="sticky top-0 bg-stone-50 text-stone-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Row</th>
                      <th className="px-4 py-2.5 font-semibold">Marg code</th>
                      <th className="px-4 py-2.5 font-semibold">Medicine</th>
                      <th className="px-4 py-2.5 font-semibold">Price change</th>
                      <th className="px-4 py-2.5 font-semibold">Stock change</th>
                      <th className="px-4 py-2.5 font-semibold">Fields</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {(showAllPreviewRows
                      ? preview.updatedRows
                      : preview.updatedRows.slice(0, 200)
                    ).map((row) => (
                      <tr
                        key={`${row.rowNumber}-${row.marg_code}`}
                        className={row.priceJumpWarning ? "bg-amber-50/70" : ""}
                      >
                        <td className="px-4 py-2.5 text-stone-500">
                          {row.rowNumber}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-stone-800">
                          {row.marg_code}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-stone-900">
                          {row.name}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>
                              {rupees(row.oldPrice)} →{" "}
                              <strong>{rupees(row.newPrice)}</strong>
                            </span>
                            {row.priceJumpWarning && (
                              <Badge tone="amber">
                                {row.priceChangePct > 0
                                  ? `+${row.priceChangePct}%`
                                  : `${row.priceChangePct}%`}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <Badge tone={stockTone[row.oldStockStatus]}>
                              {stockLabel[row.oldStockStatus]}
                            </Badge>
                            <span>→</span>
                            <Badge tone={stockTone[row.newStockStatus]}>
                              {stockLabel[row.newStockStatus]}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-stone-500">
                          {row.changedFields.join(", ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {preview.newRows.length > 0 && (
            <Card className="overflow-hidden">
              <div className="border-b border-stone-200 px-5 py-3">
                <h3 className="text-sm font-semibold text-stone-900">
                  New medicines to add ({preview.newRows.length})
                </h3>
              </div>
              <div className="max-h-96 overflow-auto">
                <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
                  <thead className="sticky top-0 bg-stone-50 text-stone-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Row</th>
                      <th className="px-4 py-2.5 font-semibold">Marg code</th>
                      <th className="px-4 py-2.5 font-semibold">Medicine</th>
                      <th className="px-4 py-2.5 font-semibold">Brand</th>
                      <th className="px-4 py-2.5 font-semibold">Category</th>
                      <th className="px-4 py-2.5 font-semibold">Pack size</th>
                      <th className="px-4 py-2.5 font-semibold">MRP</th>
                      <th className="px-4 py-2.5 font-semibold">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {(showAllPreviewRows
                      ? preview.newRows
                      : preview.newRows.slice(0, 200)
                    ).map((row) => (
                      <tr key={`${row.rowNumber}-${row.marg_code}`}>
                        <td className="px-4 py-2.5 text-stone-500">
                          {row.rowNumber}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-stone-800">
                          {row.marg_code}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-stone-900">
                          {row.name}
                        </td>
                        <td className="px-4 py-2.5 text-stone-600">
                          {row.brand ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-stone-600">
                          {row.category ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-stone-600">
                          {row.pack_size || "—"}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-stone-900">
                          {row.pack_prices.length > 1 ? (
                            <span>
                              {row.pack_prices
                                .map((p) => `${p.pack}: ${rupees(p.price)}`)
                                .join(" · ")}
                            </span>
                          ) : (
                            rupees(row.regular_price)
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge tone={stockTone[row.stock_status]}>
                            {stockLabel[row.stock_status]}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {!showAllPreviewRows &&
            (preview.updatedRows.length > 200 ||
              preview.newRows.length > 200) && (
              <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600">
                <span>
                  Showing first 200 rows per table so large 1,000+ item
                  previews stay fast. All rows will still be imported.
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllPreviewRows(true)}
                  className={btn.small}
                >
                  Show all rows
                </button>
              </div>
            )}

          {preview.errors.length > 0 && (
            <Card className="overflow-hidden">
              <div className="border-b border-rose-200 bg-rose-50/70 px-5 py-3">
                <h3 className="text-sm font-semibold text-rose-900">
                  Rows with errors — will be skipped ({preview.errors.length})
                </h3>
              </div>
              <div className="max-h-72 overflow-auto">
                <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
                  <thead className="sticky top-0 bg-stone-50 text-stone-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Row</th>
                      <th className="px-4 py-2.5 font-semibold">Marg code</th>
                      <th className="px-4 py-2.5 font-semibold">Name</th>
                      <th className="px-4 py-2.5 font-semibold">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {preview.errors.map((errRow) => (
                      <tr key={`${errRow.rowNumber}-${errRow.marg_code}`}>
                        <td className="px-4 py-2.5 text-stone-500">
                          {errRow.rowNumber}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-stone-700">
                          {errRow.marg_code || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-stone-700">
                          {errRow.name || "—"}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-rose-700">
                          {errRow.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {preview.newRows.length === 0 &&
            preview.updatedRows.length === 0 &&
            preview.errors.length === 0 && (
              <Empty
                title="All rows match your existing products"
                text="Nothing in this spreadsheet has changed compared to the current catalogue."
              />
            )}
        </div>
      )}

      <Confirm
        open={confirmUndo}
        title="Undo last import?"
        message={
          lastBatch
            ? `This will restore updated items from import #${lastBatch.id} (${lastBatch.filename ?? "upload"}) back to their previous values and remove newly added items.`
            : "This will revert the most recent product import."
        }
        confirmLabel="Undo import"
        busy={undoing}
        tone="danger"
        onConfirm={handleUndoLastBatch}
        onCancel={() => {
          if (!undoing) setConfirmUndo(false);
        }}
      />
    </>
  );
}
