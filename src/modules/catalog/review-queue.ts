/**
 * Admin product review-queue indicator (Run 5 / update-plan §6).
 */
import { db } from "@/shared/db/client";
import { products } from "@/shared/db/schema";
import { asc, count, eq, inArray, sql } from "drizzle-orm";
import { humanAge } from "@/modules/analytics/date-range";

export type ReviewQueueSummary = {
  pendingFirstPublish: number;
  pendingEdits: number;
  totalPending: number;
  hiddenByEdit: number;
  oldestAgeSeconds: number | null;
  oldestAgeHuman: string | null;
};

export type ReviewQueueItem = {
  id: number;
  name: string;
  slug: string;
  publishState: "pending_publish" | "edit_pending";
  waitingSeconds: number;
  waitingHuman: string;
  updatedAt: Date;
};

export async function getReviewQueueSummary(): Promise<ReviewQueueSummary> {
  const [publishRow] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.publish_state, "pending_publish"));

  const [editRow] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.publish_state, "edit_pending"));

  const pendingFirstPublish = publishRow?.total ?? 0;
  const pendingEdits = editRow?.total ?? 0;

  const [oldest] = await db
    .select({
      updated_at: products.updated_at,
      age_seconds: sql<number>`timestampdiff(second, ${products.updated_at}, utc_timestamp())`,
    })
    .from(products)
    .where(
      inArray(products.publish_state, ["pending_publish", "edit_pending"]),
    )
    .orderBy(asc(products.updated_at))
    .limit(1);

  const oldestAgeSeconds =
    oldest != null ? Math.max(0, Number(oldest.age_seconds) || 0) : null;

  return {
    pendingFirstPublish,
    pendingEdits,
    totalPending: pendingFirstPublish + pendingEdits,
    hiddenByEdit: pendingEdits,
    oldestAgeSeconds,
    oldestAgeHuman:
      oldestAgeSeconds != null ? humanAge(oldestAgeSeconds) : null,
  };
}

export async function listReviewQueue(
  limit = 50,
): Promise<ReviewQueueItem[]> {
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      publish_state: products.publish_state,
      updated_at: products.updated_at,
      age_seconds: sql<number>`timestampdiff(second, ${products.updated_at}, utc_timestamp())`,
    })
    .from(products)
    .where(
      inArray(products.publish_state, ["pending_publish", "edit_pending"]),
    )
    .orderBy(asc(products.updated_at))
    .limit(limit);

  return rows.map((r) => {
    const waitingSeconds = Math.max(0, Number(r.age_seconds) || 0);
    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      publishState: r.publish_state as "pending_publish" | "edit_pending",
      waitingSeconds,
      waitingHuman: humanAge(waitingSeconds),
      updatedAt: r.updated_at,
    };
  });
}
