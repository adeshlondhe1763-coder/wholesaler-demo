"use server";

import { updateTag } from "next/cache";

export async function revalidateSettingsAction() {
  updateTag("settings");
}

export async function revalidateCatalogFacetsAction() {
  updateTag("catalog-brands");
  updateTag("catalog-categories");
  updateTag("catalog-products");
  updateTag("categories");
}
