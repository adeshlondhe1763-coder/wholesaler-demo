export type MedicineInfoStatus = "draft" | "approved";

export type MedicineInfoRow = {
  id: number;
  name_key: string;
  source_substance_en: string | null;
  source_substance_mr: string | null;
  form_en: string | null;
  form_mr: string | null;
  about_en: string | null;
  about_mr: string | null;
  status: MedicineInfoStatus;
  created_at?: string;
  updated_at?: string;
};

/**
 * Normalizes a medicine name into a canonical lookup key shared across
 * the product detail page, admin editor, and CSV importer.
 */
export function normalizeMedicineKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function hasMedicineInfoContent(
  info: MedicineInfoRow | null | undefined,
): boolean {
  if (!info) return false;
  return Boolean(
    info.source_substance_en?.trim() ||
      info.source_substance_mr?.trim() ||
      info.form_en?.trim() ||
      info.form_mr?.trim() ||
      info.about_en?.trim() ||
      info.about_mr?.trim(),
  );
}
