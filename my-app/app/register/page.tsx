import type { Metadata } from "next";
import { RegisterForm } from "@/components/RegisterForm";

export const metadata: Metadata = {
  title: "Register",
  description: "Create your Jobmatcher account with email or Google.",
};

export default function RegisterPage() {
  return (
    <main className="flex min-w-0 flex-1 justify-center px-3 py-10 sm:px-4 sm:py-16">
      <RegisterForm />
    </main>
  );
}