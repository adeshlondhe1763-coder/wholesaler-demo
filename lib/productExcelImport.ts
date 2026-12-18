import Papa from "papaparse";
import {
  parsePackPrices,
  resolveStockStatus,
  splitPackLabels,
  type PackPriceEntry,
  type StockStatus,
} from "./pricing";

export type CatalogTargetField =
  | "marg_code"
  | "name"
  | "brand"
  | "category"
  | "potency"
  | "pack_size"
  | "pack_prices"
  | "regular_price"
  | "stock_status"
  | "stock_qty";

export type ColumnMapping = Partial<Record<CatalogTargetField, string>>;

export type RawSpreadsheetData = {
  headers: string[];
  rows: Record<string, string>[];
};

export type ExistingCatalogProduct = {
  id: number;
  marg_code: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  pack_size: string | null;
  pack_prices?: unknown;
  potency: string | null;
  regular_price: number;
  in_stock: boolean;
  stock_qty: number | null;
  stock_status?: string | null;
  deleted_at: string | null;
};

export type NormalizedCatalogRow = {
  marg_code: string;
  name?: string;
  brand?: string | null;
  category?: string | null;
  potency?: string | null;
  pack_size?: string | null;
  pack_prices?: PackPriceEntry[];
  regular_price?: number;
  stock_qty?: number | null;
};

export type CatalogPreviewNewRow = {
  rowNumber: number;
  marg_code: string;
  name: string;
  brand: string | null;
  category: string | null;
  potency: string | null;
  pack_size: string | null;
  pack_prices: PackPriceEntry[];
  regular_price: number;
  stock_qty: number | null;
  stock_status: StockStatus;
  payload: NormalizedCatalogRow;
};

export type CatalogPreviewUpdatedRow = {
  rowNumber: number;
  productId: number;
  marg_code: string;
  name: string;
  oldPrice: number;
  newPrice: number;
  priceChangePct: number;
  priceJumpWarning: boolean;
  oldStockStatus: StockStatus;
  newStockStatus: StockStatus;
  oldStockQty: number | null;
  newStockQty: number | null;
  changedFields: string[];
  payload: NormalizedCatalogRow;
};

export type CatalogPreviewErrorRow = {
  rowNumber: number;
  marg_code: string;
  name: string;
  reason: string;
};

export type CatalogImportPreview = {
  mappedDbColumns: string[];
  newRows: CatalogPreviewNewRow[];
  updatedRows: CatalogPreviewUpdatedRow[];
  unchangedCount: number;
  errors: CatalogPreviewErrorRow[];
  totalRows: number;
};

export type ImportReportRow = {
  marg_code: string;
  name: string;
  result: "created" | "updated" | "unchanged" | "error";
  detail: string;
};

export const STOREFRONT_CATEGORIES = [
  "Tablets",
  "Drops",
  "Tonics & Syrups",
  "Ointments & Oils",
  "Personal Care",
  "Biochemic Tablets",
  "Dilutions",
  "Mother Tinctures",
] as const;

export const CATALOG_FIELD_DEFS: {
  key: CatalogTargetField;
  label: string;
  required: "always" | "new_only" | "optional";
  hint: string;
  aliases: string[];
}[] = [
  {
    key: "marg_code",
    label: "Marg code",
    required: "always",
    hint: "Unique code from Marg ERP (required for matching)",
    aliases: [
      "marg_code",
      "marg code",
      "margcode",
      "item code",
      "item_code",
      "itemcode",
      "code",
      "product code",
      "sku",
      "mcode",
    ],
  },
  {
    key: "name",
    label: "Product name",
    required: "new_only",
    hint: "Required when adding new medicines",
    aliases: [
      "name",
      "product name",
      "product_name",
      "item name",
      "item_name",
      "medicine",
      "medicine name",
      "product",
      "title",
    ],
  },
  {
    key: "brand",
    label: "Brand / Company",
    required: "optional",
    hint: "Example: SBL, Bakson, Adven, Schwabe",
    aliases: ["brand", "company", "company name", "manufacturer", "mfg", "make"],
  },
  {
    key: "category",
    label: "Category",
    required: "optional",
    hint: "Example: Tablets, Drops, Tonics & Syrups, Personal Care",
    aliases: ["category", "group", "item group", "item_group", "type", "section"],
  },
  {
    key: "pack_size",
    label: "Pack size",
    required: "optional",
    hint: "Example: 30 ml, 100 ml, or 60 ml / 115 ml",
    aliases: ["pack_size", "pack size", "pack", "packing", "size", "unit", "volume"],
  },
  {
    key: "pack_prices",
    label: "Pack prices (multi-pack)",
    required: "optional",
    hint: "Optional: e.g. 60 ml: 95 | 115 ml: 145 | 180 ml: 210",
    aliases: [
      "pack_prices",
      "pack prices",
      "pack pricing",
      "size prices",
      "pack rates",
    ],
  },
  {
    key: "regular_price",
    label: "MRP / Price (₹)",
    required: "new_only",
    hint: "Number (e.g. 110) or slash-matched per pack (e.g. 95 / 145)",
    aliases: [
      "regular_price",
      "regular price",
      "price",
      "price (rs.)",
      "price (rs)",
      "price rs",
      "mrp",
      "rate",
      "selling price",
      "sale rate",
      "ptr",
    ],
  },
  {
    key: "stock_status",
    label: "Stock status",
    required: "optional",
    hint: "in_stock, low_stock, or out_of_stock",
    aliases: ["stock_status", "stock status", "availability", "stock state", "status"],
  },
  {
    key: "stock_qty",
    label: "Stock qty (optional)",
    required: "optional",
    hint: "Used only if your Marg export gives a number (0 = out, 1-5 = low, 6+ = in stock)",
    aliases: [
      "stock_qty",
      "stock qty",
      "stock",
      "qty",
      "quantity",
      "closing stock",
      "cl stock",
      "balance",
    ],
  },
];

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[\s_-]+/g, " ");
}

