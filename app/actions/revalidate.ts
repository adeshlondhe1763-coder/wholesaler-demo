"use server";

import { updateTag } from "next/cache";
import { requireAdmin } from "../../lib/adminAuth";

export async function revalidateSettingsAction() {
  await requireAdmin();
  updateTag("settings");
}

export async function revalidateCatalogFacetsAction(
  productId?: number | string,
) {
  await requireAdmin();
  if (productId !== undefined) updateTag(`product-${productId}`);
  updateTag("products");
  updateTag("catalog-brands");
  updateTag("catalog-categories");
  updateTag("catalog-products");
  updateTag("categories");
}
