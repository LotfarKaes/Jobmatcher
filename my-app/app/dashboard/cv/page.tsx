import type { Metadata } from "next";
import { DashboardPlaceholder } from "@/components/dashboard/DashboardPlaceholder";
import { DASHBOARD_NAV } from "@/lib/dashboard/content";

export const metadata: Metadata = {
  title: "My CV",
  description: "Profiles and uploads.",
};

export default function CvPage() {
  const item = DASHBOARD_NAV.find((entry) => entry.id === "cv") ?? DASHBOARD_NAV[0];
  return <DashboardPlaceholder item={item} />;
}
