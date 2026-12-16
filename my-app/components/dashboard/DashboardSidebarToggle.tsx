"use client";

import { usePathname } from "next/navigation";
import { useDashboardSidebarOptional } from "./DashboardSidebarContext";

/** Hamburger — collapses dashboard side nav to icons only (shown next to logo on /dashboard). */
export function DashboardSidebarToggle() {
  const pathname = usePathname();
  const sidebar = useDashboardSidebarOptional();

  if (!pathname.startsWith("/dashboard") || !sidebar) {
    return null;
  }

  const { collapsed, toggleCollapsed } = sidebar;

  return (
    <button
      type="button"
      onClick={toggleCollapsed}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/80 transition hover:border-accent/40 hover:text-accent lg:h-8 lg:w-8"
      aria-expanded={!collapsed}
      aria-controls="dashboard-sidebar-nav"
      aria-label={collapsed ? "Expand dashboard menu" : "Collapse dashboard menu to icons"}
    >
      <span className="sr-only">
        {collapsed ? "Show menu labels" : "Hide menu labels"}
      </span>
      <IconMenu />
    </button>
  );
}

function IconMenu() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}