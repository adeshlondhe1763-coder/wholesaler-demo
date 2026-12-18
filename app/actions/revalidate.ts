"use server";

import { updateTag } from "next/cache";

export async function revalidateSettingsAction() {
  updateTag("settings");
}

export async function revalidateCatalogFacetsAction(
  productId?: number | string,
) {
  if (productId !== undefined) updateTag(`product-${productId}`);
  updateTag("products");
  updateTag("catalog-brands");
  updateTag("catalog-categories");
  updateTag("catalog-products");
  updateTag("categories");
}
