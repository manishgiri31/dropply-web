import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "@/lib/auth/jwt";

const PORTAL_RULES: Array<{
  prefix: string;
  allowedRoles: string[];
}> = [
  { prefix: "/buyer", allowedRoles: ["BUYER"] },
  { prefix: "/supplier", allowedRoles: ["SUPPLIER"] },
  {
    prefix: "/admin",
    allowedRoles: [
      "ADMIN",
      "SUPER_ADMIN",
      "STAFF",
      "SALES",
      "SUPPORT",
      "PRODUCTION",
      "DISPATCH",
      "ACCOUNTS",
      "MARKETING",
    ],
  },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matchedRule = PORTAL_RULES.find((rule) =>
    pathname.startsWith(rule.prefix)
  );
  if (!matchedRule) {
    return NextResponse.next();
  }

  const token = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const payload = await verifyAccessToken(token);
  if (!payload) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!payload.verified && payload.role !== "ADMIN" && payload.role !== "SUPER_ADMIN") {
    return NextResponse.redirect(new URL("/verify-otp", request.url));
  }

  if (!matchedRule.allowedRoles.includes(payload.role)) {
    const fallbackPath =
      payload.role === "BUYER"
        ? "/buyer"
        : payload.role === "SUPPLIER"
          ? "/supplier"
          : "/admin";
    return NextResponse.redirect(new URL(fallbackPath, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/buyer/:path*", "/supplier/:path*", "/admin/:path*"],
};
