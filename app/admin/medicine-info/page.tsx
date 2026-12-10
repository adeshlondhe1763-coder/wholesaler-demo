"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import Confirm from "../../../components/admin/Confirm";
import {
  Alert,
  Badge,
  Card,
  Empty,
  Field,
  Icon,
  PageHeader,
  btn,
  field,
} from "../../../components/admin/ui";
import {
  buildMedicineCsvPreview,
  type CsvPreviewSummary,
} from "../../../lib/medicineCsv";
import {
  normalizeMedicineKey,
  type MedicineInfoRow,
  type MedicineInfoStatus,
} from "../../../lib/medicineInfo";
import { supabase } from "../../../lib/supabase";

type FormState = {
  id: number | null;
  name_key: string;
  source_substance_en: string;
  source_substance_mr: string;
  form_en: string;
  form_mr: string;
  about_en: string;
  about_mr: string;
  status: MedicineInfoStatus;
};

const blankForm: FormState = {
  id: null,
  name_key: "",
  source_substance_en: "",
  source_substance_mr: "",
  form_en: "",
  form_mr: "",
  about_en: "",
  about_mr: "",
  status: "draft",
};

const statusTabs: ["all" | MedicineInfoStatus, string][] = [
  ["all", "All"],
  ["approved", "Approved"],
  ["draft", "Draft"],
];

const kindTone = {
  new: "green",
  updated: "blue",
  unchanged: "gray",
  error: "red",
} as const;

