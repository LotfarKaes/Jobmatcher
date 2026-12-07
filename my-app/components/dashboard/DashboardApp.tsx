"use client";

import { useMemo, useState } from "react";
import {
  DASHBOARD_NAV,
  type DashboardNavId,
} from "@/lib/dashboard/content";
import { DashboardAiMatchView } from "./DashboardAiMatchView";
import { DashboardHeader } from "./DashboardHeader";
import { DashboardJobSearchView } from "./DashboardJobSearchView";
import { DashboardKanbanView } from "./DashboardKanbanView";
import { DashboardPlaceholder } from "./DashboardPlaceholder";
import { DashboardSidebar } from "./DashboardSidebar";

type DashboardAppProps = {
  userLabel: string;
};

/**
 * Client shell: sidebar picks the panel, main area shows cards or a placeholder.
 * Props keep the server page small (only passes the signed-in name).
 */
export function DashboardApp({ userLabel }: DashboardAppProps) {
  const [activeId, setActiveId] = useState<DashboardNavId>("dashboard");

  const activeItem = useMemo(
    () => DASHBOARD_NAV.find((item) => item.id === activeId) ?? DASHBOARD_NAV[0],
    [activeId],
  );

  const jobSearch = activeId === "dashboard";

  return (
    <div className="flex min-h-[calc(100vh-4.5rem)] flex-col lg:flex-row">
      <DashboardSidebar
        items={DASHBOARD_NAV}
        activeId={activeId}
        onSelect={setActiveId}
        userLabel={userLabel}
      />
      <p className="sr-only">
        Jobmatcher dashboard. Use the menu to switch sections. Job search loads live ads from
        Platsbanken.
      </p>
      <div
        className={
          jobSearch
            ? "flex flex-1 flex-col bg-[#f6f4f1] text-stone-900"
            : "flex flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        }
      >
        {activeId !== "dashboard" &&
        activeId !== "job-search" &&
        activeId !== "kanban" ? (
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
            jobSearch
              ? "flex-1 px-4 py-6 sm:px-8 lg:px-10 lg:py-8"
              : activeId === "interview" || activeId === "cv" || activeId === "settings"
                ? "mt-8 flex-1"
                : "mt-2 flex-1 sm:mt-4"
          }
        >
          {activeId === "dashboard" && <DashboardJobSearchView />}
          {activeId === "job-search" && <DashboardAiMatchView />}
          {activeId === "kanban" && <DashboardKanbanView />}
          {activeId !== "dashboard" &&
            activeId !== "job-search" &&
            activeId !== "kanban" && <DashboardPlaceholder item={activeItem} />}
        </div>
      </div>
    </div>
  );
}