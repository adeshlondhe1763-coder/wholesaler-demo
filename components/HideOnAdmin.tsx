"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Hides the public header, footer and chat button on admin pages
export default function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
