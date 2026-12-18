import BulkImagesAdmin from "./images-client";
import { requireAdmin } from "../../../lib/adminAuth";

export const instant = false;

export default async function BulkImagesAdminPage() {
  await requireAdmin();
  return <BulkImagesAdmin />;
}
