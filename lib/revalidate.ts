import {
  revalidateCatalogFacetsAction,
  revalidateSettingsAction,
} from "../app/actions/revalidate";

/** Refresh cached shop settings (WhatsApp number, price visibility, banner). */
export async function refreshSettingsCache(): Promise<void> {
  await revalidateSettingsAction();
}

/** Refresh cached public catalog data after a product mutation. */
export async function refreshCatalogFacets(
  productId?: number | string,
): Promise<void> {
  await revalidateCatalogFacetsAction(productId);
}
