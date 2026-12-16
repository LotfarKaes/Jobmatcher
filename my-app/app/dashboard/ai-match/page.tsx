import type { Metadata } from "next";
import { DashboardAiMatchView } from "@/components/dashboard/DashboardAiMatchView";

export const metadata: Metadata = {
  title: "AI match",
  description: "Roles ranked against your profile.",
};

export default function AiMatchPage() {
  return <DashboardAiMatchView />;
}
