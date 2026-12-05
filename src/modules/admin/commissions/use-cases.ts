/**
 * Commission agreement use cases (Run 2).
 * Append-only rate versions; accept supersedes prior accepted for that channel.
 */
import { z } from "zod";
import { db } from "@/shared/db/client";
import { commission_rate_versions } from "@/shared/db/schema";
import type { CommissionChannel, StoreType } from "@/shared/db/schema";
import { and, eq } from "drizzle-orm";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { getStoreById } from "@/modules/admin/repository";
import {
  getCommissionById,
  getOpenOffer,
  insertCommissionOffer,
  listCommissionsForStore,
} from "@/modules/admin/commissions/repository";
import { storeTypeAllowsChannel } from "@/modules/admin/commissions/channel-gate";

const rateBpsSchema = z
  .number()
  .int()
  .min(0, "Rate cannot be negative.")
  .max(10000, "Rate cannot exceed 100%.");

export type CommissionActor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
  storeId: number | null;
};

function fail(
  error: string,
  status: number,
): { ok: false; error: string; status: number } {
  return { ok: false, error, status };
}

export async function offerRate(
  input: {
    storeId: number;
    channel: CommissionChannel;
    rateBps: number;
    note?: string | null;
  },
  actor: CommissionActor,
  meta?: AuditMeta,
): Promise<{ ok: true; id: number } | { ok: false; error: string; status: number }> {
  if (!can(actor.role, "commissions.offer") || actor.role !== "admin") {
    await writeAudit({
      actorId: actor.id,
      actorRole: actor.role,
      actorUsername: actor.username,
      action: "commission.offer",
      entityType: "commission",
      entityId: String(input.storeId),
      status: "denied",
      meta,
    });
    return fail("Only an admin can offer commission rates.", 403);
  }

  const parsed = rateBpsSchema.safeParse(input.rateBps);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid rate.", 400);
  }

  const store = await getStoreById(input.storeId);
  if (!store) return fail("Store not found.", 404);
  if (!storeTypeAllowsChannel(store.store_type as StoreType, input.channel)) {
    return fail("That channel is not available for this store type.", 400);
  }

  const existingOffer = await getOpenOffer(input.storeId, input.channel);
  if (existingOffer) {
    await db
      .update(commission_rate_versions)
      .set({ status: "superseded", responded_at: new Date() })
      .where(eq(commission_rate_versions.id, existingOffer.id));
  }

  const id = await insertCommissionOffer({
    storeId: input.storeId,
    channel: input.channel,
    rateBps: parsed.data,
    offeredBy: actor.id,
    note: input.note ?? null,
  });

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "commission.offer",
    entityType: "commission",
    entityId: String(id),
    newValues: {
      storeId: input.storeId,
      channel: input.channel,
      rateBps: parsed.data,
    },
    status: "success",
    meta,
  });

  return { ok: true, id };
}

export async function acceptRate(
  id: number,
  actor: CommissionActor,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!can(actor.role, "commissions.respond")) {
    return fail("You cannot respond to commission offers.", 403);
  }

  const row = await getCommissionById(id);
  if (!row || row.status !== "offered") {
    return fail("Offer not found or no longer open.", 404);
  }
  if (actor.role === "manager" && actor.storeId !== row.store_id) {
    return fail("You can only accept offers for your own store.", 403);
  }

  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .update(commission_rate_versions)
      .set({ status: "superseded", responded_at: now })
      .where(
        and(
          eq(commission_rate_versions.store_id, row.store_id),
          eq(commission_rate_versions.channel, row.channel),
          eq(commission_rate_versions.status, "accepted"),
        ),
      );
    await tx
      .update(commission_rate_versions)
      .set({
        status: "accepted",
        responded_at: now,
        effective_from: now,
      })
      .where(eq(commission_rate_versions.id, id));
  });

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "commission.accept",
    entityType: "commission",
    entityId: String(id),
    newValues: {
      storeId: row.store_id,
      channel: row.channel,
      rateBps: row.rate_bps,
    },
    status: "success",
    meta,
  });

  return { ok: true };
}

export async function rejectRate(
  id: number,
  actor: CommissionActor,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!can(actor.role, "commissions.respond")) {
    return fail("You cannot respond to commission offers.", 403);
  }

  const row = await getCommissionById(id);
  if (!row || row.status !== "offered") {
    return fail("Offer not found or no longer open.", 404);
  }
  if (actor.role === "manager" && actor.storeId !== row.store_id) {
    return fail("You can only reject offers for your own store.", 403);
  }

  await db
    .update(commission_rate_versions)
    .set({ status: "rejected", responded_at: new Date() })
    .where(eq(commission_rate_versions.id, id));

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "commission.reject",
    entityType: "commission",
    entityId: String(id),
    newValues: {
      storeId: row.store_id,
      channel: row.channel,
      rateBps: row.rate_bps,
    },
    status: "success",
    meta,
  });

  return { ok: true };
}

/** Either side proposes a new rate (creates a fresh offered row). */
export async function proposeRateChange(
  input: {
    storeId: number;
    channel: CommissionChannel;
    rateBps: number;
    note?: string | null;
  },
  actor: CommissionActor,
  meta?: AuditMeta,
): Promise<{ ok: true; id: number } | { ok: false; error: string; status: number }> {
  if (actor.role === "admin") {
    return offerRate(input, actor, meta);
  }
  if (!can(actor.role, "commissions.respond") || actor.role !== "manager") {
    return fail("You cannot propose a rate change.", 403);
  }
  if (actor.storeId !== input.storeId) {
    return fail("You can only propose rates for your own store.", 403);
  }

  const parsed = rateBpsSchema.safeParse(input.rateBps);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Invalid rate.", 400);
  }

  const store = await getStoreById(input.storeId);
  if (!store) return fail("Store not found.", 404);
  if (!storeTypeAllowsChannel(store.store_type as StoreType, input.channel)) {
    return fail("That channel is not available for this store type.", 400);
  }

  const existingOffer = await getOpenOffer(input.storeId, input.channel);
  if (existingOffer) {
    await db
      .update(commission_rate_versions)
      .set({ status: "superseded", responded_at: new Date() })
      .where(eq(commission_rate_versions.id, existingOffer.id));
  }

  const id = await insertCommissionOffer({
    storeId: input.storeId,
    channel: input.channel,
    rateBps: parsed.data,
    offeredBy: actor.id,
    note: input.note ?? null,
  });

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "commission.propose",
    entityType: "commission",
    entityId: String(id),
    newValues: {
      storeId: input.storeId,
      channel: input.channel,
      rateBps: parsed.data,
    },
    status: "success",
    meta,
  });

  return { ok: true, id };
}

export async function listStoreCommissions(storeId: number, actor: CommissionActor) {
  if (actor.role === "manager" && actor.storeId !== storeId) {
    return fail("You can only view your own store agreements.", 403);
  }
  if (actor.role === "staff") {
    return fail("Staff cannot view commission agreements.", 403);
  }
  if (actor.role !== "admin" && actor.role !== "manager") {
    return fail("Not allowed.", 403);
  }
  const rows = await listCommissionsForStore(storeId);
  return { ok: true as const, rows };
}
