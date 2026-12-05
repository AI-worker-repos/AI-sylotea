import { redirect } from "next/navigation";
import { getCurrentAdmin, isManager } from "@/modules/admin/auth";
import { listUsersByStore } from "@/modules/admin/repository";
import StaffCreateForm from "./StaffCreateForm";
import StaffActiveButton from "./StaffActiveButton";
import StaffOnlineGrantButton from "@/modules/admin/ui/StaffOnlineGrantButton";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !isManager(admin) || !admin.storeId) redirect("/admin");

  const users = await listUsersByStore(admin.storeId).catch(() => []);
  const staff = users.filter((u) => u.role === "staff");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">Staff</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {admin.storeName ?? "Your store"} · staff can sign in, and cannot see analytics.
        </p>
      </div>

      <section className="rounded-2xl border border-[#e8eee4] bg-white p-4 sm:p-6">
        <h2 className="mb-4 font-bold text-[var(--color-dark)]">Add staff</h2>
        <StaffCreateForm storeId={admin.storeId} />
      </section>

      <section className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr className="border-b border-[#e8eee4] text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
              <th className="px-4 py-3">Name</th>
              <th className="hidden px-4 py-3 sm:table-cell">Username</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Online orders</th>
              <th className="px-4 py-3 text-right"> </th>
            </tr>
          </thead>
          <tbody>
            {staff.map((u) => (
              <tr key={u.id} className="border-b border-[#e8eee4] last:border-0">
                <td className="px-4 py-3 font-semibold text-[var(--color-dark)]">{u.name}</td>
                <td className="hidden px-4 py-3 text-gray-600 sm:table-cell">{u.username}</td>
                <td className="px-4 py-3 text-gray-600">{u.is_active ? "Active" : "Inactive"}</td>
                <td className="px-4 py-3">
                  <StaffOnlineGrantButton
                    userId={u.id}
                    canManageOnlineOrders={u.can_manage_online_orders}
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <StaffActiveButton userId={u.id} isActive={u.is_active} />
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                  No staff yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
