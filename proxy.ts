import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, AUTH_PAGES, PROTECTED_PREFIXES } from "@/constants/auth";

function applySecurityHeaders(response: NextResponse): NextResponse {
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    return response;
}

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const hasSessionCookie = request.cookies.has(AUTH_COOKIE_NAME);

    const isProtectedPage = PROTECTED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
    if (isProtectedPage && !hasSessionCookie) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        const redirectRes = NextResponse.redirect(loginUrl);
        redirectRes.headers.set("Cache-Control", "no-store, must-revalidate");
        return applySecurityHeaders(redirectRes);
    }

    const isAuthPage = (AUTH_PAGES as readonly string[]).includes(pathname);
    if (isAuthPage && hasSessionCookie) {
        const redirectRes = NextResponse.redirect(new URL("/dashboard", request.url));
        redirectRes.headers.set("Cache-Control", "no-store, must-revalidate");
        return applySecurityHeaders(redirectRes);
    }

    return applySecurityHeaders(NextResponse.next());
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
