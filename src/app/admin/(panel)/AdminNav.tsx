"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_LINKS = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/offline", label: "Offline" },
  { href: "/admin/returns", label: "Returns" },
  { href: "/admin/settlements", label: "Settlements" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/stock", label: "Stock" },
  { href: "/admin/audit", label: "Audit" },
  { href: "/admin/managers", label: "Managers" },
] as const;

const MANAGER_LINKS = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/offline", label: "Offline" },
  { href: "/admin/returns", label: "Returns" },
  { href: "/admin/delivery", label: "Delivery" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/commissions", label: "Commissions" },
  { href: "/admin/stock", label: "Stock" },
  { href: "/admin/staff", label: "Staff" },
] as const;

const STAFF_LINKS = [
  { href: "/admin", label: "Home", exact: true },
  { href: "/admin/offline", label: "Offline" },
  { href: "/admin/stock", label: "Stock" },
] as const;

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminNav({
  className = "",
  role = "staff",
  canManageOnlineOrders = false,
}: {
  className?: string;
  role?: "admin" | "manager" | "staff";
  canManageOnlineOrders?: boolean;
}) {
  const pathname = usePathname();
  let links: readonly { href: string; label: string; exact?: boolean }[] =
    role === "admin" ? ADMIN_LINKS : role === "manager" ? MANAGER_LINKS : STAFF_LINKS;
  if (role === "staff" && canManageOnlineOrders) {
    links = [
      { href: "/admin", label: "Home", exact: true },
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/offline", label: "Offline" },
      { href: "/admin/stock", label: "Stock" },
    ];
  }

  return (
    <nav className={className} aria-label="Admin sections">
      {links.map((link) => {
        const active = isActive(
          pathname,
          link.href,
          "exact" in link ? link.exact : false,
        );
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
              active
                ? "bg-[var(--color-light)] text-[var(--color-primary)]"
                : "text-gray-600 hover:bg-[var(--color-light)] hover:text-[var(--color-dark)]"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
