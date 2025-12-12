import { NextResponse, NextRequest } from "next/server";
import { getServerSession } from "./lib/auth";

const publicRoutes = ["/", "/auth/signin", "/auth/signup"];

function isPublicRoute(pathname: string): boolean {
  return publicRoutes.some((route) => pathname === route);
}

function isStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/_static/") ||
    pathname.startsWith("/static/") ||
    pathname.includes("/favicon") ||
    /\.(png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2|ttf|eot|webmanifest)$/.test(
      pathname,
    )
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isStaticAsset(pathname)) return NextResponse.next();

  const cookieHeader = request.headers.get("cookie") || "";
  const session = await getServerSession(cookieHeader);

  // 1️⃣ Authenticated users
  if (session?.user) {
    // Require 2FA verification
    // if (
    //   session.user.registered_2fa &&
    //   !session.user.verified_2fa_this_session &&
    //   pathname !== "/auth/two-factor"
    // ) {
    //   return NextResponse.redirect(new URL("/auth/two-factor", request.url));
    // }

    // Redirect away from public auth pages
    if (
      pathname === "/" ||
      pathname === "/auth/signin" ||
      pathname === "/auth/signup"
    ) {
      return NextResponse.redirect(new URL("/getting-started", request.url));
    }

    return NextResponse.next();
  }

  // 2️⃣ No session - allow public routes
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  // 3️⃣ No session - redirect to signin
  const signinUrl = new URL("/auth/signin", request.url);
  signinUrl.searchParams.set("redirect", pathname);
  return NextResponse.redirect(signinUrl);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|eot|webmanifest)$).*)",
  ],
};
