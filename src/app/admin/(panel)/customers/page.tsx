import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listCustomers } from "@/modules/customers/repository";
import { formatDateTimeBd } from "@/shared/lib/datetime";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin) || !can(admin.role, "customers.read_all")) {
    redirect("/admin");
  }

  const rows = await listCustomers({ limit: 200 });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">Customers</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Guest and registered buyers keyed by phone · {rows.length} shown
        </p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#e8eee4] bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Phone</th>
              <th className="px-4 py-3 text-left hidden sm:table-cell">Email</th>
              <th className="hidden px-4 py-3 text-left md:table-cell">Type</th>
              <th className="px-4 py-3 text-right">Orders</th>
              <th className="px-4 py-3 text-left hidden lg:table-cell">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8eee4]">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="max-w-[8rem] truncate px-4 py-3 font-semibold text-[var(--color-dark)] sm:max-w-none">
                  {c.name}
                </td>
                <td className="px-4 py-3 font-mono text-gray-600">{c.phone}</td>
                <td className="px-4 py-3 text-gray-500 hidden sm:table-cell">
                  {c.email ?? "—"}
                </td>
                <td className="hidden px-4 py-3 text-gray-600 md:table-cell">
                  {c.is_guest ? "Guest" : "Registered"}
                </td>
                <td className="px-4 py-3 text-right">{c.order_count}</td>
                <td className="px-4 py-3 text-xs text-gray-400 hidden lg:table-cell">
                  {formatDateTimeBd(c.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
