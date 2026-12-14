import type { Metadata } from "next";
import { DashboardPlaceholder } from "@/components/dashboard/DashboardPlaceholder";
import { DASHBOARD_NAV } from "@/lib/dashboard/content";

export const metadata: Metadata = {
  title: "Settings",
  description: "Account preferences.",
};

export default function SettingsPage() {
  const item = DASHBOARD_NAV.find((entry) => entry.id === "settings") ?? DASHBOARD_NAV[0];
  return <DashboardPlaceholder item={item} />;
}