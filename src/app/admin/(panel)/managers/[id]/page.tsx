import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { getStoreById, listUsersByStore } from "@/modules/admin/repository";
import StaffCreateForm from "../../staff/StaffCreateForm";
import StaffActiveButton from "../../staff/StaffActiveButton";
import StaffOnlineGrantButton from "@/modules/admin/ui/StaffOnlineGrantButton";
import CommissionPanel from "@/modules/admin/ui/CommissionPanel";
import { listStoreDeliveryRates } from "@/modules/orders/delivery-rates";
import DeliveryRatesForm from "@/modules/orders/ui/DeliveryRatesForm";
import { DELIVERY_ZONES } from "@/shared/db/schema";
import { deliveryZones } from "@/shared/config/delivery";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ManagerStorePage({ params }: Props) {
  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin)) redirect("/admin");

  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const store = await getStoreById(id).catch(() => null);
  if (!store) notFound();
  const [users, rateRows] = await Promise.all([
    listUsersByStore(store.id).catch(() => []),
    listStoreDeliveryRates(store.id).catch(() => []),
  ]);
  const staff = users.filter((u) => u.role === "staff");
  const initialRates = DELIVERY_ZONES.map((zone) => {
    const row = rateRows.find((r) => r.zone === zone);
    return {
      zone,
      chargeBdt: row?.charge_bdt ?? deliveryZones[zone].charge,
      freeDeliveryThresholdBdt: row?.free_delivery_threshold_bdt ?? 0,
    };
  });

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/managers"
          className="text-sm text-gray-400 hover:text-[var(--color-primary)]"
        >
          ← Managers
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-dark)]">{store.name}</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {store.store_type === "both" ? "Online + Offline" : store.store_type}
          {store.manager_user_id ? "" : " · no manager assigned"}
        </p>
      </div>

      <CommissionPanel storeId={store.id} storeType={store.store_type} mode="admin" />

      <section className="space-y-3">
        <h2 className="font-bold text-[var(--color-dark)]">Delivery rates</h2>
        <DeliveryRatesForm storeId={store.id} initialRates={initialRates} />
      </section>

      <section className="rounded-2xl border border-[#e8eee4] bg-white p-4 sm:p-6">
        <h2 className="mb-4 font-bold text-[var(--color-dark)]">Add staff</h2>
        <StaffCreateForm storeId={store.id} />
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
                  No staff for this store yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
