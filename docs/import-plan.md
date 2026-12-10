# Marg ERP Catalog & Stock Import Plan

This document specifies the design for upcoming **Feature A** (full catalog import from Marg ERP, ~5,000+ products) and **Feature B** (stock-only bulk update by Marg code). Database prerequisites live in [20261213_import_readiness.sql](../supabase/migrations/20261213_import_readiness.sql).

---

## 1. Architecture Summary

### Parsing Location: Admin Browser (Client-Side)
- **Why in the browser**: Avoids Next.js / serverless payload limits (4.5 MB request body cap on Vercel) and serverless timeouts (10–60s) when handling multi-megabyte Excel files, gives instant header-mapping and row-by-row validation before any DB request is sent, and allows clean batch progress + per-batch retry/resume.

### Recommended Parser Libraries
- **`.xlsx`**: `read-excel-file` (lightweight, browser-ready, actively maintained, narrow read-only attack surface).
- **`.csv` / `.tsv`**: `papaparse` (`>=5.7.1`, actively maintained, handles messy quoted CSV exports and large files smoothly).
- **Do NOT install `xlsx` from npm**: the public npm `xlsx` package stopped updating at `0.18.5` and carries known Prototype Pollution (`CVE-2023-30533`) and ReDoS (`CVE-2024-22363`) advisories.
- **Legacy `.xls` caveat**: `read-excel-file` supports modern `.xlsx` (OOXML), not legacy binary `.xls` (BIFF8). Confirm Marg export format before installing packages (see Section 8).

### Database Indexes & Constraints
- Existing constraints/indexes on `public.products`:
  - `products_pkey`
  - `products_brand_idx` (btree `brand`)
  - `products_category_idx` (btree `category`)
  - `products_name_trgm_idx` (GIN trigram on `name`)
  - `products_marg_code_key` (`UNIQUE btree (marg_code) WHERE marg_code IS NOT NULL`) — covers both active and soft-deleted rows, so deleted products keep their `marg_code` reserved and duplicate codes cannot exist.
- Added in `20261213_import_readiness.sql`:
  - GIN trigram indexes (`gin_trgm_ops`) on `brand`, `category`, and `marg_code` (`products_brand_trgm_idx`, `products_category_trgm_idx`, `products_marg_code_trgm_idx`) to eliminate sequential scans during storefront and admin `%q%` `ILIKE` searches at 5,000+ rows. *(Note: every GIN index adds slight write overhead on large batches.)*

---

## 2. Import Matching & Safety Rules

1. **Match ONLY by `marg_code`**: Never match by product name or brand. If `marg_code` exists (on any row), update; otherwise insert a new row. `products_marg_code_key` prevents creating a second product with an existing `marg_code`.
2. **File-level `marg_code` validation**: If the file has no mapped `marg_code` column, or a row's `marg_code` is blank or duplicated elsewhere in the same uploaded file, mark those rows as errors and do not import them.
3. **Recycle bin protection**: `import_products_batch` and `import_stock_batch` look up `marg_code` across **all** rows including `deleted_at IS NOT NULL`. Any match to a deleted row is reported as `"matches a deleted product"` and skipped; `deleted_at` is never cleared or modified by import.
4. **Update ONLY mapped columns**: Updates touch only the columns present in the file and explicitly mapped by the admin. Never overwrite `description_en`, `description_mr`, `image_url`, `sale_price`, `sale_ends_at`, `sale_id`, `deleted_at`, or `created_at`.
5. **Missing products untouched**: Products absent from the uploaded file are never altered, soft-deleted, or dropped.
6. **Per-row soft fail**: Constraint errors or malformed values fail only that row inside PL/pgSQL and are returned in `errors[]` for downloadable CSV error reporting.

---

## 3. Feature A — Full Catalog Import Flow

### Columns
| DB Column | Required for New Row? | Required for Existing Update? | Notes |
| :--- | :--- | :--- | :--- |
| `marg_code` | **Yes** | **Yes** | Match key; trimmed string, unique across file and DB. |
| `name` | **Yes** | Optional (only if mapped) | Non-blank string. |
| `regular_price` | **Yes** | Optional (only if mapped) | Numeric `>= 0`. |
| `brand` | Optional | Optional | Text (e.g. `SBL`, `Bakson`). |
| `category` | Optional | Optional | Mapped or normalized into storefront categories. |
| `potency` | Optional | Optional | e.g. `30C`, `200C`, `1M`, `Q`, `6X`, `12X`. |
| `pack_size` | Optional | Optional | e.g. `30 ml`, `25 g`, `450 ml`. |
| `stock_qty` | Optional | Optional | Integer `>= 0`; also updates `in_stock = (qty > 0)` and `stock_updated_at = now()`. |

### Potency & Pack Size Parsing
- Support two modes depending on the real Marg export structure:
  - **Direct mapping**: if Marg exports dedicated `Potency` / `Packing` / `Unit` columns, trim and normalize common formats (e.g. `30 CH` -> `30C`, `100ML` -> `100 ml`, `MT` -> `Q`).
  - **Suffix extraction from item name** (optional toggle when Marg embeds specs in the item name, e.g. `"ARNICA MONTANA 200C 30ML"`): regex extracts trailing potency token (`\b(?:\d+[CXM]|Q|MT)\b`) and pack size (`\b\d+(?:\.\d+)?\s*(?:ml|gm|g|tabs?|drops?)\b`), leaving clean medicine `name`, after showing the parsed result in Preview.

