import TrashAdmin from "./trash-client";
import { requireAdmin } from "../../../lib/adminAuth";

export const instant = false;

export default async function TrashAdminPage() {
  await requireAdmin();
  return <TrashAdmin />;
}
