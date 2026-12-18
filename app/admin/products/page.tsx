import ProductsAdmin from "./products-client";
import { requireAdmin } from "../../../lib/adminAuth";

export const instant = false;

export default async function ProductsAdminPage() {
  await requireAdmin();
  return <ProductsAdmin />;
}
