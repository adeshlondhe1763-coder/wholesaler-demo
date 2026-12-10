import {
  normalizeMedicineKey,
  type MedicineInfoRow,
  type MedicineInfoStatus,
} from "./medicineInfo";

export const MEDICINE_INFO_FIELDS = [
  "source_substance_en",
  "source_substance_mr",
  "form_en",
  "form_mr",
  "about_en",
  "about_mr",
] as const;

export type MedicineInfoField = (typeof MEDICINE_INFO_FIELDS)[number];

export type MedicineInfoPayload = {
  name_key: string;
  source_substance_en: string | null;
  source_substance_mr: string | null;
  form_en: string | null;
  form_mr: string | null;
  about_en: string | null;
  about_mr: string | null;
  status: MedicineInfoStatus;
};

export type CsvPreviewRow = {
  lineNumber: number;
  originalKey: string;
  normalizedKey: string;
  kind: "new" | "updated" | "unchanged" | "error";
  error?: string;
  payload?: MedicineInfoPayload;
};

export type CsvPreviewSummary = {
  rows: CsvPreviewRow[];
  counts: {
    new: number;
    updated: number;
    unchanged: number;
    error: number;
  };
  hasStatusColumn: boolean;
  headerError?: string;
};

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

const normStr = (v: string | null | undefined) => {
  const t = (v ?? "").trim();
  return t === "" ? null : t;
};

export function buildMedicineCsvPreview(
  csvText: string,
  existingRows: MedicineInfoRow[],
): CsvPreviewSummary {
  const parsed = parseCsv(csvText);
  if (parsed.length < 2) {
    return {
      rows: [],
      counts: { new: 0, updated: 0, unchanged: 0, error: 0 },
      hasStatusColumn: false,
      headerError:
        "The CSV must have a header row and at least one data row.",
    };
  }

  const headers = parsed[0].map((h) => h.trim().toLowerCase());
  const keyIdx = headers.indexOf("name_key");
  if (keyIdx === -1) {
    return {
      rows: [],
      counts: { new: 0, updated: 0, unchanged: 0, error: 0 },
      hasStatusColumn: headers.includes("status"),
      headerError: 'Missing required "name_key" column in CSV header.',
    };
  }

  const statusIdx = headers.indexOf("status");
  const hasStatusColumn = statusIdx !== -1;
  const fieldIndices = Object.fromEntries(
    MEDICINE_INFO_FIELDS.map((f) => [f, headers.indexOf(f)]),
  ) as Record<MedicineInfoField, number>;

  const existingByKey = new Map(
    existingRows.map((r) => [normalizeMedicineKey(r.name_key), r]),
  );
  const seenKeys = new Set<string>();
  const previewRows: CsvPreviewRow[] = [];
  const counts = { new: 0, updated: 0, unchanged: 0, error: 0 };

  for (let i = 1; i < parsed.length; i++) {
    const cols = parsed[i];
    const lineNumber = i + 1;
    const originalKey = (cols[keyIdx] ?? "").trim();
    const normalizedKey = normalizeMedicineKey(originalKey);

    if (!normalizedKey) {
      counts.error++;
      previewRows.push({
        lineNumber,
        originalKey,
        normalizedKey: "",
        kind: "error",
        error: "Blank name_key",
      });
      continue;
    }

    if (seenKeys.has(normalizedKey)) {
      counts.error++;
      previewRows.push({
        lineNumber,
        originalKey,
        normalizedKey,
        kind: "error",
        error: "Duplicate name_key in CSV",
      });
      continue;
    }
    seenKeys.add(normalizedKey);

    const existing = existingByKey.get(normalizedKey);

    let nextStatus: MedicineInfoStatus = existing ? existing.status : "draft";
    if (hasStatusColumn) {
      const rawStatus = (cols[statusIdx] ?? "").trim().toLowerCase();
      if (rawStatus !== "") {
        if (rawStatus !== "draft" && rawStatus !== "approved") {
          counts.error++;
          previewRows.push({
            lineNumber,
            originalKey,
            normalizedKey,
            kind: "error",
            error: `Invalid status "${cols[statusIdx]?.trim()}" (use draft or approved)`,
          });
          continue;
        }
        nextStatus = rawStatus;
      }
    }

    const pickField = (field: MedicineInfoField): string | null => {
      const idx = fieldIndices[field];
      if (idx === -1) return existing ? normStr(existing[field]) : null;
      return normStr(cols[idx]);
    };

    const payload: MedicineInfoPayload = {
      name_key: normalizedKey,
      source_substance_en: pickField("source_substance_en"),
      source_substance_mr: pickField("source_substance_mr"),
      form_en: pickField("form_en"),
      form_mr: pickField("form_mr"),
      about_en: pickField("about_en"),
      about_mr: pickField("about_mr"),
      status: nextStatus,
    };

    if (!existing) {
      counts.new++;
      previewRows.push({
        lineNumber,
        originalKey,
        normalizedKey,
        kind: "new",
        payload,
      });
      continue;
    }

    const changed =
      payload.status !== existing.status ||
      MEDICINE_INFO_FIELDS.some((f) => payload[f] !== normStr(existing[f]));

    if (changed) {
      counts.updated++;
      previewRows.push({
        lineNumber,
        originalKey,
        normalizedKey,
        kind: "updated",
        payload,
      });
    } else {
      counts.unchanged++;
      previewRows.push({
        lineNumber,
        originalKey,
        normalizedKey,
        kind: "unchanged",
        payload,
      });
    }
  }

  return {
    rows: previewRows,
    counts,
    hasStatusColumn,
  };
}
