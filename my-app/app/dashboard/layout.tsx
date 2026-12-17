import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardApp } from "@/components/dashboard/DashboardApp";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      redirect("/login");
    }
  } catch {
    redirect("/login");
  }

  return (
    <main className="flex-1">
      <DashboardApp>{children}</DashboardApp>
    </main>
  );
}