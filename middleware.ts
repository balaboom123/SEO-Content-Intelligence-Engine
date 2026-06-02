import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { defaultLocale, isLocale, localizePath } from "./src/i18n/locale";

function getPathWithoutLocale(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length > 0 && isLocale(segments[0])) {
    const stripped = `/${segments.slice(1).join("/")}`;
    return stripped === "/" ? "/" : stripped || "/";
  }

  return pathname;
}

function getLocaleFromPath(pathname: string) {
  const firstSegment = pathname.split("/").filter(Boolean)[0];
  return isLocale(firstSegment) ? firstSegment : null;
}

function redirectToLocale(request: NextRequest, locale = defaultLocale) {
  const url = request.nextUrl.clone();
  url.pathname = localizePath(locale, request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    const method = request.method;
    if (method !== "GET" && method !== "HEAD") {
      const origin = request.headers.get("origin");
      const appHost = new URL(
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
      ).host;
      if (origin && new URL(origin).host !== appHost) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
  }

  const pathname = request.nextUrl.pathname;
  const locale = getLocaleFromPath(pathname);

  if (!pathname.startsWith("/api/") && !locale) {
    return redirectToLocale(request);
  }

  const resolvedLocale = locale ?? defaultLocale;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-locale", resolvedLocale);

  let supabaseResponse = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathWithoutLocale = getPathWithoutLocale(pathname);

  if (!user && pathWithoutLocale.startsWith("/dashboard")) {
    const url = request.nextUrl.clone();
    url.pathname = `/${resolvedLocale}/login`;
    return NextResponse.redirect(url);
  }

  if (
    user &&
    (pathWithoutLocale === "/login" || pathWithoutLocale === "/signup")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = `/${resolvedLocale}/dashboard`;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)", "/api/:path*"],
};
