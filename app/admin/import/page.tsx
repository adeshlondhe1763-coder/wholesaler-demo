import ImportProductsAdmin from "./import-client";
import { requireAdmin } from "../../../lib/adminAuth";

export const instant = false;

export default async function AdminImportPage() {
  await requireAdmin();
  return <ImportProductsAdmin />;
}
