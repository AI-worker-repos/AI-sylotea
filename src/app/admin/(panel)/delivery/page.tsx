import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin, isManager, isSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listStoreDeliveryRates } from "@/modules/orders/delivery-rates";
import { DELIVERY_ZONES } from "@/shared/db/schema";
import DeliveryRatesForm from "@/modules/orders/ui/DeliveryRatesForm";
import { deliveryZones } from "@/shared/config/delivery";

export const metadata: Metadata = { title: "Delivery charges" };
export const dynamic = "force-dynamic";

export default async function DeliveryRatesPage() {
  const admin = await getCurrentAdmin();
  if (!admin || admin.kind !== "user") redirect("/admin/login");
  if (!can(admin.role, "delivery.manage_own")) redirect("/admin");

  // Managers edit own store; admin uses managers detail for any store.
  if (isSuperAdmin(admin)) {
    redirect("/admin/managers");
  }
  if (!isManager(admin) || !admin.storeId) redirect("/admin");

  const rows = await listStoreDeliveryRates(admin.storeId).catch(() => []);
  const initialRates = DELIVERY_ZONES.map((zone) => {
    const row = rows.find((r) => r.zone === zone);
    return {
      zone,
      chargeBdt: row?.charge_bdt ?? deliveryZones[zone].charge,
      freeDeliveryThresholdBdt: row?.free_delivery_threshold_bdt ?? 0,
    };
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">
          Delivery charges
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Set zone prices for your store. Online checkout uses these when your
          products are in the cart.
        </p>
      </div>
      <DeliveryRatesForm storeId={admin.storeId} initialRates={initialRates} />
    </div>
  );
}
