import type { Metadata } from "next";
import { DashboardJobSearchView } from "@/components/dashboard/DashboardJobSearchView";

export const metadata: Metadata = {
  title: "Job search",
  description: "Search live job ads from Platsbanken.",
};

export default function JobSearchPage() {
  return <DashboardJobSearchView />;
}
