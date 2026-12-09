import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardApp } from "@/components/dashboard/DashboardApp";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  let user = null;

  // try {
  //   const supabase = await createClient();
  //   const { data } = await supabase.auth.getUser();
  //   user = data.user;
  // } catch {
  //   redirect("/login");
  // }

  // if (!user) {
  //   redirect("/login");
  // }

  // const userLabel =
  //   (user.user_metadata?.full_name as string | undefined)?.trim() ||
  //   user.email ||
  //   "Signed in";
const userLabel = "Marina";
  return (
    <main className="flex-1">
      <DashboardApp userLabel={userLabel}>{children}</DashboardApp>
    </main>
  );
}
