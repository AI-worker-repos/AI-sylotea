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
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/admin"
            className="flex min-w-0 items-center gap-2.5 font-bold text-[var(--color-dark)]"
            aria-label={`${site.name} Admin dashboard`}
          >
            <Image
              src="https://img.sylotea.com/uploads/main/2026/11/0805dc3efc218fa061341cf766df0cba.webp"
              alt={site.name}
              width={120}
              height={96}
              className="h-8 w-auto shrink-0"
              priority
            />
            <span className="truncate text-base">{roleLabel(admin.role)}</span>
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden text-xs text-gray-500 md:inline">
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
        {/* Full-width scrollable nav on all breakpoints — desktop used to clip tabs in the logo row */}
        <div className="mx-auto max-w-7xl">
          <AdminNav
            className="flex items-center gap-1 overflow-x-auto overscroll-x-contain px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:thin]"
            role={navRole}
            canManageOnlineOrders={admin.canManageOnlineOrders}
          />
        </div>
      </header>

      <main className="mx-auto min-w-0 max-w-7xl px-4 py-6">{children}</main>
    </>
  );
}
