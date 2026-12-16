"use client";

import Link from "next/link";
import type { DashboardNavId, DashboardNavItem } from "@/lib/dashboard/content";
import { DashboardNavIcon } from "./DashboardIcons";
import { useDashboardSidebar } from "./DashboardSidebarContext";

type DashboardSidebarProps = {
  items: DashboardNavItem[];
  activeId: DashboardNavId;
};

/** Left menu — each item is a link to its own /dashboard route. */
export function DashboardSidebar({ items, activeId }: DashboardSidebarProps) {
  const { collapsed, hydrated } = useDashboardSidebar();
  const iconOnly = hydrated && collapsed;

  return (
    <aside
      className={`flex w-full shrink-0 flex-col border-b border-white/10 bg-midnight-surface/90 transition-[width] duration-200 lg:border-b-0 lg:border-r ${
        iconOnly ? "lg:w-[4.25rem]" : "lg:w-64"
      }`}
      aria-label="Dashboard menu"
    >
      <nav
        id="dashboard-sidebar-nav"
        className="flex flex-1 flex-row gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible lg:pt-3"
      >
        <ul className="flex min-w-0 flex-1 flex-row gap-1 lg:flex-col">
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <li
                key={item.id}
                className={`min-w-[140px] flex-1 lg:min-w-0 lg:flex-none ${iconOnly ? "lg:min-w-0" : ""}`}
              >
                <Link
                  href={item.href}
                  title={iconOnly ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`flex w-full items-center rounded-xl py-2.5 text-sm font-medium transition ${
                    iconOnly
                      ? "justify-center px-2 lg:px-0"
                      : "gap-3 px-3 text-left"
                  } ${
                    active
                      ? "bg-brand/25 text-white shadow-inner ring-1 ring-accent/40"
                      : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <DashboardNavIcon
                    id={item.id}
                    className={`h-5 w-5 shrink-0 ${active ? "text-accent" : "text-white/45"}`}
                  />
                  {iconOnly ? (
                    <span className="sr-only">{item.label}</span>
                  ) : (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}