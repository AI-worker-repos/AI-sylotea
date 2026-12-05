import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/modules/customers/auth";
import { LoginForm } from "@/modules/customers/ui/AuthForms";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function AccountLoginPage() {
  const customer = await getCurrentCustomer();
  if (customer) redirect("/account/orders");

  return (
    <div>
      <h2 className="mb-4 text-center text-lg font-bold text-[var(--color-dark)]">
        Sign in
      </h2>
      <LoginForm />
    </div>
  );
}
