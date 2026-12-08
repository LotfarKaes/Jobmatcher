import type { Metadata } from "next";
import { DashboardCvOverview } from "@/components/dashboard/DashboardCvOverview";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "My CV",
  description: "Upload a resume and see your matches and saved jobs.",
};

export default async function CvPage() {
  let label = "there";

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    const fullName = (data.user?.user_metadata?.full_name as string | undefined)?.trim();
    const email = data.user?.email?.trim();
    const source = fullName || email || "";
    if (source.includes("@")) label = source.split("@")[0] || "there";
    else if (source) label = source.split(/\s+/)[0] || "there";
  } catch {
    label = "there";
  }

  return <DashboardCvOverview firstName={label} />;
}
