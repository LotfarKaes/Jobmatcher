import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to Jobmatcher with email or Google.",
};

export default function LoginPage() {
  return (
    <main className="flex min-w-0 flex-1 justify-center px-3 py-10 sm:px-4 sm:py-16">
      <Suspense fallback={<p className="text-center text-white/50">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}