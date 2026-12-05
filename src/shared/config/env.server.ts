/**
 * Server-only runtime environment variables.
 *
 * IMPORTANT: Do NOT add `NEXT_PUBLIC_` vars here — those are for the browser.
 *
 * We intentionally read these via a runtime `process.env[key]` lookup rather
 * than `process.env.EMAILJS_*` literals.  Next.js statically inlines
 * `process.env.FOO` literals into the production bundle during the build,
 * which causes secret values to appear in the bundled output and triggers
 * Netlify's secrets scanner.  Using a computed key prevents that inlining
 * while still reading the correct runtime value.
 *
 * All exports are **lazy getters / functions** — call them on each read.
 * Never freeze `runtimeEnv(...)` into a module-level const: offline
 * `make-deploy-zip` / Next server-action bundling can evaluate this module
 * before cPanel injects env, which previously left ADMIN_* stuck as undefined
 * and broke empty-admin bootstrap even when the Node app env was set.
 */

function runtimeEnv(key: string): string | undefined {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = (process.env as any)[key] as string | undefined;
  if (raw == null) return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/** Read a server env var at call time (computed key — no build-time inlining). */
export function getServerEnv(key: string): string | undefined {
  return runtimeEnv(key);
}

export function emailjsServiceId(): string | undefined {
  return runtimeEnv("EMAILJS_SERVICE_ID");
}
export function emailjsPublicKey(): string | undefined {
  return runtimeEnv("EMAILJS_PUBLIC_KEY");
}
export function emailjsPrivateKey(): string | undefined {
  return runtimeEnv("EMAILJS_PRIVATE_KEY");
}
export function emailjsTemplateId(): string | undefined {
  return runtimeEnv("EMAILJS_TEMPLATE_ID");
}
export function emailjsContactTemplateId(): string | undefined {
  return runtimeEnv("EMAILJS_CONTACT_TEMPLATE_ID");
}

/** Resend (transactional order emails) */
export function resendApiKey(): string | undefined {
  return runtimeEnv("RESEND_API_KEY");
}
/** "From" address for outbound order emails, e.g. orders@sylotea.com */
export function orderFromEmail(): string | undefined {
  return runtimeEnv("ORDER_FROM_EMAIL");
}
/** Admin inbox to receive new order notifications */
export function orderAdminEmail(): string | undefined {
  return runtimeEnv("ORDER_ADMIN_EMAIL");
}

/** MySQL database connection (cPanel, localhost) */
export function dbHost(): string | undefined {
  return runtimeEnv("DB_HOST");
}
export function dbUser(): string | undefined {
  return runtimeEnv("DB_USER");
}
export function dbPass(): string | undefined {
  return runtimeEnv("DB_PASS");
}
export function dbName(): string | undefined {
  return runtimeEnv("DB_NAME");
}

/** Admin panel — bootstrap password + HMAC session secret */
export function adminPassword(): string | undefined {
  return runtimeEnv("ADMIN_PASSWORD");
}
export function adminSessionSecret(): string | undefined {
  return runtimeEnv("ADMIN_SESSION_SECRET");
}

/**
 * Customer account sessions. Prefer a dedicated secret; falls back to admin
 * secret only so local/dev keeps working without a new env var.
 */
export function customerSessionSecret(): string | undefined {
  return runtimeEnv("CUSTOMER_SESSION_SECRET") ?? runtimeEnv("ADMIN_SESSION_SECRET");
}

/** img.sylotea.com API key (file/image uploads) */
export function imgApiKey(): string | undefined {
  return runtimeEnv("IMG_API_KEY");
}