function cleanText(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim();
}

export function rowsFromMatrix(matrix: unknown[][]): RawSpreadsheetData {
  if (matrix.length === 0) {
    return { headers: [], rows: [] };
  }

  const headerRow = matrix[0] ?? [];
  const used = new Map<string, number>();
  const headers: string[] = [];

  for (let i = 0; i < headerRow.length; i += 1) {
    const base = cleanText(headerRow[i]) || `Column ${i + 1}`;
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    headers.push(count === 1 ? base : `${base} (${count})`);
  }

  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r += 1) {
    const rawRow = matrix[r] ?? [];
    const obj: Record<string, string> = {};
    let hasValue = false;
    for (let c = 0; c < headers.length; c += 1) {
      const val = cleanText(rawRow[c]);
      if (val !== "") hasValue = true;
      obj[headers[c]] = val;
    }
    if (hasValue) rows.push(obj);
  }

  return { headers, rows };
}

export async function parseSpreadsheetFile(file: File): Promise<RawSpreadsheetData> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv")) {
    const text = await file.text();
    const parsed = Papa.parse<unknown[]>(text, {
      header: false,
      skipEmptyLines: "greedy",
    });
    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(parsed.errors[0]?.message || "Could not parse CSV file.");
    }
    return rowsFromMatrix(parsed.data);
  }

  if (lower.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    const sheetData = await readSheet(file);
    return rowsFromMatrix(sheetData);
  }

  throw new Error("Unsupported file type. Please upload an .xlsx or .csv file.");
}

export function autoDetectColumnMapping(
  headers: string[],
  savedMapping?: ColumnMapping | null,
): ColumnMapping {
  const headerSet = new Set(headers);
  const normalizedToHeader = new Map<string, string>();
  for (const h of headers) {
    const norm = normalizeHeader(h);
    if (!normalizedToHeader.has(norm)) {
      normalizedToHeader.set(norm, h);
    }
  }

  const mapping: ColumnMapping = {};
  const takenHeaders = new Set<string>();

  for (const field of CATALOG_FIELD_DEFS) {
    const saved = savedMapping?.[field.key];
    if (saved && headerSet.has(saved) && !takenHeaders.has(saved)) {
      mapping[field.key] = saved;
      takenHeaders.add(saved);
      continue;
    }

    for (const alias of field.aliases) {
      const match = normalizedToHeader.get(normalizeHeader(alias));
      if (match && !takenHeaders.has(match)) {
        mapping[field.key] = match;
        takenHeaders.add(match);
        break;
      }
    }
  }

  return mapping;
}

