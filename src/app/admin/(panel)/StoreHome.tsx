import Link from "next/link";
import type { AuthedAdmin } from "@/modules/admin/auth";
import { isManager } from "@/modules/admin/auth";

export default function StoreHome({ admin }: { admin: AuthedAdmin }) {
  const store = admin.storeName ?? "your store";
  const type =
    admin.storeType === "both"
      ? "Online + Offline"
      : admin.storeType === "online"
        ? "Online"
        : admin.storeType === "offline"
          ? "Offline"
          : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">{store}</h1>
        <p className="mt-1 text-sm text-gray-500">
          Signed in as {admin.name}
          {type ? ` · ${type}` : ""}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {isManager(admin) && (
          <>
            <Link
              href="/admin/products"
              className="rounded-2xl border border-[#e8eee4] bg-white p-5 hover:border-[var(--color-primary)]"
            >
              <p className="font-bold text-[var(--color-dark)]">Products</p>
              <p className="mt-1 text-sm text-gray-500">Read-only list for this store.</p>
            </Link>
            <Link
              href="/admin/staff"
              className="rounded-2xl border border-[#e8eee4] bg-white p-5 hover:border-[var(--color-primary)]"
            >
              <p className="font-bold text-[var(--color-dark)]">Staff</p>
              <p className="mt-1 text-sm text-gray-500">Create sign-ins for this store.</p>
            </Link>
          </>
        )}
        {!isManager(admin) && (
          <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:col-span-2">
            <p className="font-bold text-[var(--color-dark)]">Nothing to do here yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Counter sales and stock requests open in a later update. Analytics stay with the manager.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
