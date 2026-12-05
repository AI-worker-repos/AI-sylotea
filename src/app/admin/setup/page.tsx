import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import {
  createSessionValue,
  COOKIE_NAME,
  BOOTSTRAP_ROLE,
  parseSessionValue,
} from "@/modules/admin/session";
import { adminSessionSecret } from "@/shared/config/env.server";
import {
  hasActiveSuperAdmin,
  createAdminUser,
  getAdminUserByUsername,
} from "@/modules/admin/repository";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/modules/admin/password";
import { adminCookieOptions } from "@/modules/admin/auth";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Set up Admin | SyloTea",
  robots: { index: false, follow: false },
};

async function requireBootstrap() {
  const secret = adminSessionSecret();
  if (!secret) redirect("/admin/login?error=config");

  const hasOwner = await hasActiveSuperAdmin().catch(() => false);
  if (hasOwner) redirect("/admin");

  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) redirect("/admin/login");

  const session = await parseSessionValue(value, secret);
  if (!session || session.role !== BOOTSTRAP_ROLE) {
    redirect("/admin/login");
  }
}

async function setupAction(formData: FormData) {
  "use server";

  await requireBootstrap();

  const secret = adminSessionSecret();
  if (!secret) redirect("/admin/login?error=config");
  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (name.length < 2 || name.length > 100) {
    redirect("/admin/setup?error=name");
  }
  if (!/^[a-z0-9._-]{3,50}$/.test(username)) {
    redirect("/admin/setup?error=username");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    redirect("/admin/setup?error=password");
  }
  if (password !== confirm) {
    redirect("/admin/setup?error=confirm");
  }

  const existing = await getAdminUserByUsername(username).catch(() => null);
  if (existing) {
    redirect("/admin/setup?error=taken");
  }

  // Race-safe: another setup could have completed
  if (await hasActiveSuperAdmin()) {
    redirect("/admin");
  }

  const passwordHash = await hashPassword(password);
  const userId = await createAdminUser({
    name,
    username,
    passwordHash,
    role: "admin",
    storeId: null,
    createdBy: null,
  });

  const sessionValue = await createSessionValue(secret, userId, "admin");
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sessionValue, adminCookieOptions());

  redirect("/admin?setup=1");
}

interface Props {
  searchParams: Promise<{ error?: string }>;
}

export default async function AdminSetupPage({ searchParams }: Props) {
  await requireBootstrap();
  const params = await searchParams;

  const errorMessages: Record<string, string> = {
    name: "Enter a name between 2 and 100 characters.",
    username:
      "Username must be 3–50 characters: lowercase letters, numbers, dots, underscores, or hyphens.",
    password: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    confirm: "Passwords do not match.",
    taken: "That username is already taken.",
  };
  const errorMsg = params.error ? errorMessages[params.error] : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-light)] px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-xl font-bold text-[var(--color-dark)]">
            Create your Admin account
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            This replaces the shared admin password. After this, you will sign in
            with your username. You can then add Staff accounts from Team.
          </p>
        </div>

        <form
          action={setupAction}
          className="rounded-2xl border border-[#e8eee4] bg-white p-6 shadow-sm"
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]"
              >
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>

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
                autoCapitalize="none"
                autoComplete="username"
                pattern="[a-z0-9._\-]{3,50}"
                className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="confirm"
                className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]"
              >
                Confirm password
              </label>
              <input
                id="confirm"
                name="confirm"
                type="password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMsg}
              </p>
            )}

            <button type="submit" className="btn-pill-primary w-full">
              Create Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