function parsePrice(raw: string): { ok: true; value: number } | { ok: false; reason: string } {
  const cleaned = raw.replace(/[₹,\s]/g, "").trim();
  if (!cleaned) {
    return { ok: false, reason: "regular_price is blank" };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, reason: `Invalid price "${raw}"` };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

function parsePackPricingRow(
  rawPackPrices: string,
  rawPackSize: string,
  rawPrice: string,
):
  | {
      ok: true;
      packPrices: PackPriceEntry[];
      packSize: string | null;
      regularPrice: number | null;
    }
  | { ok: false; reason: string } {
  const trimmedPackPrices = rawPackPrices.trim();
  if (trimmedPackPrices) {
    if (trimmedPackPrices.startsWith("[")) {
      const parsed = parsePackPrices(trimmedPackPrices);
      if (parsed.length === 0) {
        return { ok: false, reason: `Invalid JSON in pack_prices` };
      }
      const positives = parsed.map((p) => p.price).filter((p) => p > 0);
      return {
        ok: true,
        packPrices: parsed,
        packSize: parsed.map((p) => p.pack).join(" / "),
        regularPrice: positives.length > 0 ? Math.min(...positives) : parsed[0].price,
      };
    }

    const segments = trimmedPackPrices
      .split(/\s*[|;]\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    const out: PackPriceEntry[] = [];
    const seen = new Set<string>();
    for (const seg of segments) {
      const sepIdx = seg.search(/[:=]/);
      if (sepIdx <= 0) {
        return {
          ok: false,
          reason: `Invalid pack_prices entry "${seg}" (use "60 ml: 95 | 115 ml: 145")`,
        };
      }
      const pack = seg.slice(0, sepIdx).trim();
      const priceText = seg.slice(sepIdx + 1).trim();
      if (!pack) {
        return { ok: false, reason: `Blank pack name in "${seg}"` };
      }
      if (seen.has(pack.toLowerCase())) {
        return { ok: false, reason: `Duplicate pack "${pack}" in pack_prices` };
      }
      seen.add(pack.toLowerCase());
      const pRes = parsePrice(priceText);
      if (!pRes.ok) {
        return { ok: false, reason: `Invalid price for "${pack}": ${pRes.reason}` };
      }
      out.push({ pack, price: pRes.value });
    }
    const positives = out.map((p) => p.price).filter((p) => p > 0);
    return {
      ok: true,
      packPrices: out,
      packSize: out.map((p) => p.pack).join(" / "),
      regularPrice:
        positives.length > 0 ? Math.min(...positives) : (out[0]?.price ?? 0),
    };
  }

  const trimmedPrice = rawPrice.trim();
  const packLabels = splitPackLabels(rawPackSize);
  if (trimmedPrice.includes("/") && packLabels.length > 1) {
    const priceParts = trimmedPrice.split(/\s*\/\s*/).map((s) => s.trim());
    if (priceParts.length !== packLabels.length) {
      return {
        ok: false,
        reason: `Pack sizes count (${packLabels.length}) does not match prices count (${priceParts.length})`,
      };
    }
    const out: PackPriceEntry[] = [];
    for (let i = 0; i < packLabels.length; i += 1) {
      const pRes = parsePrice(priceParts[i]);
      if (!pRes.ok) {
        return { ok: false, reason: `Invalid price for "${packLabels[i]}": ${pRes.reason}` };
      }
      out.push({ pack: packLabels[i], price: pRes.value });
    }
    const positives = out.map((p) => p.price).filter((p) => p > 0);
    return {
      ok: true,
      packPrices: out,
      packSize: packLabels.join(" / "),
      regularPrice: positives.length > 0 ? Math.min(...positives) : out[0].price,
    };
  }

  if (!trimmedPrice) {
    return {
      ok: true,
      packPrices: [],
      packSize: rawPackSize.trim() || null,
      regularPrice: null,
    };
  }

  const single = parsePrice(trimmedPrice);
  if (!single.ok) return single;
  return {
    ok: true,
    packPrices: [],
    packSize: rawPackSize.trim() || null,
    regularPrice: single.value,
  };
}

function packPricesEqual(a: PackPriceEntry[], b: PackPriceEntry[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (
      a[i].pack !== b[i].pack ||
      a[i].price !== b[i].price ||
      (a[i].sale_price ?? null) !== (b[i].sale_price ?? null)
    ) {
      return false;
    }
  }
  return true;
}

function parseStockValue(
  rawStatus: string,
  rawQty: string,
): { ok: true; qty: number | null; status: StockStatus | null } | { ok: false; reason: string } {
  const trimmedQty = rawQty.trim();
  if (trimmedQty !== "") {
    const cleaned = trimmedQty.replace(/,/g, "");
    const n = Number(cleaned);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
      return { ok: false, reason: `Invalid stock quantity "${rawQty}" (expected integer >= 0)` };
    }
    const status: StockStatus = n <= 0 ? "out_of_stock" : n <= 5 ? "low_stock" : "in_stock";
    return { ok: true, qty: n, status };
  }

  const trimmedStatus = rawStatus.trim();
  if (trimmedStatus === "") {
    return { ok: true, qty: null, status: null };
  }

  const norm = trimmedStatus.toLowerCase().replace(/[\s-]+/g, "_");
  if (
    norm === "in_stock" ||
    norm === "instock" ||
    norm === "available" ||
    norm === "yes" ||
    norm === "y"
  ) {
    return { ok: true, qty: 20, status: "in_stock" };
  }
  if (norm === "low_stock" || norm === "lowstock" || norm === "low") {
    return { ok: true, qty: 3, status: "low_stock" };
  }
  if (
    norm === "out_of_stock" ||
    norm === "outofstock" ||
    norm === "out" ||
    norm === "unavailable" ||
    norm === "no" ||
    norm === "n"
  ) {
    return { ok: true, qty: 0, status: "out_of_stock" };
  }

  const maybeNumber = Number(trimmedStatus.replace(/,/g, ""));
  if (Number.isFinite(maybeNumber) && maybeNumber >= 0 && Number.isInteger(maybeNumber)) {
    const status: StockStatus =
      maybeNumber <= 0 ? "out_of_stock" : maybeNumber <= 5 ? "low_stock" : "in_stock";
    return { ok: true, qty: maybeNumber, status };
  }

  return {
    ok: false,
    reason: `Invalid stock_status "${rawStatus}" (use in_stock, low_stock, or out_of_stock)`,
  };
}

function nullableTextEqual(a: string | null, b: string | null): boolean {
  return (a ?? null) === (b ?? null);
}

export function isPriceListMode(mapping: ColumnMapping): boolean {
  return Boolean(
    !mapping.marg_code &&
      mapping.brand &&
      mapping.name &&
      mapping.pack_size &&
      mapping.regular_price,
  );
}

function buildPriceListImportPreview(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
  existingProducts: ExistingCatalogProduct[],
): CatalogImportPreview {
  const brandCol = mapping.brand!;
  const nameCol = mapping.name!;
  const packCol = mapping.pack_size!;
  const priceCol = mapping.regular_price!;

  const byBrandName = new Map<string, ExistingCatalogProduct[]>();
  const deletedBrandName = new Set<string>();
  for (const p of existingProducts) {
    const k = `${(p.brand ?? "").trim().toLowerCase()}||${p.name.trim().toLowerCase()}`;
    if (p.deleted_at !== null) {
      deletedBrandName.add(k);
      continue;
    }
    const list = byBrandName.get(k) ?? [];
    list.push(p);
    byBrandName.set(k, list);
  }

  type Entry = { rowNumber: number; pack: string; price: number };
  type Block = { brand: string; name: string; entries: Entry[] };

  const blocks: Block[] = [];
  const errors: CatalogPreviewErrorRow[] = [];
  let curBrand = "";
  let curName = "";
  let curBlock: Block | null = null;

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const rowNumber = i + 2;
    const rawBrand = (row[brandCol] ?? "").trim();
    const rawName = (row[nameCol] ?? "").trim();
    const rawPack = (row[packCol] ?? "").trim();
    const rawPrice = (row[priceCol] ?? "").trim();

    if (!rawBrand && !rawName && !rawPack && !rawPrice) continue;

    if (rawBrand !== "" || rawName !== "") {
      curBrand = rawBrand || curBrand;
      curName = rawName;
      curBlock = { brand: curBrand, name: curName, entries: [] };
      blocks.push(curBlock);
    }

    if (!curBlock || !curName) {
      errors.push({
        rowNumber,
        marg_code: "",
        name: rawName,
        reason: "Missing Brand or Product Name",
      });
      continue;
    }

    const pRes = parsePrice(rawPrice);
    if (!pRes.ok) {
      errors.push({
        rowNumber,
        marg_code: "",
        name: `${curBrand ? `${curBrand} · ` : ""}${curName}`,
        reason: pRes.reason,
      });
      continue;
    }

    curBlock.entries.push({
      rowNumber,
      pack: rawPack || "Standard",
      price: pRes.value,
    });
  }

  // Resolve each block to its target product, merging unmerged repeated single-product blocks by productId
  const entriesByProduct = new Map<
    number,
    { product: ExistingCatalogProduct; entries: Entry[] }
  >();

  for (const blk of blocks) {
    if (blk.entries.length === 0) continue;
    const key = `${blk.brand.trim().toLowerCase()}||${blk.name.trim().toLowerCase()}`;
    const candidates = byBrandName.get(key) ?? [];

    if (candidates.length === 0) {
      errors.push({
        rowNumber: blk.entries[0].rowNumber,
        marg_code: "",
        name: `${blk.brand} · ${blk.name}`,
        reason: deletedBrandName.has(key)
          ? "matches a deleted product"
          : `No active product matching "${blk.brand} · ${blk.name}"`,
      });
      continue;
    }

    let target: ExistingCatalogProduct | null = null;
    if (candidates.length === 1) {
      target = candidates[0];
    } else if (blk.entries.length > 1) {
      const wantPacks = new Set(blk.entries.map((e) => e.pack.toLowerCase()));
      target =
        candidates.find((c) => {
          const pp = parsePackPrices(c.pack_prices);
          return pp.length > 1 && pp.some((p) => wantPacks.has(p.pack.toLowerCase()));
        }) ??
        candidates.find((c) => parsePackPrices(c.pack_prices).length > 0) ??
        null;
    } else {
      const targetPack = blk.entries[0].pack.toLowerCase();
      target =
        candidates.find((c) => {
          const pp = parsePackPrices(c.pack_prices);
          return (
            pp.length === 0 &&
            ((c.pack_size ?? "").trim() || "Standard").toLowerCase() === targetPack
          );
        }) ??
        candidates.find((c) =>
          parsePackPrices(c.pack_prices).some(
            (p) => p.pack.toLowerCase() === targetPack,
          ),
        ) ??
        null;
    }

    if (!target) {
      errors.push({
        rowNumber: blk.entries[0].rowNumber,
        marg_code: "",
        name: `${blk.brand} · ${blk.name}`,
        reason: `Could not uniquely match pack size "${blk.entries[0].pack}"`,
      });
      continue;
    }

    if (!target.marg_code?.trim()) {
      errors.push({
        rowNumber: blk.entries[0].rowNumber,
        marg_code: "",
        name: target.name,
        reason: "Matched product has no marg_code in database",
      });
      continue;
    }

    const bucket = entriesByProduct.get(target.id) ?? {
      product: target,
      entries: [],
    };
    bucket.entries.push(...blk.entries);
    entriesByProduct.set(target.id, bucket);
  }

  const updatedRows: CatalogPreviewUpdatedRow[] = [];
  let unchangedCount = 0;
  let anyPackPricesUpdated = false;

  for (const { product, entries } of entriesByProduct.values()) {
    const code = product.marg_code!.trim();
    const existingPackPrices = parsePackPrices(product.pack_prices);
    const oldPrice = Number(product.regular_price);
    const stockState = resolveStockStatus(
      product.in_stock,
      product.stock_status,
      product.stock_qty,
    );

    if (existingPackPrices.length === 0 && entries.length === 1) {
      const nextPrice = entries[0].price;
      if (nextPrice === oldPrice) {
        unchangedCount += 1;
        continue;
      }
      const priceChangePct =
        oldPrice > 0 ? Math.round(((nextPrice - oldPrice) / oldPrice) * 100) : 0;
      const priceJumpWarning =
        oldPrice > 0 && Math.abs(nextPrice - oldPrice) / oldPrice > 0.3;

      updatedRows.push({
        rowNumber: entries[0].rowNumber,
        productId: product.id,
        marg_code: code,
        name: product.name,
        oldPrice,
        newPrice: nextPrice,
        priceChangePct,
        priceJumpWarning,
        oldStockStatus: stockState,
        newStockStatus: stockState,
        oldStockQty: product.stock_qty,
        newStockQty: product.stock_qty,
        changedFields: ["regular_price"],
        payload: {
          marg_code: code,
          regular_price: nextPrice,
        },
      });
      continue;
    }

    // Multi-pack update: preserve existing pack order & sale_price where matching
    const nextPackPrices = existingPackPrices.map((p) => ({ ...p }));
    let unmatchedPack: Entry | null = null;

    if (nextPackPrices.length > 0) {
      for (const e of entries) {
        const hit = nextPackPrices.find(
          (p) => p.pack.trim().toLowerCase() === e.pack.trim().toLowerCase(),
        );
        if (!hit) {
          unmatchedPack = e;
          break;
        }
        hit.price = e.price;
      }
    } else {
      for (const e of entries) {
        nextPackPrices.push({ pack: e.pack, price: e.price });
      }
    }

    if (unmatchedPack) {
      errors.push({
        rowNumber: unmatchedPack.rowNumber,
        marg_code: code,
        name: product.name,
        reason: `Pack size "${unmatchedPack.pack}" not found on ${product.name}`,
      });
      continue;
    }

    const positives = nextPackPrices.map((p) => p.price).filter((p) => p > 0);
    const nextPrice =
      positives.length > 0 ? Math.min(...positives) : (nextPackPrices[0]?.price ?? 0);

    const changedFields: string[] = [];
    if (!packPricesEqual(nextPackPrices, existingPackPrices)) {
      changedFields.push("pack_prices");
    }
    if (nextPrice !== oldPrice) {
      changedFields.push("regular_price");
    }

    if (changedFields.length === 0) {
      unchangedCount += 1;
      continue;
    }

    anyPackPricesUpdated = true;
    const priceChangePct =
      oldPrice > 0 ? Math.round(((nextPrice - oldPrice) / oldPrice) * 100) : 0;
    const priceJumpWarning =
      oldPrice > 0 && Math.abs(nextPrice - oldPrice) / oldPrice > 0.3;

    updatedRows.push({
      rowNumber: entries[0].rowNumber,
      productId: product.id,
      marg_code: code,
      name: product.name,
      oldPrice,
      newPrice: nextPrice,
      priceChangePct,
      priceJumpWarning,
      oldStockStatus: stockState,
      newStockStatus: stockState,
      oldStockQty: product.stock_qty,
      newStockQty: product.stock_qty,
      changedFields,
      payload: {
        marg_code: code,
        regular_price: nextPrice,
        pack_prices: nextPackPrices,
      },
    });
  }

  return {
    mappedDbColumns: anyPackPricesUpdated
      ? ["regular_price", "pack_prices"]
      : ["regular_price"],
    newRows: [],
    updatedRows,
    unchangedCount,
    errors,
    totalRows: rows.length,
  };
}

