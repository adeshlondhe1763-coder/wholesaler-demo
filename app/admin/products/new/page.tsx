import ProductEditor from "../../../../components/admin/ProductEditor";
import { requireAdmin } from "../../../../lib/adminAuth";

export const instant = false;

export default async function NewProductPage() {
  await requireAdmin();
  return <ProductEditor />;
}
