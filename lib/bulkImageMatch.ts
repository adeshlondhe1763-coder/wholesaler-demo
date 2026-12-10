import { validateImageFile, type ImageFileLike } from "./productImage";

export type BulkProductTarget = {
  id: number;
  name: string;
  brand: string | null;
  potency: string | null;
  pack_size: string | null;
  marg_code: string | null;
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
  matchType?: "marg_code" | "id";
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

export function matchBulkImageFiles<TFile extends ImageFileLike>(
  files: TFile[],
  products: BulkProductTarget[],
): BulkMatchSummary<TFile> {
  const byMarg = new Map<string, BulkProductTarget[]>();
  const byId = new Map<number, BulkProductTarget>();

  for (const p of products) {
    byId.set(p.id, p);
    const code = p.marg_code?.trim().toLowerCase();
    if (code) {
      const list = byMarg.get(code) ?? [];
      list.push(p);
      byMarg.set(code, list);
    }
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

    const margMatches = byMarg.get(stem.toLowerCase()) ?? [];
    const idMatch = /^\d+$/.test(stem) ? (byId.get(Number(stem)) ?? null) : null;

    if (margMatches.length > 1) {
      prelim.push({
        file,
        stem,
        kind: "ambiguous",
        ambiguousProducts: margMatches,
        overwrites: false,
        reason: "Multiple products share this Marg item code.",
      });
      continue;
    }

    if (margMatches.length === 1 && idMatch && margMatches[0].id !== idMatch.id) {
      prelim.push({
        file,
        stem,
        kind: "ambiguous",
        ambiguousProducts: [margMatches[0], idMatch],
        overwrites: false,
        reason: `Matches Marg code of #${margMatches[0].id} and numeric ID of #${idMatch.id}.`,
      });
      continue;
    }

    const target = margMatches[0] ?? idMatch ?? null;
    if (!target) {
      prelim.push({
        file,
        stem,
        kind: "unmatched",
        overwrites: false,
        reason: "No product matches this filename by Marg code or ID.",
      });
      continue;
    }

    const matchType = margMatches.length === 1 ? "marg_code" : "id";
    productHitCount.set(target.id, (productHitCount.get(target.id) ?? 0) + 1);
    prelim.push({
      file,
      stem,
      kind: "matched",
      matchType,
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
        reason: `Multiple selected files map to product #${entry.product.id} (${entry.product.name}).`,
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
  margCode: string;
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
    "marg_code",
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
      r.margCode,
      r.productName,
      r.details,
      r.imageUrl,
    ]
      .map(csvCell)
      .join(","),
  );

  return "\uFEFF" + [header, ...lines].join("\r\n") + "\r\n";
}
