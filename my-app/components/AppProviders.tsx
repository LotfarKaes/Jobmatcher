"use client";

import type { ReactNode } from "react";
import { DashboardSidebarProvider } from "./dashboard/DashboardSidebarContext";

export function AppProviders({ children }: { children: ReactNode }) {
  return <DashboardSidebarProvider>{children}</DashboardSidebarProvider>;
}