export function buildCatalogImportPreview(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
  existingProducts: ExistingCatalogProduct[],
): CatalogImportPreview {
  if (isPriceListMode(mapping)) {
    return buildPriceListImportPreview(rows, mapping, existingProducts);
  }
  const byMargCode = new Map<string, ExistingCatalogProduct>();
  for (const p of existingProducts) {
    const code = p.marg_code?.trim();
    if (code) {
      byMargCode.set(code, p);
    }
  }

  const mappedDbColumns: string[] = [];
  if (mapping.name) mappedDbColumns.push("name");
  if (mapping.brand) mappedDbColumns.push("brand");
  if (mapping.category) mappedDbColumns.push("category");
  if (mapping.pack_size || mapping.pack_prices) mappedDbColumns.push("pack_size");
  if (mapping.pack_prices) mappedDbColumns.push("pack_prices");
  if (mapping.potency) mappedDbColumns.push("potency");
  if (mapping.regular_price || mapping.pack_prices) mappedDbColumns.push("regular_price");
  if (mapping.stock_qty || mapping.stock_status) mappedDbColumns.push("stock_qty");

  const newRows: CatalogPreviewNewRow[] = [];
  const updatedRows: CatalogPreviewUpdatedRow[] = [];
  const errors: CatalogPreviewErrorRow[] = [];
  let unchangedCount = 0;

  // Also ensure pack_prices is marked mapped if any row uses slash-separated prices
  const usesSlashPackPrices = Boolean(
    mapping.pack_size &&
      mapping.regular_price &&
      rows.some(
        (r) =>
          (r[mapping.pack_size!] ?? "").includes("/") &&
          (r[mapping.regular_price!] ?? "").includes("/"),
      ),
  );
  if (usesSlashPackPrices && !mappedDbColumns.includes("pack_prices")) {
    mappedDbColumns.push("pack_prices");
  }

  // Track marg_code occurrences in the uploaded file so duplicates fail cleanly.
  const codeCounts = new Map<string, number>();
  for (const row of rows) {
    const code = mapping.marg_code ? (row[mapping.marg_code] ?? "").trim() : "";
    if (code) {
      codeCounts.set(code, (codeCounts.get(code) ?? 0) + 1);
    }
  }

  const hasStockMapping = Boolean(mapping.stock_qty || mapping.stock_status);

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const rowNumber = i + 2; // 1-based spreadsheet row (row 1 is header)
    const rawCode = mapping.marg_code ? (row[mapping.marg_code] ?? "").trim() : "";
    const rawName = mapping.name ? (row[mapping.name] ?? "").trim() : "";

    if (!mapping.marg_code) {
      errors.push({
        rowNumber,
        marg_code: "",
        name: rawName,
        reason: "marg_code column is not mapped",
      });
      continue;
    }

    if (!rawCode) {
      errors.push({
        rowNumber,
        marg_code: "",
        name: rawName,
        reason: "marg_code is blank",
      });
      continue;
    }

    if ((codeCounts.get(rawCode) ?? 0) > 1) {
      errors.push({
        rowNumber,
        marg_code: rawCode,
        name: rawName,
        reason: "Duplicate marg_code in uploaded file",
      });
      continue;
    }

    const existing = byMargCode.get(rawCode);
    if (existing && existing.deleted_at !== null) {
      errors.push({
        rowNumber,
        marg_code: rawCode,
        name: rawName || existing.name,
        reason: "matches a deleted product",
      });
      continue;
    }

    let parsedStockQty: number | null = null;
    let parsedStockStatus: StockStatus | null = null;
    if (hasStockMapping) {
      const rawStatus = mapping.stock_status ? (row[mapping.stock_status] ?? "") : "";
      const rawQty = mapping.stock_qty ? (row[mapping.stock_qty] ?? "") : "";
      const stockRes = parseStockValue(rawStatus, rawQty);
      if (!stockRes.ok) {
        errors.push({
          rowNumber,
          marg_code: rawCode,
          name: rawName || existing?.name || "",
          reason: stockRes.reason,
        });
        continue;
      }
      parsedStockQty = stockRes.qty;
      parsedStockStatus = stockRes.status;
    }

    if (existing) {
      const nextName = mapping.name ? rawName : existing.name;
      if (mapping.name && !nextName) {
        errors.push({
          rowNumber,
          marg_code: rawCode,
          name: existing.name,
          reason: "Product name cannot be blank",
        });
        continue;
      }

      const nextBrand = mapping.brand
        ? (row[mapping.brand] ?? "").trim() || null
        : existing.brand;
      const nextCategory = mapping.category
        ? (row[mapping.category] ?? "").trim() || null
        : existing.category;
      const nextPotency = mapping.potency
        ? (row[mapping.potency] ?? "").trim() || null
        : existing.potency;
      const rawPackSize = mapping.pack_size ? (row[mapping.pack_size] ?? "") : "";
      const rawPackPrices = mapping.pack_prices ? (row[mapping.pack_prices] ?? "") : "";
      const rawPrice = mapping.regular_price ? (row[mapping.regular_price] ?? "") : "";
      const packRes = parsePackPricingRow(
        rawPackPrices,
        mapping.pack_size ? rawPackSize : (existing.pack_size ?? ""),
        rawPrice,
      );
      if (!packRes.ok) {
        errors.push({
          rowNumber,
          marg_code: rawCode,
          name: nextName,
          reason: packRes.reason,
        });
        continue;
      }

      const nextPackSize =
        mapping.pack_size && rawPackSize.trim()
          ? rawPackSize.trim()
          : packRes.packPrices.length > 0
            ? packRes.packSize
            : mapping.pack_size
              ? packRes.packSize
              : existing.pack_size;
      const existingPackPrices = parsePackPrices(existing.pack_prices);
      const nextPackPrices =
        mapping.pack_prices || packRes.packPrices.length > 0
          ? packRes.packPrices
          : existingPackPrices;
      const nextPrice =
        packRes.regularPrice !== null
          ? packRes.regularPrice
          : Number(existing.regular_price);

      const oldStockStatus = resolveStockStatus(
        existing.in_stock,
        existing.stock_status,
        existing.stock_qty,
      );

      // If mapped via stock_status text and the status label already matches the existing
      // product's resolved status, keep existing stock_qty so re-imports stay unchanged.
      let effectiveStockQty: number | null = existing.stock_qty;
      if (hasStockMapping) {
        const usingQtyDirectly =
          mapping.stock_qty && (row[mapping.stock_qty] ?? "").trim() !== "";
        if (!usingQtyDirectly && parsedStockStatus !== null) {
          if (parsedStockStatus === oldStockStatus && existing.stock_qty != null) {
            effectiveStockQty = existing.stock_qty;
          } else {
            effectiveStockQty = parsedStockQty;
          }
        } else {
          effectiveStockQty = parsedStockQty;
        }
      }

      const newStockStatus: StockStatus =
        hasStockMapping && parsedStockStatus !== null
          ? parsedStockStatus
          : oldStockStatus;

      const changedFields: string[] = [];
      if (mapping.name && nextName !== existing.name) changedFields.push("name");
      if (mapping.brand && !nullableTextEqual(nextBrand, existing.brand)) changedFields.push("brand");
      if (mapping.category && !nullableTextEqual(nextCategory, existing.category)) {
        changedFields.push("category");
      }
      if (mapping.potency && !nullableTextEqual(nextPotency, existing.potency)) {
        changedFields.push("potency");
      }
      if (
        (mapping.pack_size || mapping.pack_prices) &&
        !nullableTextEqual(nextPackSize, existing.pack_size)
      ) {
        changedFields.push("pack_size");
      }
      if (
        (mapping.pack_prices || packRes.packPrices.length > 0) &&
        !packPricesEqual(nextPackPrices, existingPackPrices)
      ) {
        changedFields.push("pack_prices");
      }
      if (
        (mapping.regular_price || packRes.packPrices.length > 0) &&
        nextPrice !== Number(existing.regular_price)
      ) {
        changedFields.push("regular_price");
      }
      if (hasStockMapping) {
        const effectiveInStock =
          effectiveStockQty === null ? existing.in_stock : effectiveStockQty > 0;
        if (
          effectiveStockQty !== existing.stock_qty ||
          effectiveInStock !== existing.in_stock ||
          newStockStatus !== oldStockStatus
        ) {
          changedFields.push("stock");
        }
      }

      if (changedFields.length === 0) {
        unchangedCount += 1;
        continue;
      }

      const oldPrice = Number(existing.regular_price);
      const priceChangePct =
        oldPrice > 0 ? Math.round(((nextPrice - oldPrice) / oldPrice) * 100) : 0;
      const priceJumpWarning =
        oldPrice > 0 && Math.abs(nextPrice - oldPrice) / oldPrice > 0.3;

      const payload: NormalizedCatalogRow = { marg_code: rawCode };
      if (mapping.name) payload.name = nextName;
      if (mapping.brand) payload.brand = nextBrand;
      if (mapping.category) payload.category = nextCategory;
      if (mapping.potency) payload.potency = nextPotency;
      if (mapping.pack_size || mapping.pack_prices) payload.pack_size = nextPackSize;
      if (mappedDbColumns.includes("pack_prices")) payload.pack_prices = nextPackPrices;
      if (mapping.regular_price || mapping.pack_prices) payload.regular_price = nextPrice;
      if (hasStockMapping) payload.stock_qty = effectiveStockQty;

      updatedRows.push({
        rowNumber,
        productId: existing.id,
        marg_code: rawCode,
        name: nextName,
        oldPrice,
        newPrice: nextPrice,
        priceChangePct,
        priceJumpWarning,
        oldStockStatus,
        newStockStatus,
        oldStockQty: existing.stock_qty,
        newStockQty: effectiveStockQty,
        changedFields,
        payload,
      });
    } else {
      if (!mapping.name || !rawName) {
        errors.push({
          rowNumber,
          marg_code: rawCode,
          name: rawName,
          reason: "name is required for new products",
        });
        continue;
      }
      if (!mapping.regular_price && !mapping.pack_prices) {
        errors.push({
          rowNumber,
          marg_code: rawCode,
          name: rawName,
          reason: "regular_price or pack_prices column is required for new products",
        });
        continue;
      }

      const rawPackSize = mapping.pack_size ? (row[mapping.pack_size] ?? "") : "";
      const rawPackPrices = mapping.pack_prices ? (row[mapping.pack_prices] ?? "") : "";
      const rawPrice = mapping.regular_price ? (row[mapping.regular_price] ?? "") : "";
      const packRes = parsePackPricingRow(rawPackPrices, rawPackSize, rawPrice);
      if (!packRes.ok) {
        errors.push({
          rowNumber,
          marg_code: rawCode,
          name: rawName,
          reason: packRes.reason,
        });
        continue;
      }
      if (packRes.regularPrice === null) {
        errors.push({
          rowNumber,
          marg_code: rawCode,
          name: rawName,
          reason: "regular_price is blank",
        });
        continue;
      }

      const brand = mapping.brand ? (row[mapping.brand] ?? "").trim() || null : null;
      const category = mapping.category ? (row[mapping.category] ?? "").trim() || null : null;
      const potency = mapping.potency ? (row[mapping.potency] ?? "").trim() || null : null;
      const packSize = rawPackSize.trim() || packRes.packSize;
      const packPrices = packRes.packPrices;
      const newStockStatus: StockStatus = parsedStockStatus ?? "in_stock";

      const payload: NormalizedCatalogRow = {
        marg_code: rawCode,
        name: rawName,
        regular_price: packRes.regularPrice,
      };
      if (mapping.brand) payload.brand = brand;
      if (mapping.category) payload.category = category;
      if (mapping.potency) payload.potency = potency;
      if (mapping.pack_size || mapping.pack_prices) payload.pack_size = packSize;
      if (mappedDbColumns.includes("pack_prices")) payload.pack_prices = packPrices;
      if (hasStockMapping) payload.stock_qty = parsedStockQty;

      newRows.push({
        rowNumber,
        marg_code: rawCode,
        name: rawName,
        brand,
        category,
        potency,
        pack_size: packSize,
        pack_prices: packPrices,
        regular_price: packRes.regularPrice,
        stock_qty: parsedStockQty,
        stock_status: newStockStatus,
        payload,
      });
    }
  }

  return {
    mappedDbColumns,
    newRows,
    updatedRows,
    unchangedCount,
    errors,
    totalRows: rows.length,
  };
}

