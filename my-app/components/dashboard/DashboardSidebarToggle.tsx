"use client";

import { usePathname } from "next/navigation";
import { useIsLgUp } from "@/lib/hooks/useMediaQuery";
import { useDashboardSidebarOptional } from "./DashboardSidebarContext";

/** Hamburger — collapses dashboard side nav to icons only (shown next to logo on /dashboard). */
export function DashboardSidebarToggle() {
  const pathname = usePathname();
  const sidebar = useDashboardSidebarOptional();

  if (!pathname.startsWith("/dashboard") || !sidebar) {
    return null;
  }

  const isLg = useIsLgUp();
  const { collapsed, toggleCollapsed, mobileNavOpen, toggleMobileNav } = sidebar;

  const onClick = () => {
    if (isLg) toggleCollapsed();
    else toggleMobileNav();
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/80 transition hover:border-accent/40 hover:text-accent lg:h-8 lg:w-8"
      aria-expanded={isLg ? !collapsed : mobileNavOpen}
      aria-controls="dashboard-sidebar-nav"
      aria-label={
        isLg
          ? collapsed
            ? "Expand dashboard menu"
            : "Collapse dashboard menu to icons"
          : mobileNavOpen
            ? "Close dashboard menu"
            : "Open dashboard menu"
      }
    >
      <span className="sr-only">{isLg ? "Toggle sidebar width" : "Toggle mobile dashboard menu"}</span>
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