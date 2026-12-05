/**
 * Central admin auth guard for Node (API routes + RSC).
 * Edge proxy only verifies the cookie HMAC; this module re-checks the DB user.
 */

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  COOKIE_NAME,
  BOOTSTRAP_ROLE,
  parseSessionValue,
  type SessionRole,
} from "@/modules/admin/session";
import { adminSessionSecret } from "@/shared/config/env.server";
import {
  getAdminUserWithStore,
  hasActiveSuperAdmin,
} from "@/modules/admin/repository";
import type { AdminRole, AdminUser, StoreType } from "@/shared/db/schema";

export type AuthedAdmin =
  | {
      kind: "user";
      id: number;
      name: string;
      username: string;
      role: AdminRole;
      isActive: boolean;
      storeId: number | null;
      storeName: string | null;
      storeType: StoreType | null;
      canManageOnlineOrders: boolean;
    }
  | {
      kind: "bootstrap";
      id: 0;
      name: "Owner";
      username: "owner";
      role: typeof BOOTSTRAP_ROLE;
      isActive: true;
      storeId: null;
      storeName: null;
      storeType: null;
      canManageOnlineOrders: false;
    };

export function isSuperAdmin(admin: AuthedAdmin): boolean {
  return admin.kind === "user" && admin.role === "admin";
}

export function isManager(admin: AuthedAdmin): boolean {
  return admin.kind === "user" && admin.role === "manager";
}

export function isStaff(admin: AuthedAdmin): boolean {
  return admin.kind === "user" && admin.role === "staff";
}

export function roleLabel(role: AuthedAdmin["role"]): string {
  if (role === "admin") return "Admin";
  if (role === "manager") return "Manager";
  if (role === "staff") return "Staff";
  return "Setup";
}

export function canWriteCatalogDirectly(admin: AuthedAdmin): boolean {
  return isSuperAdmin(admin);
}

export function canManageTeam(admin: AuthedAdmin): boolean {
  return isSuperAdmin(admin);
}

export function canMarkPaid(admin: AuthedAdmin): boolean {
  return isSuperAdmin(admin);
}

/** Resolve the current admin from the session cookie + DB. */
export async function getCurrentAdmin(): Promise<AuthedAdmin | null> {
  const secret = adminSessionSecret();
  if (!secret) return null;

  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) return null;

  const session = await parseSessionValue(value, secret);
  if (!session) return null;

  if (session.role === BOOTSTRAP_ROLE) {
    // Bootstrap is only valid while no Super Admin exists yet
    const hasOwner = await hasActiveSuperAdmin().catch(() => true);
    if (hasOwner) return null;
    return {
      kind: "bootstrap",
      id: 0,
      name: "Owner",
      username: "owner",
      role: BOOTSTRAP_ROLE,
      isActive: true,
      storeId: null,
      storeName: null,
      storeType: null,
      canManageOnlineOrders: false,
    };
  }

  const user = await getAdminUserWithStore(session.userId).catch(() => null);
  if (!user || !user.is_active) return null;
  if (user.role !== session.role) return null;

  return {
    kind: "user",
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    isActive: user.is_active,
    storeId: user.store_id,
    storeName: user.store_name,
    storeType: user.store_type,
    canManageOnlineOrders: Boolean(user.can_manage_online_orders),
  };
}

/** Require any valid admin session. Returns null + 401 response helpers via requireAdmin. */
export async function requireAdmin(): Promise<
  { admin: AuthedAdmin; error?: undefined } | { admin?: undefined; error: NextResponse }
> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      error: NextResponse.json({ error: "Unauthorised." }, { status: 401 }),
    };
  }
  return { admin };
}

/** Require Super Admin (not bootstrap, not staff). */
export async function requireSuperAdmin(): Promise<
  { admin: AuthedAdmin; error?: undefined } | { admin?: undefined; error: NextResponse }
> {
  const result = await requireAdmin();
  if (result.error) return result;
  if (!isSuperAdmin(result.admin)) {
    return {
      error: NextResponse.json(
        { error: "This action requires Admin access." },
        { status: 403 },
      ),
    };
  }
  return result;
}

/** Cookie options shared by login / bootstrap / password change. */
export function adminCookieOptions(maxAgeSeconds = 8 * 60 * 60) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    maxAge: maxAgeSeconds,
    path: "/",
  };
}

export function toPublicAdmin(user: AdminUser) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role as AdminRole,
    is_active: user.is_active,
    store_id: user.store_id,
    created_at: user.created_at,
  };
}

export type { SessionRole };
