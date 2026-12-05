import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import {
  getReviewQueueSummary,
  listReviewQueue,
} from "@/modules/catalog/review-queue";

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user" || !can(auth.admin.role, "products.approve")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const [summary, items] = await Promise.all([
    getReviewQueueSummary(),
    listReviewQueue(50),
  ]);

  return NextResponse.json({ summary, items });
}
