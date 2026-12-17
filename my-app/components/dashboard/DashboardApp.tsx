"use client";

import { useMemo, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DASHBOARD_NAV, dashboardNavFromPath } from "@/lib/dashboard/content";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar } from "./DashboardSidebar";

type DashboardAppProps = {
  children: ReactNode;
};

/**
 * Shared dashboard frame. The sidebar links to real routes; each page
 * under app/dashboard supplies the main panel.
 */
export function DashboardApp({ children }: DashboardAppProps) {
  const pathname = usePathname();
  const activeItem = useMemo(() => dashboardNavFromPath(pathname), [pathname]);
  const placeholderPage = activeItem.id === "settings";

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] w-full min-w-0 flex-col overflow-x-hidden lg:flex-row">
      <DashboardSidebar items={DASHBOARD_NAV} activeId={activeItem.id} />
      <p className="sr-only">
        Jobmatcher dashboard. Use the menu to open Job search, AI match, Kanban board, Interview
        prep, My CV, or Settings.
      </p>
      <div className="flex min-w-0 flex-1 flex-col px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        {placeholderPage ? (
          <DashboardHeader
            title={activeItem.label}
            subtitle={activeItem.description}
            showTelemetry={false}
            showSync={false}
            showExport={false}
          />
        ) : null}
        <div
          className={
            activeItem.id === "dashboard" || activeItem.id === "cv"
              ? "flex-1"
              : placeholderPage
                ? "mt-8 flex-1"
                : "mt-2 flex-1 sm:mt-4"
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}
