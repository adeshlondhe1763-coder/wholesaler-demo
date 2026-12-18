import SettingsAdmin from "./settings-client";
import { requireAdmin } from "../../../lib/adminAuth";

export const instant = false;

export default async function SettingsAdminPage() {
  await requireAdmin();
  return <SettingsAdmin />;
}
