import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { listStores } from "@/modules/admin/repository";
import ManagersClient from "./ManagersClient";

export const dynamic = "force-dynamic";

export default async function ManagersPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin)) redirect("/admin");

  const stores = await listStores().catch(() => []);
  const unassigned = stores
    .filter((s) => !s.manager_user_id)
    .map((s) => ({ id: s.id, name: s.name, store_type: s.store_type }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">Managers</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Each manager owns one store. Customers never see the store name.
        </p>
      </div>

      <section className="rounded-2xl border border-[#e8eee4] bg-white p-4 sm:p-6">
        <h2 className="mb-4 font-bold text-[var(--color-dark)]">Create a manager</h2>
        <ManagersClient unassigned={unassigned} />
      </section>

      <section className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
        <table className="w-full min-w-[28rem] text-sm">
          <thead>
            <tr className="border-b border-[#e8eee4] text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
              <th className="px-4 py-3">Store</th>
              <th className="hidden px-4 py-3 sm:table-cell">Type</th>
              <th className="px-4 py-3">Manager</th>
              <th className="px-4 py-3 text-right"> </th>
            </tr>
          </thead>
          <tbody>
            {stores.map((s) => (
              <tr key={s.id} className="border-b border-[#e8eee4] last:border-0">
                <td className="px-4 py-3 font-semibold text-[var(--color-dark)]">{s.name}</td>
                <td className="hidden px-4 py-3 text-gray-600 sm:table-cell">{s.store_type}</td>
                <td className="px-4 py-3 text-gray-600">
                  {s.manager_name
                    ? `${s.manager_name} (${s.manager_username})${s.manager_active ? "" : " — inactive"}`
                    : "No manager yet"}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/managers/${s.id}`}
                    className="text-xs font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
                  >
                    Staff
                  </Link>
                </td>
              </tr>
            ))}
            {stores.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  No stores yet. Create a manager to open the first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
