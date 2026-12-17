"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { DashboardNavId, DashboardNavItem } from "@/lib/dashboard/content";
import { DashboardNavIcon } from "./DashboardIcons";
import { useDashboardSidebar } from "./DashboardSidebarContext";

type DashboardSidebarProps = {
  items: DashboardNavItem[];
  activeId: DashboardNavId;
};

/** Left menu — slide-in drawer on mobile, fixed sidebar on large screens. */
export function DashboardSidebar({ items, activeId }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { collapsed, hydrated, mobileNavOpen, closeMobileNav } = useDashboardSidebar();
  const iconOnly = hydrated && collapsed;

  useEffect(() => {
    closeMobileNav();
  }, [pathname, closeMobileNav]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);

  return (
    <>
      {mobileNavOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
          aria-label="Close dashboard menu"
          onClick={closeMobileNav}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/10 bg-midnight-surface/95 shadow-2xl backdrop-blur-xl transition-transform duration-200 lg:static lg:z-auto lg:shrink-0 lg:translate-x-0 lg:bg-midnight-surface/90 lg:shadow-none ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        } ${!mobileNavOpen ? "pointer-events-none lg:pointer-events-auto" : ""} ${
          iconOnly ? "lg:w-[4.25rem]" : "lg:w-64"
        } w-[min(100vw-3rem,18rem)]`}
        aria-label="Dashboard menu"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 lg:hidden">
          <p className="text-sm font-bold text-white">Dashboard menu</p>
          <button
            type="button"
            onClick={closeMobileNav}
            className="rounded-lg px-2 py-1 text-white/70 hover:bg-white/10"
            aria-label="Close menu"
          >
            ×
          </button>
        </div>
        <nav
          id="dashboard-sidebar-nav"
          className="flex flex-1 flex-col overflow-y-auto p-3 lg:pt-3"
        >
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const active = item.id === activeId;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={closeMobileNav}
                    title={iconOnly ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      iconOnly ? "lg:justify-center lg:px-0" : "text-left"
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
                    <span className={`truncate ${iconOnly ? "lg:sr-only" : ""}`}>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}