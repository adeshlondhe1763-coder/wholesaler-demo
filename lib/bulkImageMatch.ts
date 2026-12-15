import { validateImageFile, type ImageFileLike } from "./productImage";

export type BulkProductTarget = {
  id: number;
  name: string;
  brand: string | null;
  pack_size: string | null;
  image_url: string | null;
};

export type BulkMatchKind =
  | "matched"
  | "ambiguous"
  | "duplicate"
  | "unmatched"
  | "invalid";

export type BulkMatchEntry<TFile extends ImageFileLike = File> = {
  file: TFile;
  stem: string;
  kind: BulkMatchKind;
  matchType?: "name";
  product?: BulkProductTarget;
  ambiguousProducts?: BulkProductTarget[];
  overwrites: boolean;
  reason?: string;
};

export type BulkMatchSummary<TFile extends ImageFileLike = File> = {
  entries: BulkMatchEntry<TFile>[];
  counts: {
    matched: number;
    overwrites: number;
    ambiguous: number;
    duplicate: number;
    unmatched: number;
    invalid: number;
  };
};

export function fileStem(filename: string): string {
  const trimmed = filename.trim();
  const dot = trimmed.lastIndexOf(".");
  return (dot > 0 ? trimmed.slice(0, dot) : trimmed).trim();
}

export function normalizeProductImageNameKey(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function normalizeProductImageNameCompact(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function addToIndex(
  map: Map<string, BulkProductTarget[]>,
  key: string,
  product: BulkProductTarget,
) {
  if (!key) return;
  const list = map.get(key) ?? [];
  list.push(product);
  map.set(key, list);
}

export function matchBulkImageFiles<TFile extends ImageFileLike>(
  files: TFile[],
  products: BulkProductTarget[],
): BulkMatchSummary<TFile> {
  const byExact = new Map<string, BulkProductTarget[]>();
  const bySpaced = new Map<string, BulkProductTarget[]>();
  const byCompact = new Map<string, BulkProductTarget[]>();

  for (const p of products) {
    addToIndex(byExact, p.name.normalize("NFKC").trim().toLowerCase(), p);
    addToIndex(bySpaced, normalizeProductImageNameKey(p.name), p);
    addToIndex(byCompact, normalizeProductImageNameCompact(p.name), p);
  }

  const prelim: BulkMatchEntry<TFile>[] = [];
  const productHitCount = new Map<number, number>();

  for (const file of files) {
    const stem = fileStem(file.name);
    const fileError = validateImageFile(file);
    if (fileError) {
      prelim.push({
        file,
        stem,
        kind: "invalid",
        overwrites: false,
        reason: fileError,
      });
      continue;
    }

    if (!stem) {
      prelim.push({
        file,
        stem,
        kind: "unmatched",
        overwrites: false,
        reason: "Filename has no name before extension.",
      });
      continue;
    }

    const exactKey = stem.normalize("NFKC").trim().toLowerCase();
    const spacedKey = normalizeProductImageNameKey(stem);
    const compactKey = normalizeProductImageNameCompact(stem);

    const exactMatches = byExact.get(exactKey) ?? [];
    const spacedMatches = bySpaced.get(spacedKey) ?? [];
    const compactMatches = byCompact.get(compactKey) ?? [];

    const nameMatches =
      exactMatches.length > 0
        ? exactMatches
        : spacedMatches.length > 0
          ? spacedMatches
          : compactMatches;

    if (nameMatches.length > 1) {
      prelim.push({
        file,
        stem,
        kind: "ambiguous",
        ambiguousProducts: nameMatches,
        overwrites: false,
        reason: "Multiple products share this name.",
      });
      continue;
    }

    const target = nameMatches[0] ?? null;
    if (!target) {
      prelim.push({
        file,
        stem,
        kind: "unmatched",
        overwrites: false,
        reason: "No product matches this filename by name.",
      });
      continue;
    }

    productHitCount.set(target.id, (productHitCount.get(target.id) ?? 0) + 1);
    prelim.push({
      file,
      stem,
      kind: "matched",
      matchType: "name",
      product: target,
      overwrites: Boolean(target.image_url?.trim()),
    });
  }

  const entries: BulkMatchEntry<TFile>[] = prelim.map((entry) => {
    if (
      entry.kind === "matched" &&
      entry.product &&
      (productHitCount.get(entry.product.id) ?? 0) > 1
    ) {
      return {
        ...entry,
        kind: "duplicate",
        overwrites: false,
        reason: `Multiple selected files match "${entry.product.name}".`,
      };
    }
    return entry;
  });

  const counts = {
    matched: 0,
    overwrites: 0,
    ambiguous: 0,
    duplicate: 0,
    unmatched: 0,
    invalid: 0,
  };

  for (const e of entries) {
    counts[e.kind]++;
    if (e.kind === "matched" && e.overwrites) counts.overwrites++;
  }

  return { entries, counts };
}

function csvCell(v: unknown): string {
  const s = String(v ?? "");
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export type BulkUploadReportRow = {
  filename: string;
  result:
    | "uploaded"
    | "failed"
    | "skipped_ambiguous"
    | "skipped_duplicate"
    | "skipped_unmatched"
    | "skipped_invalid";
  matchType: string;
  productId: string;
  productName: string;
  details: string;
  imageUrl: string;
};

export function buildBulkReportCsv(rows: BulkUploadReportRow[]): string {
  const header = [
    "filename",
    "result",
    "match_type",
    "product_id",
    "product_name",
    "details",
    "image_url",
  ].join(",");

  const lines = rows.map((r) =>
    [
      r.filename,
      r.result,
      r.matchType,
      r.productId,
      r.productName,
      r.details,
      r.imageUrl,
    ]
      .map(csvCell)
      .join(","),
  );

  return "\uFEFF" + [header, ...lines].join("\r\n") + "\r\n";
}
