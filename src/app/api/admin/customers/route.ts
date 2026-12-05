import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listCustomers } from "@/modules/customers/repository";

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user" || !can(auth.admin.role, "customers.read_all")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const rows = await listCustomers({ limit: 200 });
  return NextResponse.json({
    customers: rows.map((c) => ({
      id: c.id,
      phone: c.phone,
      email: c.email,
      name: c.name,
      isGuest: c.is_guest,
      orderCount: c.order_count,
      createdAt: c.created_at,
    })),
  });
}
