import type { Metadata } from "next";
import { DashboardInterviewPrepView } from "@/components/dashboard/DashboardInterviewPrepView";

export const metadata: Metadata = {
  title: "Interview prep",
  description: "Notes and upcoming sessions.",
};

export default function InterviewPage() {
  return <DashboardInterviewPrepView />;
}
