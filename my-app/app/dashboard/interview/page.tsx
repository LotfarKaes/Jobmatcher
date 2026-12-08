import type { Metadata } from "next";
import { DashboardPlaceholder } from "@/components/dashboard/DashboardPlaceholder";
import { DASHBOARD_NAV } from "@/lib/dashboard/content";

export const metadata: Metadata = {
  title: "Interview prep",
  description: "Notes and upcoming sessions.",
};

export default function InterviewPage() {
  const item = DASHBOARD_NAV.find((entry) => entry.id === "interview") ?? DASHBOARD_NAV[0];
  return <DashboardPlaceholder item={item} />;
}
