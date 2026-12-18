import Dashboard from "./dashboard-client";
import { requireAdmin } from "../../lib/adminAuth";

export const instant = false;

export default async function AdminDashboardPage() {
  await requireAdmin();
  return <Dashboard />;
}
