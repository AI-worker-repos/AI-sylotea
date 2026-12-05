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
 */
function runtimeEnv(key: string): string | undefined {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (process.env as any)[key] as string | undefined;
}

export const emailjsServiceId  = runtimeEnv("EMAILJS_SERVICE_ID");
export const emailjsPublicKey  = runtimeEnv("EMAILJS_PUBLIC_KEY");
export const emailjsPrivateKey = runtimeEnv("EMAILJS_PRIVATE_KEY");
export const emailjsTemplateId = runtimeEnv("EMAILJS_TEMPLATE_ID");
export const emailjsContactTemplateId = runtimeEnv("EMAILJS_CONTACT_TEMPLATE_ID");

/** Resend (transactional order emails) */
export const resendApiKey       = runtimeEnv("RESEND_API_KEY");
/** "From" address for outbound order emails, e.g. orders@sylotea.com */
export const orderFromEmail     = runtimeEnv("ORDER_FROM_EMAIL");
/** Admin inbox to receive new order notifications */
export const orderAdminEmail    = runtimeEnv("ORDER_ADMIN_EMAIL");

/** MySQL database connection (cPanel, localhost) */
export const dbHost             = runtimeEnv("DB_HOST");
export const dbUser             = runtimeEnv("DB_USER");
export const dbPass             = runtimeEnv("DB_PASS");
export const dbName             = runtimeEnv("DB_NAME");

/** Admin panel */
export const adminPassword      = runtimeEnv("ADMIN_PASSWORD");
export const adminSessionSecret = runtimeEnv("ADMIN_SESSION_SECRET");

/**
 * Customer account sessions. Prefer a dedicated secret; falls back to admin
 * secret only so local/dev keeps working without a new env var.
 */
export const customerSessionSecret =
  runtimeEnv("CUSTOMER_SESSION_SECRET") ?? adminSessionSecret;

/** img.sylotea.com API key (file/image uploads) */
export const imgApiKey          = runtimeEnv("IMG_API_KEY");
