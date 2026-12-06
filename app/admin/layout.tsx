import type { Metadata } from "next";
import { Suspense } from "react";
import AdminShell from "../../components/admin/AdminShell";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-stone-100" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
