import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import {
  createSessionValue,
  createBootstrapSessionValue,
  COOKIE_NAME,
} from "@/modules/admin/session";
import { adminPassword, adminSessionSecret } from "@/shared/config/env.server";
import {
  hasActiveSuperAdmin,
  getAdminUserByUsername,
} from "@/shared/db/queries";
import { verifyPassword } from "@/modules/admin/password";
import { adminCookieOptions } from "@/modules/admin/auth";
import type { Metadata } from "next";
import crypto from "node:crypto";

export const metadata: Metadata = {
  title: "Admin Login | SyloTea",
  robots: { index: false, follow: false },
};

/* ─── Rate limit (login attempts) ─────────────────────────────────── */
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
const rateMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > RATE_MAX;
}

/** Only allow relative /admin paths — never open redirects. */
function safeNextPath(raw: FormDataEntryValue | null): string {
  if (typeof raw !== "string") return "/admin";
  const next = raw.trim();
  if (!next.startsWith("/admin")) return "/admin";
  if (next.startsWith("//") || next.includes("://")) return "/admin";
  return next;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return h.get("x-real-ip") ?? "unknown";
}

async function loginAction(formData: FormData) {
  "use server";

  const secret = adminSessionSecret;
  const nextPath = safeNextPath(formData.get("next"));
  if (!secret) {
    redirect("/admin/login?error=config");
  }

  const ip = await clientIp();
  if (isRateLimited(ip)) {
    redirect("/admin/login?error=rate");
  }

  const hasOwner = await hasActiveSuperAdmin().catch(() => false);

  if (!hasOwner) {
    // Bootstrap: shared ADMIN_PASSWORD until first Super Admin is created
    const submitted = formData.get("password");
    if (typeof submitted !== "string") return;

    const storedPassword = adminPassword;
    if (!storedPassword) {
      redirect("/admin/login?error=config");
    }

    const submittedBuf = Buffer.from(submitted);
    const storedBuf = Buffer.from(storedPassword);
    const match =
      submittedBuf.length === storedBuf.length &&
      crypto.timingSafeEqual(submittedBuf, storedBuf);

    if (!match) {
      const q = new URLSearchParams({ error: "1" });
      if (nextPath !== "/admin") q.set("next", nextPath);
      redirect(`/admin/login?${q.toString()}`);
    }

    const sessionValue = await createBootstrapSessionValue(secret);
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, sessionValue, adminCookieOptions());
    redirect("/admin/setup");
  }

  // Normal username + password login
  const usernameRaw = formData.get("username");
  const passwordRaw = formData.get("password");
  if (typeof usernameRaw !== "string" || typeof passwordRaw !== "string") {
    redirect("/admin/login?error=1");
  }

  const username = usernameRaw.trim().toLowerCase();
  const user = await getAdminUserByUsername(username).catch(() => null);

  if (!user || !user.is_active) {
    const q = new URLSearchParams({ error: "1" });
    if (nextPath !== "/admin") q.set("next", nextPath);
    redirect(`/admin/login?${q.toString()}`);
  }

  const ok = await verifyPassword(passwordRaw, user.password_hash);
  if (!ok) {
    const q = new URLSearchParams({ error: "1" });
    if (nextPath !== "/admin") q.set("next", nextPath);
    redirect(`/admin/login?${q.toString()}`);
  }

  const sessionValue = await createSessionValue(secret, user.id, user.role);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sessionValue, adminCookieOptions());
  redirect(nextPath);
}

interface Props {
  searchParams: Promise<{ error?: string; next?: string }>;
}

export default async function AdminLoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const hasError = params.error === "1";
  const configError = params.error === "config";
  const rateError = params.error === "rate";
  const nextPath =
    typeof params.next === "string" &&
    params.next.startsWith("/admin") &&
    !params.next.includes("://")
      ? params.next
      : "/admin";

  const hasOwner = await hasActiveSuperAdmin().catch(() => false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-light)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-primary)]">
            <svg
              className="h-6 w-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-[var(--color-dark)]">SyloTea Admin</h1>
          <p className="mt-1 text-sm text-gray-500">
            {hasOwner
              ? "Sign in with your username and password"
              : "Sign in to set up your Admin account"}
          </p>
        </div>

        <form
          action={loginAction}
          className="rounded-2xl border border-[#e8eee4] bg-white p-6 shadow-sm"
        >
          {nextPath !== "/admin" && (
            <input type="hidden" name="next" value={nextPath} />
          )}
          <div className="space-y-4">
            {hasOwner && (
              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]"
                >
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]"
              >
                {hasOwner ? "Password" : "Admin Password"}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>

            {hasError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Incorrect credentials. Please try again.
              </p>
            )}

            {configError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Admin login is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET.
              </p>
            )}

            {rateError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Too many attempts. Please wait a minute and try again.
              </p>
            )}

            <button type="submit" className="btn-pill-primary w-full">
              Sign In
            </button>
          </div>
        </form>

        <p className="mt-4 text-center text-xs text-gray-400">
          This area is restricted to authorised staff only.
        </p>
      </div>
    </div>
  );
}