export function buildSampleWorkbookSheets() {
  const headerStyle = {
    type: String,
    fontWeight: "bold" as const,
    backgroundColor: "#E8F2EF",
  };

  const productsHeader = [
    { ...headerStyle, value: "marg_code" },
    { ...headerStyle, value: "name" },
    { ...headerStyle, value: "brand" },
    { ...headerStyle, value: "category" },
    { ...headerStyle, value: "pack_size" },
    { ...headerStyle, value: "regular_price" },
    { ...headerStyle, value: "pack_prices" },
    { ...headerStyle, value: "stock_status" },
  ];

  const sampleRows = [
    ["SBL-SPEC-TONSILAT", "Tonsilat Tablets", "SBL", "Tablets", "25 g", 150, "", "in_stock"],
    ["SBL-SPEC-NIXOCID-TAB", "Nixocid Tablets", "SBL", "Tablets", "25 gm / 450 gm", 160, "25 gm: 160 | 450 gm: 980", "low_stock"],
    ["SBL-SPEC-STOBAL-PLUS", "Stobal + Cough Syrup", "SBL", "Tonics & Syrups", "60 ml / 115 ml / 180 ml", 95, "60 ml: 95 | 115 ml: 145 | 180 ml: 210", "in_stock"],
  ].map((r) =>
    r.map((cell) =>
      typeof cell === "number"
        ? { type: Number, value: cell }
        : { type: String, value: cell },
    ),
  );

  const instructionsHeader = [
    { ...headerStyle, value: "Column Name" },
    { ...headerStyle, value: "Required?" },
    { ...headerStyle, value: "Example" },
    { ...headerStyle, value: "Notes" },
  ];

  const instructionsData = [
    [
      "marg_code",
      "Always required",
      "SBL-SPEC-TONSILAT",
      "Unique code from Marg ERP. Matching an existing marg_code updates that product; a new code creates a new product.",
    ],
    [
      "name",
      "Required for new products",
      "Tonsilat Tablets",
      "Medicine name shown on storefront cards and product page.",
    ],
    [
      "brand",
      "Optional",
      "SBL",
      "Company / manufacturer name (e.g. SBL, Bakson, Adven, Schwabe).",
    ],
    [
      "category",
      "Optional",
      "Tablets",
      `Recommended values: ${STOREFRONT_CATEGORIES.join(", ")}`,
    ],
    [
      "pack_size",
      "Optional",
      "25 g",
      "Pack size shown under the title (e.g. 30 ml, 100 ml, 25 g, 60 ml / 115 ml).",
    ],
    [
      "regular_price",
      "Required for new products",
      "110",
      "MRP in rupees (numbers only, e.g. 110). Or put slash-matched pack prices (e.g. 95 / 145) matching pack_size.",
    ],
    [
      "pack_prices",
      "Optional (multi-pack)",
      "60 ml: 95 | 115 ml: 145",
      "Use when one product card has multiple pack sizes with different prices. Format: Pack: Price | Pack: Price",
    ],
    [
      "stock_status",
      "Optional",
      "in_stock",
      "Use: in_stock, low_stock, or out_of_stock. (Numeric stock_qty is also supported if your Marg export has numbers.)",
    ],
    [
      "Safe update rule",
      "Info",
      "-",
      "Updates never overwrite existing product photos, English/Marathi descriptions, or active offers/sales, and missing products are never deleted.",
    ],
  ].map((row) => row.map((v) => ({ type: String, value: v })));

  return [
    {
      sheet: "Products",
      data: [productsHeader, ...sampleRows],
      columns: [
        { width: 20 },
        { width: 24 },
        { width: 14 },
        { width: 20 },
        { width: 24 },
        { width: 15 },
        { width: 38 },
        { width: 16 },
      ],
    },
    {
      sheet: "Instructions",
      data: [instructionsHeader, ...instructionsData],
      columns: [
        { width: 20 },
        { width: 24 },
        { width: 20 },
        { width: 78 },
      ],
    },
  ];
}

export async function downloadSampleCatalogXlsx(
  fileName = "suman-products-sample.xlsx",
): Promise<void> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  await writeXlsxFile(buildSampleWorkbookSheets()).toFile(fileName);
}

export function buildImportReportCsv(rows: ImportReportRow[]): string {
  const header = ["marg_code", "name", "result", "detail"];
  const lines = [header, ...rows.map((r) => [r.marg_code, r.name, r.result, r.detail])].map(
    (cols) =>
      cols
        .map((cell) => {
          const safe = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
          return `"${safe.replace(/"/g, '""')}"`;
        })
        .join(","),
  );
  return `\uFEFF${lines.join("\r\n")}`;
}
