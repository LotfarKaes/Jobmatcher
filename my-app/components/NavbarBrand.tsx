"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDashboardSidebarOptional } from "./dashboard/DashboardSidebarContext";

export function NavbarBrand() {
  const pathname = usePathname();
  const sidebar = useDashboardSidebarOptional();
  const onDashboard = pathname.startsWith("/dashboard");
  const iconOnly = Boolean(onDashboard && sidebar?.hydrated && sidebar.collapsed);

  return (
    <Link
      href="/"
      className="flex items-center gap-2 text-lg font-bold text-white transition hover:text-accent"
      aria-label="Jobmatcher home"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-light text-xs font-bold text-white shadow-glow">
        JM
      </span>
      {iconOnly ? (
        <span className="sr-only">Jobmatcher</span>
      ) : (
        <>
          Job<span className="text-accent">matcher</span>
        </>
      )}
    </Link>
  );
}