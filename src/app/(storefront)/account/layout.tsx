import Link from "next/link";
import { getCurrentCustomer } from "@/modules/customers/auth";
import { LogoutButton } from "@/modules/customers/ui/AuthForms";

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const customer = await getCurrentCustomer();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-merienda)] text-2xl text-[var(--color-primary)]">
            SyloTea
          </p>
          <h1 className="text-xl font-bold text-[var(--color-dark)]">My account</h1>
          {customer && (
            <p className="mt-0.5 text-sm text-gray-500">
              {customer.name} · {customer.phone}
            </p>
          )}
        </div>
        {customer && (
          <div className="flex items-center gap-4 text-sm">
            <Link href="/account/orders" className="font-semibold text-[var(--color-dark)] hover:text-[var(--color-primary)]">
              Orders
            </Link>
            <Link href="/account/returns" className="font-semibold text-[var(--color-dark)] hover:text-[var(--color-primary)]">
              Returns
            </Link>
            <LogoutButton />
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
