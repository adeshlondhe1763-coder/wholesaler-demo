import OffersAdmin from "./offers-client";
import { requireAdmin } from "../../../lib/adminAuth";

export const instant = false;

export default async function OffersAdminPage() {
  await requireAdmin();
  return <OffersAdmin />;
}