### Preview -> Confirm -> Batch Write -> Revalidate
1. **Parse & Map**: Admin uploads file in browser and confirms column mappings (saved in `localStorage` so future Marg exports pre-fill headers).
2. **Pre-flight Lookup**: Browser fetches existing `id, marg_code, name, brand, category, pack_size, potency, regular_price, stock_qty, deleted_at` from Supabase in `1,000`-row `.range()` pages for fast local comparison.
3. **Preview UI**:
   - Summary counts: **New**, **Updated**, **Unchanged**, **Errors** (missing/duplicate `marg_code`, invalid numbers, `matches a deleted product`).
   - Change table for updated rows showing old -> new values for `regular_price` and `stock_qty`, flagging a **warning badge whenever `regular_price` changes by more than 30%**.
   - Nothing is written until Admin clicks **Confirm import**.
4. **Batched Write (`SECURITY INVOKER` RPC)**:
   - Call `start_import_batch('catalog', filename, mappedCols, previewSummary)` once.
   - Split valid new/updated rows into batches of **250–500 rows** and call `import_products_batch(batchId, rows, mappedCols)` sequentially with progress UI (`done / total`) and per-batch retry/resume (`batch_id` + batch index stored in `sessionStorage` in case of network interruption).
5. **Revalidation & Report**:
   - When batches complete, call `refreshCatalogFacets()` from [lib/revalidate.ts](../lib/revalidate.ts) so cached `product_brands` and `product_categories` update immediately.
   - Show final counts + downloadable error/result CSV and **Undo last import** button.

---

## 4. Feature B — Stock Update Upload Flow

1. **Columns**: `marg_code` (required) and `stock_qty` (required non-negative integer).
2. **Matching & Update**:
   - Matches strictly by `marg_code` across all rows (`deleted_at IS NOT NULL` reported as `"matches a deleted product"`). Unknown codes are reported as `"marg_code not found"`.
   - Sets `stock_qty = qty`, `in_stock = (qty > 0)`, and `stock_updated_at = now()`.
   - Missing products remain untouched.
3. **Important UI note on `stock_updated_at`**:
   - Storefront [ProductCard.tsx](../components/ProductCard.tsx) and [ProductDetailClient.tsx](../components/ProductDetailClient.tsx) display the urgent `"Only N left"` indicator **only when `stock_qty` is `1..5` AND `stock_updated_at` is within `STOCK_FRESH_DAYS` (`7` days)**. Running Feature B updates `stock_updated_at = now()`, which keeps `"Only N left"` accurate and prevents stale stock badges from persisting after a week without uploads.
4. **Execution**: Same preview (old -> new stock diff + error counts), `start_import_batch('stock', ...)` + `import_stock_batch(batchId, rows)` in 250–500 row chunks, and undo support.

---

## 5. Safe Undo Behavior (`undo_import_batch`)

- Every updated row snapshots its full pre-import record (`old_row jsonb`) in `import_batch_items`, and every newly inserted row snapshots its initial record (`new_row jsonb`).
- Clicking **Undo last import** runs `undo_import_batch(batchId)`:
  1. **Updated rows**: restores `name`, `brand`, `category`, `pack_size`, `potency`, `regular_price`, `in_stock`, `stock_qty`, and `stock_updated_at` from `old_row`.
  2. **Created rows**:
     - If completely untouched since import (`image_url`, `description_en`, `description_mr`, `sale_price`, `sale_ends_at`, `sale_id` are all still `NULL`, `deleted_at` is `NULL`, and the row matches `new_row`), **hard-deletes** the row so a faulty import can be fixed and re-imported cleanly with the same `marg_code`.
     - If edited after import (e.g., photo, description, or sale added, or any field altered), **soft-deletes** it (`deleted_at = now()`) and reports it in the undo summary as **`"kept as deleted, code stays reserved"`**.
- Afterward, UI calls `refreshCatalogFacets()`.

---

## 6. Handling the 30 Demo Products Before First Real Import

- All 30 current products (including `id 27–30` flagged `is_demo = true`) have **`marg_code = NULL`**.
- Because `products_marg_code_key` is a partial unique index (`WHERE marg_code IS NOT NULL`), **`NULL` values do not reserve any `marg_code`**.
- Therefore, **hard-deleting the 30 demo products is NOT strictly required before the first real Marg import** — moving them to the recycle bin (or leaving real ones you plan to assign `marg_code` to via Admin Edit) will never conflict with imported `marg_code` values. However, moving unwanted demo items to the recycle bin (or optionally hard-deleting `WHERE is_demo = true` once real data is ready) keeps your live catalogue clean.

---

## 7. Open Questions Pending Real Marg ERP Sample File

1. **File format**: Does Marg ERP export `.xlsx`, `.csv`, or legacy binary `.xls`? (If `.xls`, exporting `.xlsx`/`.csv` avoids SheetJS/BIFF8 complexity.)
2. **Exact column headers**: Exact spelling of Item Code (`marg_code`), Item Name, Company/Mfr (`brand`), Category/Group, MRP / Rate / Trade Rate (`regular_price`), Packing, and Closing Stock.
3. **Potency & Pack encoding**: Are potency (`30C`, `200C`, `Q`, `6X`) and pack size (`30 ml`, `25 g`) separate columns in Marg or embedded inside Item Name?
4. **Wholesale vs MRP pricing**: Should `regular_price` map to MRP, Trade Rate, or Sales Rate from Marg?
5. **Stock format**: Does Marg export integer strip/bottle counts only, or fractional units / boxes (`10*1` or decimal quantities)?