export default function MedicineInfoAdmin() {
  const [rows, setRows] = useState<MedicineInfoRow[] | null>(null);
  const [tableMissing, setTableMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MedicineInfoStatus>(
    "all",
  );

  const [form, setForm] = useState<FormState>(blankForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MedicineInfoRow | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const [csvText, setCsvText] = useState("");
  const [csvName, setCsvName] = useState("");
  const [preview, setPreview] = useState<CsvPreviewSummary | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setError(null);
    const { data, error: err } = await supabase
      .from("medicine_info")
      .select(
        "id, name_key, source_substance_en, source_substance_mr, form_en, form_mr, about_en, about_mr, status, created_at, updated_at",
      )
      .order("name_key", { ascending: true })
      .limit(1000);

    if (err) {
      if (
        err.code === "PGRST205" ||
        err.code === "42P01" ||
        err.message.toLowerCase().includes("medicine_info")
      ) {
        setTableMissing(true);
        setRows([]);
      } else {
        setError(err.message);
      }
      return;
    }

    setTableMissing(false);
    setRows((data ?? []) as MedicineInfoRow[]);
  }, []);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const normalizedFormKey = normalizeMedicineKey(form.name_key);

  function startEdit(r: MedicineInfoRow) {
    setError(null);
    setSuccess(null);
    setForm({
      id: r.id,
      name_key: r.name_key,
      source_substance_en: r.source_substance_en ?? "",
      source_substance_mr: r.source_substance_mr ?? "",
      form_en: r.form_en ?? "",
      form_mr: r.form_mr ?? "",
      about_en: r.about_en ?? "",
      about_mr: r.about_mr ?? "",
      status: r.status,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveForm() {
    setError(null);
    setSuccess(null);
    if (!normalizedFormKey) {
      setError("Enter a medicine name_key.");
      return;
    }

    setSaving(true);
    const payload = {
      name_key: normalizedFormKey,
      source_substance_en: form.source_substance_en.trim() || null,
      source_substance_mr: form.source_substance_mr.trim() || null,
      form_en: form.form_en.trim() || null,
      form_mr: form.form_mr.trim() || null,
      about_en: form.about_en.trim() || null,
      about_mr: form.about_mr.trim() || null,
      status: form.status,
    };

    const { error: err } =
      form.id !== null
        ? await supabase
            .from("medicine_info")
            .update(payload)
            .eq("id", form.id)
        : await supabase
            .from("medicine_info")
            .upsert(payload, { onConflict: "name_key" });

    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }

    setSuccess(
      form.id !== null
        ? `Saved “${normalizedFormKey}”.`
        : `Saved “${normalizedFormKey}” (${form.status}).`,
    );
    setForm(blankForm);
    await load();
  }

  async function toggleStatus(r: MedicineInfoRow) {
    setError(null);
    setSuccess(null);
    const next: MedicineInfoStatus =
      r.status === "approved" ? "draft" : "approved";
    const { error: err } = await supabase
      .from("medicine_info")
      .update({ status: next })
      .eq("id", r.id);
    if (err) {
      setError(err.message);
      return;
    }
    setRows((cur) =>
      (cur ?? []).map((x) => (x.id === r.id ? { ...x, status: next } : x)),
    );
  }

  async function removeRow() {
    if (!deleteTarget) return;
    setBusy(true);
    const { error: err } = await supabase
      .from("medicine_info")
      .delete()
      .eq("id", deleteTarget.id);
    setBusy(false);
    setDeleteTarget(null);
    if (err) {
      setError(err.message);
      return;
    }
    setSuccess(`Deleted “${deleteTarget.name_key}”.`);
    await load();
  }

  async function onPickCsv(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    setCsvName(file.name);
    setCsvText(text);
    setPreview(buildMedicineCsvPreview(text, rows ?? []));
    setError(null);
    setSuccess(null);
  }

  function runPreview() {
    setError(null);
    setSuccess(null);
    setPreview(buildMedicineCsvPreview(csvText, rows ?? []));
  }

  async function confirmImport() {
    if (!preview || preview.headerError || preview.counts.error > 0) return;
    const toWrite = preview.rows
      .filter((r) => (r.kind === "new" || r.kind === "updated") && r.payload)
      .map((r) => r.payload!);

    if (toWrite.length === 0) return;

    setImporting(true);
    setError(null);
    setSuccess(null);

    const { error: err } = await supabase
      .from("medicine_info")
      .upsert(toWrite, { onConflict: "name_key" });

    setImporting(false);
    if (err) {
      setError(err.message);
      return;
    }

    setSuccess(
      `Imported ${preview.counts.new} new and ${preview.counts.updated} updated medicine info rows.`,
    );
    setPreview(null);
    setCsvText("");
    setCsvName("");
    await load();
  }

  const filtered = (rows ?? []).filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    const needle = normalizeMedicineKey(q);
    if (!needle) return true;
    return (
      r.name_key.includes(needle) ||
      (r.source_substance_en ?? "").toLowerCase().includes(needle) ||
      (r.about_en ?? "").toLowerCase().includes(needle)
    );
  });

  const canConfirmImport =
    Boolean(preview) &&
    !preview?.headerError &&
    preview?.counts.error === 0 &&
    (preview?.counts.new ?? 0) + (preview?.counts.updated ?? 0) > 0 &&
    !importing;

  return (
    <>
      <PageHeader
        title="Medicine info"
        subtitle="Factual medicine summaries shared across potencies and pack sizes"
      />

      <div className="mb-4 space-y-3">
        {tableMissing && (
          <Alert tone="warning">
            The <code>medicine_info</code> table was not found in Supabase yet.
            Review and run{" "}
            <code>supabase/migrations/20261210_medicine_info.sql</code> in the
            Supabase SQL Editor first.
          </Alert>
        )}
        <Alert tone="info">
          Keep entries strictly factual (source substance, form, pack, brand).
          Do not include disease or treatment claims. Only{" "}
          <strong>approved</strong> rows appear on public product pages.
        </Alert>
        {error && <Alert tone="error">{error}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
        <Card
          title={form.id !== null ? "Edit medicine info" : "Add medicine info"}
          description="Entries are matched to products by normalized medicine name"
          actions={
            form.id !== null ? (
              <button
                type="button"
                className={btn.small}
                onClick={() => setForm(blankForm)}
              >
                New entry
              </button>
            ) : undefined
          }
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
              <Field
                label="Medicine name (name_key)"
                required
                hint={
                  normalizedFormKey
                    ? `Saved key: ${normalizedFormKey}`
                    : "Example: Arnica Montana"
                }
              >
                <input
                  className={field}
                  value={form.name_key}
                  onChange={(e) => setField("name_key", e.target.value)}
                  placeholder="Arnica Montana"
                />
              </Field>
              <Field label="Status">
                <select
                  className={field}
                  value={form.status}
                  onChange={(e) =>
                    setField("status", e.target.value as MedicineInfoStatus)
                  }
                >
                  <option value="draft">Draft</option>
                  <option value="approved">Approved</option>
                </select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Source substance (English)">
                <input
                  className={field}
                  value={form.source_substance_en}
                  onChange={(e) =>
                    setField("source_substance_en", e.target.value)
                  }
                  placeholder="Arnica montana (whole plant)"
                />
              </Field>
              <Field label="Source substance (Marathi)">
                <input
                  className={field}
                  value={form.source_substance_mr}
                  onChange={(e) =>
                    setField("source_substance_mr", e.target.value)
                  }
                  placeholder="आर्निका मोंटाना (संपूर्ण वनस्पती)"
                />
              </Field>
              <Field label="Form (English)">
                <input
                  className={field}
                  value={form.form_en}
                  onChange={(e) => setField("form_en", e.target.value)}
                  placeholder="Liquid dilution / Mother tincture"
                />
              </Field>
              <Field label="Form (Marathi)">
                <input
                  className={field}
                  value={form.form_mr}
                  onChange={(e) => setField("form_mr", e.target.value)}
                  placeholder="द्रव डायल्युशन / मदर टिंक्चर"
                />
              </Field>
            </div>

            <Field label="About (English)">
              <textarea
                className={field}
                rows={3}
                value={form.about_en}
                onChange={(e) => setField("about_en", e.target.value)}
                placeholder="Factual description of source substance, preparation form, and pack details."
              />
            </Field>
            <Field label="About (Marathi)">
              <textarea
                className={field}
                rows={3}
                value={form.about_mr}
                onChange={(e) => setField("about_mr", e.target.value)}
                placeholder="मूळ घटक, स्वरूप आणि पॅकिंगबाबत वस्तुनिष्ठ माहिती."
              />
            </Field>

            <div className="flex gap-3">
              <button
                type="button"
                className={btn.primary}
                onClick={saveForm}
                disabled={saving || tableMissing}
              >
                {saving
                  ? "Saving…"
                  : form.id !== null
                    ? "Save changes"
                    : "Save medicine info"}
              </button>
              {form.id !== null && (
                <button
                  type="button"
                  className={btn.secondary}
                  onClick={() => setForm(blankForm)}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </Card>

        <Card
          title="CSV import"
          description="Preview normalized keys and row counts before saving"
        >
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-stone-600">
              Columns: <code>name_key</code> (required),{" "}
              <code>source_substance_en</code>,{" "}
              <code>source_substance_mr</code>, <code>form_en</code>,{" "}
              <code>form_mr</code>, <code>about_en</code>, <code>about_mr</code>
              , <code>status</code> (optional). New rows default to{" "}
              <code>draft</code>. Existing <code>approved</code> rows keep their
              status unless <code>status</code> has a value for that row.
            </p>

            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={onPickCsv}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={btn.secondary}
                onClick={() => fileRef.current?.click()}
                disabled={tableMissing}
              >
                <Icon name="upload" className="size-4" /> Choose CSV file
              </button>
              {csvName && (
                <span className="text-xs font-medium text-stone-600">
                  {csvName}
                </span>
              )}
            </div>

            <Field label="Or paste CSV text">
              <textarea
                className={`${field} font-mono text-xs`}
                rows={5}
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value);
                  setPreview(null);
                }}
                placeholder={
                  'name_key,source_substance_en,form_en,about_en,about_mr\n"Arnica Montana","Arnica montana plant","Liquid dilution","Prepared from Arnica montana.","आर्निका मोंटाना वनस्पतीपासून तयार केलेले."'
                }
              />
            </Field>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={btn.secondary}
                onClick={runPreview}
                disabled={!csvText.trim() || tableMissing}
              >
                Preview CSV
              </button>
              {preview && (
                <button
                  type="button"
                  className={btn.primary}
                  onClick={confirmImport}
                  disabled={!canConfirmImport}
                >
                  {importing ? "Importing…" : "Confirm import"}
                </button>
              )}
            </div>

            {preview?.headerError && (
              <Alert tone="error">{preview.headerError}</Alert>
            )}

            {preview && !preview.headerError && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                    <p className="text-emerald-700">New</p>
                    <p className="text-lg font-semibold tabular-nums text-emerald-900">
                      {preview.counts.new}
                    </p>
                  </div>
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs">
                    <p className="text-indigo-700">Updated</p>
                    <p className="text-lg font-semibold tabular-nums text-indigo-900">
                      {preview.counts.updated}
                    </p>
                  </div>
                  <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs">
                    <p className="text-stone-600">Unchanged</p>
                    <p className="text-lg font-semibold tabular-nums text-stone-900">
                      {preview.counts.unchanged}
                    </p>
                  </div>
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs">
                    <p className="text-rose-700">Errors</p>
                    <p className="text-lg font-semibold tabular-nums text-rose-900">
                      {preview.counts.error}
                    </p>
                  </div>
                </div>

                {preview.counts.error > 0 && (
                  <Alert tone="error">
                    Fix the {preview.counts.error}{" "}
                    {preview.counts.error === 1 ? "row" : "rows"} with errors
                    before confirming import. Nothing has been saved yet.
                  </Alert>
                )}

                <div className="max-h-72 overflow-auto rounded-lg border border-stone-200">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-stone-50 font-semibold text-stone-600">
                      <tr>
                        <th className="px-3 py-2">Line</th>
                        <th className="px-3 py-2">Original → Normalized key</th>
                        <th className="px-3 py-2">Result</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {preview.rows.map((r) => (
                        <tr key={`${r.lineNumber}-${r.normalizedKey}`}>
                          <td className="px-3 py-2 tabular-nums text-stone-500">
                            {r.lineNumber}
                          </td>
                          <td className="px-3 py-2">
                            <span className="text-stone-500">
                              {r.originalKey || "(empty)"}
                            </span>
                            <span className="mx-1 text-stone-400">→</span>
                            <code className="font-semibold text-stone-900">
                              {r.normalizedKey || "—"}
                            </code>
                            {r.error && (
                              <p className="mt-0.5 text-rose-700">{r.error}</p>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <Badge tone={kindTone[r.kind]}>{r.kind}</Badge>
                          </td>
                          <td className="px-3 py-2 text-stone-700">
                            {r.payload ? r.payload.status : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6" flush>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
          <div className="relative min-w-56 flex-1 sm:max-w-xs">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400"
            />
            <input
              className={`${field} pl-9`}
              placeholder="Search by medicine key…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {statusTabs.map(([val, label]) => (
              <button
                key={val}
                type="button"
                aria-pressed={statusFilter === val}
                onClick={() => setStatusFilter(val)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                  statusFilter === val
                    ? "border-brand-800 bg-brand-800 text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:border-brand-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {rows === null ? (
          <div className="h-40 animate-pulse bg-stone-100" />
        ) : filtered.length === 0 ? (
          <Empty
            title="No medicine info entries"
            text="Add an entry above or import a CSV to provide factual medicine summaries."
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {filtered.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="text-sm font-semibold text-stone-900">
                      {r.name_key}
                    </code>
                    <Badge tone={r.status === "approved" ? "green" : "amber"}>
                      {r.status}
                    </Badge>
                  </div>
                  {(r.source_substance_en || r.form_en) && (
                    <p className="mt-1 text-xs text-stone-500">
                      {[r.source_substance_en, r.form_en]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {r.about_en && (
                    <p className="mt-1 line-clamp-2 text-sm text-stone-700">
                      {r.about_en}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    className={btn.small}
                    onClick={() => toggleStatus(r)}
                  >
                    {r.status === "approved" ? "Set draft" : "Approve"}
                  </button>
                  <button
                    type="button"
                    className={btn.small}
                    onClick={() => startEdit(r)}
                  >
                    <Icon name="pencil" className="size-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    className={btn.dangerOutline}
                    onClick={() => setDeleteTarget(r)}
                  >
                    <Icon name="trash" className="size-3.5" /> Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Confirm
        open={deleteTarget !== null}
        title="Delete medicine info?"
        message={
          <>
            Remove medicine info for <strong>{deleteTarget?.name_key}</strong>?
            This cannot be undone.
          </>
        }
        confirmLabel="Delete"
        tone="danger"
        busy={busy}
        onConfirm={removeRow}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
