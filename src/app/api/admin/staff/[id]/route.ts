import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireAdmin, isSuperAdmin, isManager } from "@/modules/admin/auth";
import { auditMetaFrom, writeAudit } from "@/modules/admin/audit";
import {
  getAdminUserById,
  setAdminUserActive,
  setStaffOnlineOrdersGrant,
} from "@/modules/admin/repository";

const patchSchema = z
  .object({
    is_active: z.boolean().optional(),
    can_manage_online_orders: z.boolean().optional(),
  })
  .refine(
    (v) => v.is_active !== undefined || v.can_manage_online_orders !== undefined,
    { message: "Provide is_active and/or can_manage_online_orders." },
  );

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }

  const { id: idStr } = await ctx.params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid user id." }, { status: 400 });
  }
  if (id === auth.admin.id) {
    return NextResponse.json({ error: "You cannot change your own account here." }, { status: 400 });
  }

  const target = await getAdminUserById(id);
  if (!target) return NextResponse.json({ error: "User not found." }, { status: 404 });

  const managerCan =
    isManager(auth.admin) &&
    target.role === "staff" &&
    target.store_id != null &&
    target.store_id === auth.admin.storeId;
  const adminCan = isSuperAdmin(auth.admin) && target.role !== "admin";
  if (!managerCan && !adminCan) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof patchSchema>;
  try {
    parsed = patchSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (parsed.is_active !== undefined) {
    const ok = await setAdminUserActive(id, parsed.is_active);
    if (!ok) return NextResponse.json({ error: "Could not update the user." }, { status: 409 });
    await writeAudit({
      actorId: auth.admin.id,
      actorRole: auth.admin.role,
      actorUsername: auth.admin.username,
      action: parsed.is_active ? "user.activate" : "user.deactivate",
      entityType: "admin_user",
      entityId: String(id),
      oldValues: { isActive: target.is_active },
      newValues: {
        isActive: parsed.is_active,
        username: target.username,
        role: target.role,
      },
      status: "success",
      meta: auditMetaFrom(request.headers),
    });
  }

  if (parsed.can_manage_online_orders !== undefined) {
    if (target.role !== "staff") {
      return NextResponse.json(
        { error: "Online order grant applies to staff only." },
        { status: 400 },
      );
    }
    const ok = await setStaffOnlineOrdersGrant(
      id,
      parsed.can_manage_online_orders,
    );
    if (!ok) {
      return NextResponse.json({ error: "Could not update the grant." }, { status: 409 });
    }
    await writeAudit({
      actorId: auth.admin.id,
      actorRole: auth.admin.role,
      actorUsername: auth.admin.username,
      action: "staff.online_orders_grant",
      entityType: "admin_user",
      entityId: String(id),
      oldValues: { canManageOnlineOrders: target.can_manage_online_orders },
      newValues: {
        canManageOnlineOrders: parsed.can_manage_online_orders,
        username: target.username,
      },
      status: "success",
      meta: auditMetaFrom(request.headers),
    });
  }

  return NextResponse.json({ ok: true });
}
