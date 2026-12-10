import {
  revalidateCatalogFacetsAction,
  revalidateSettingsAction,
} from "../app/actions/revalidate";

/** Refresh cached shop settings (WhatsApp number, price visibility, banner). */
export async function refreshSettingsCache(): Promise<void> {
  await revalidateSettingsAction();
}

/**
 * Refresh cached brand and category facets.
 * Call from admin mutations, bulk product import, and stock upload when finished.
 */
export async function refreshCatalogFacets(): Promise<void> {
  await revalidateCatalogFacetsAction();
}
