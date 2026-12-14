import type { Metadata } from "next";
import { DashboardKanbanView } from "@/components/dashboard/DashboardKanbanView";

export const metadata: Metadata = {
  title: "Kanban board",
  description: "Pipeline stats and application board.",
};

export default function KanbanPage() {
  return <DashboardKanbanView />;
}
