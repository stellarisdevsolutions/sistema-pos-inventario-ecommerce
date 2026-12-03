import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, decodeSessionToken, type UserRole } from "@/lib/auth/session-edge";

const ROUTE_PERMISSIONS: { pattern: RegExp; allowedRoles: UserRole[] }[] = [
  { pattern: /^\/portal\/usuarios(\/.*)?$/, allowedRoles: ["admin"] },
  { pattern: /^\/portal\/ajustes(\/.*)?$/, allowedRoles: ["admin", "manager"] },
  { pattern: /^\/portal\/informe-compras(\/.*)?$/, allowedRoles: ["admin", "manager"] },
  { pattern: /^\/portal\/reportes(\/.*)?$/, allowedRoles: ["admin", "manager"] },
  { pattern: /^\/portal\/analitica(\/.*)?$/, allowedRoles: ["admin", "manager"] },
  { pattern: /^\/portal\/compras(\/.*)?$/, allowedRoles: ["admin", "manager", "warehouse"] },
  { pattern: /^\/portal\/proveedores(\/.*)?$/, allowedRoles: ["admin", "manager", "warehouse"] },
  { pattern: /^\/portal\/inventario(\/.*)?$/, allowedRoles: ["admin", "manager", "warehouse"] },
  { pattern: /^\/portal\/ventas(\/.*)?$/, allowedRoles: ["admin", "manager", "cashier"] },
  { pattern: /^\/portal\/cajas(\/.*)?$/, allowedRoles: ["admin", "manager", "cashier"] },
  { pattern: /^\/portal\/?$/, allowedRoles: ["admin", "manager"] },
];

function getHomeForRole(role: UserRole): string {
  if (role === "cashier") return "/portal/ventas";
  if (role === "warehouse") return "/portal/inventario";
  return "/portal";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = sessionCookie ? await decodeSessionToken(sessionCookie) : null;

  if (pathname === "/portal/login" || pathname.startsWith("/portal/login/")) {
    if (user) {
      return NextResponse.redirect(new URL(getHomeForRole(user.role), request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    if (!user) {
      const loginUrl = new URL("/portal/login", request.url);
      if (pathname !== "/portal") {
        loginUrl.searchParams.set("returnTo", pathname);
      }
      return NextResponse.redirect(loginUrl);
    }

    const matchedRule = ROUTE_PERMISSIONS.find((rule) => rule.pattern.test(pathname));
    if (!matchedRule || !matchedRule.allowedRoles.includes(user.role)) {
      const redirectUrl = new URL(getHomeForRole(user.role), request.url);
      redirectUrl.searchParams.set("denied", "1");
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/portal", "/portal/:path*"],
};
