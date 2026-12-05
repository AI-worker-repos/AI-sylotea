import type { Metadata } from "next";
import AdminCreditFooter from "@/modules/admin/ui/AdminCreditFooter";

/**
 * Shared admin shell — metadata + credit footer.
 * Auth + panel nav live in (panel)/layout.tsx so /admin/login is not wrapped
 * by the auth redirect (that caused ERR_TOO_MANY_REDIRECTS).
 */
export const metadata: Metadata = {
  title: { template: "%s | SyloTea Admin", default: "SyloTea Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <div className="flex-1">{children}</div>
      <AdminCreditFooter />
    </div>
  );
}
