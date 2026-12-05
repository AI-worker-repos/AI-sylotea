import { redirect } from "next/navigation";
import { getCurrentAdmin, isManager, isSuperAdmin } from "@/modules/admin/auth";
import CommissionPanel from "@/modules/admin/ui/CommissionPanel";

export const dynamic = "force-dynamic";

export default async function CommissionsPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (isSuperAdmin(admin)) redirect("/admin/managers");
  if (!isManager(admin) || !admin.storeId || !admin.storeType) {
    redirect("/admin");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">Commissions</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Accept or propose commission rates for {admin.storeName ?? "your store"}.
        </p>
      </div>
      <CommissionPanel
        storeId={admin.storeId}
        storeType={admin.storeType}
        mode="manager"
      />
    </div>
  );
}
