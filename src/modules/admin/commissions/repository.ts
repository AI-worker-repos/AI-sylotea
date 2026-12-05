import { db } from "@/shared/db/client";
import { commission_rate_versions } from "@/shared/db/schema";
import type {
  CommissionChannel,
  CommissionRateVersion,
  CommissionStatus,
} from "@/shared/db/schema";
import { and, asc, desc, eq } from "drizzle-orm";

export async function listCommissionsForStore(
  storeId: number,
): Promise<CommissionRateVersion[]> {
  return db
    .select()
    .from(commission_rate_versions)
    .where(eq(commission_rate_versions.store_id, storeId))
    .orderBy(desc(commission_rate_versions.offered_at), desc(commission_rate_versions.id));
}

export async function getCommissionById(
  id: number,
): Promise<CommissionRateVersion | null> {
  const [row] = await db
    .select()
    .from(commission_rate_versions)
    .where(eq(commission_rate_versions.id, id))
    .limit(1);
  return row ?? null;
}

export async function getAcceptedCommission(
  storeId: number,
  channel: CommissionChannel,
): Promise<CommissionRateVersion | null> {
  const [row] = await db
    .select()
    .from(commission_rate_versions)
    .where(
      and(
        eq(commission_rate_versions.store_id, storeId),
        eq(commission_rate_versions.channel, channel),
        eq(commission_rate_versions.status, "accepted"),
      ),
    )
    .orderBy(desc(commission_rate_versions.effective_from), desc(commission_rate_versions.id))
    .limit(1);
  return row ?? null;
}

export async function getOpenOffer(
  storeId: number,
  channel: CommissionChannel,
): Promise<CommissionRateVersion | null> {
  const [row] = await db
    .select()
    .from(commission_rate_versions)
    .where(
      and(
        eq(commission_rate_versions.store_id, storeId),
        eq(commission_rate_versions.channel, channel),
        eq(commission_rate_versions.status, "offered"),
      ),
    )
    .orderBy(desc(commission_rate_versions.offered_at))
    .limit(1);
  return row ?? null;
}

export async function insertCommissionOffer(input: {
  storeId: number;
  channel: CommissionChannel;
  rateBps: number;
  offeredBy: number;
  note?: string | null;
}): Promise<number> {
  const [result] = await db.insert(commission_rate_versions).values({
    store_id: input.storeId,
    channel: input.channel,
    rate_bps: input.rateBps,
    offered_by: input.offeredBy,
    status: "offered",
    note: input.note ?? null,
  });
  return (result as { insertId: number }).insertId;
}

export async function updateCommissionStatus(
  id: number,
  status: CommissionStatus,
  extra?: {
    respondedAt?: Date | null;
    effectiveFrom?: Date | null;
  },
): Promise<boolean> {
  const [result] = await db
    .update(commission_rate_versions)
    .set({
      status,
      responded_at: extra?.respondedAt ?? undefined,
      effective_from: extra?.effectiveFrom ?? undefined,
    })
    .where(eq(commission_rate_versions.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export async function listAcceptedAscending(
  storeId: number,
  channel: CommissionChannel,
): Promise<CommissionRateVersion[]> {
  return db
    .select()
    .from(commission_rate_versions)
    .where(
      and(
        eq(commission_rate_versions.store_id, storeId),
        eq(commission_rate_versions.channel, channel),
        eq(commission_rate_versions.status, "accepted"),
      ),
    )
    .orderBy(asc(commission_rate_versions.id));
}
