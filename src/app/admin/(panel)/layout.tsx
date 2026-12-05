import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@/shared/config/site";
import { getCurrentAdmin, roleLabel } from "@/modules/admin/auth";
import AdminLogoutButton from "./AdminLogoutButton";
import AdminNav from "./AdminNav";
import ChangePasswordButton from "@/modules/admin/ui/ChangePasswordButton";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (admin.kind === "bootstrap") redirect("/admin/setup");

  const navRole =
    admin.role === "admin" || admin.role === "manager" || admin.role === "staff"
      ? admin.role
      : "staff";

  return (
    <>
      <header className="border-b border-[#e8eee4] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <Link
              href="/admin"
              className="flex items-center gap-2.5 font-bold text-[var(--color-dark)]"
              aria-label={`${site.name} Admin dashboard`}
            >
              <Image
                src="https://img.sylotea.com/uploads/main/2026/11/0805dc3efc218fa061341cf766df0cba.webp"
                alt={site.name}
                width={120}
                height={96}
                className="h-8 w-auto"
                priority
              />
              <span className="text-base">{roleLabel(admin.role)}</span>
            </Link>
            <AdminNav
              className="hidden items-center gap-1 sm:flex"
              role={navRole}
              canManageOnlineOrders={admin.canManageOnlineOrders}
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-gray-500 sm:inline">
              {admin.name}
              <span className="ml-1 text-gray-400">
                ({roleLabel(admin.role)})
              </span>
            </span>
            <ChangePasswordButton />
            <Link
              href="/"
              target="_blank"
              className="hidden text-xs text-gray-400 hover:text-[var(--color-primary)] sm:block"
            >
              View site ↗
            </Link>
            <AdminLogoutButton />
          </div>
        </div>
        <AdminNav
          className="flex items-center gap-1 overflow-x-auto px-4 pb-2 sm:hidden"
          role={navRole}
          canManageOnlineOrders={admin.canManageOnlineOrders}
        />
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </>
  );
}
