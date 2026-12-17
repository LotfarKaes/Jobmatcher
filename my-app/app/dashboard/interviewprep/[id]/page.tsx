import { redirect } from "next/navigation";

/** Legacy deep link — interview Q&A now opens in a modal on /dashboard/interview. */
export default function InterviewPrepLegacyPage() {
  redirect("/dashboard/interview");
}