import { NextRequest, NextResponse } from "next/server";
import {
  verifySessionValue,
  parseSessionValue,
  COOKIE_NAME,
  BOOTSTRAP_ROLE,
} from "@/modules/admin/session";

/**
 * Edge-safe session secret read. Use a computed key — literal
 * `process.env.ADMIN_SESSION_SECRET` can be inlined to undefined at build.
 */
function edgeAdminSessionSecret(): string | undefined {
  const key = ["ADMIN", "SESSION", "SECRET"].join("_");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = (process.env as any)[key] as string | undefined;
  if (raw == null) return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Only protect /admin routes; allow /admin/login through (exact or trailing slash)
  const isLogin =
    pathname === "/admin/login" || pathname.startsWith("/admin/login/");
  if (!pathname.startsWith("/admin") || isLogin) {
    return NextResponse.next();
  }

  const secret = edgeAdminSessionSecret();
  if (!secret) {
    // Misconfigured server — block access rather than leaving it open
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const cookieValue = request.cookies.get(COOKIE_NAME)?.value;
  if (!cookieValue || !(await verifySessionValue(cookieValue, secret))) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Setup page: bootstrap session only. Other pages: non-bootstrap only
  // (DB check for deactivated users happens in the panel layout / APIs).
  const session = await parseSessionValue(cookieValue, secret);
  const isSetup =
    pathname === "/admin/setup" || pathname.startsWith("/admin/setup/");

  if (isSetup) {
    if (!session || session.role !== BOOTSTRAP_ROLE) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  } else if (session?.role === BOOTSTRAP_ROLE) {
    return NextResponse.redirect(new URL("/admin/setup", request.url));
  }

  if (session && session.role !== "admin" && session.role !== BOOTSTRAP_ROLE) {
    const allowed =
      session.role === "manager"
        ? isManagerPath(pathname)
        : session.role === "staff"
          ? isStaffPath(pathname)
          : false;
    if (!allowed) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

function isManagerPath(pathname: string) {
  const prefixes = [
    "/admin/products",
    "/admin/staff",
    "/admin/commissions",
    "/admin/stock",
    "/admin/delivery",
    "/admin/orders",
    "/admin/offline",
    "/admin/returns",
    "/admin/analytics",
  ];
  if (pathname === "/admin") return true;
  return prefixes.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

function isStaffPath(pathname: string) {
  const prefixes = [
    "/admin/stock",
    "/admin/offline",
    "/admin/orders",
  ];
  if (pathname === "/admin") return true;
  return prefixes.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export const config = {
  matcher: ["/admin/:path*"],
};
