import { NextRequest, NextResponse } from "next/server";
import {
  verifySessionValue,
  parseSessionValue,
  COOKIE_NAME,
  BOOTSTRAP_ROLE,
} from "@/modules/admin/session";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Only protect /admin routes; allow /admin/login through (exact or trailing slash)
  const isLogin =
    pathname === "/admin/login" || pathname.startsWith("/admin/login/");
  if (!pathname.startsWith("/admin") || isLogin) {
    return NextResponse.next();
  }

  const secret = process.env.ADMIN_SESSION_SECRET;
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
          ? pathname === "/admin"
          : false;
    if (!allowed) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

function isManagerPath(pathname: string) {
  if (pathname === "/admin" || pathname === "/admin/products" || pathname === "/admin/staff") {
    return true;
  }
  return pathname.startsWith("/admin/staff/");
}

export const config = {
  matcher: ["/admin/:path*"],
};
