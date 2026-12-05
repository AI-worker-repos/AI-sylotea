import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/modules/customers/auth";
import { RegisterForm } from "@/modules/customers/ui/AuthForms";

export const metadata: Metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default async function AccountRegisterPage() {
  const customer = await getCurrentCustomer();
  if (customer) redirect("/account/orders");

  return (
    <div>
      <h2 className="mb-4 text-center text-lg font-bold text-[var(--color-dark)]">
        Create account
      </h2>
      <p className="mb-6 text-center text-sm text-gray-500">
        Use the same mobile number you use at checkout so past guest orders stay with you.
      </p>
      <RegisterForm />
    </div>
  );
}
