"use client";

import { useMemo, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DASHBOARD_NAV, dashboardNavFromPath } from "@/lib/dashboard/content";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardSidebar } from "./DashboardSidebar";

type DashboardAppProps = {
  userLabel: string;
  children: ReactNode;
};

/**
 * Shared dashboard frame. The sidebar links to real routes; each page
 * under app/dashboard supplies the main panel.
 */
export function DashboardApp({ userLabel, children }: DashboardAppProps) {
  const pathname = usePathname();
  const activeItem = useMemo(() => dashboardNavFromPath(pathname), [pathname]);
  const placeholderPage =
    activeItem.id === "interview" || activeItem.id === "cv" || activeItem.id === "settings";

  return (
    <div className="flex min-h-[calc(100vh-4.5rem)] flex-col lg:flex-row">
      <DashboardSidebar items={DASHBOARD_NAV} activeId={activeItem.id} userLabel={userLabel} />
      <p className="sr-only">
        Jobmatcher dashboard. Use the menu to open Job search, AI match, Kanban board, Interview
        prep, My CV, or Settings.
      </p>
      <div className="flex flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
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
            activeItem.id === "dashboard"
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
