import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
    const sessionId = request.cookies.get("session_id")?.value;
    const { pathname } = request.nextUrl;

    // Allow login page and static assets
    if (pathname === "/login" || pathname.startsWith("/_next") || pathname.startsWith("/favicon")) {
        return NextResponse.next();
    }

    // Redirect to login if no session
    if (!sessionId) {
        const loginUrl = new URL("/login", request.url);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
