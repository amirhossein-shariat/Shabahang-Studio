import { NextResponse, type NextRequest } from "next/server";

const locales = ["fa", "en"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;
  // Addresses without a language always open in Persian, whatever the browser language is (owner's choice; matches hreflang x-default).
  request.nextUrl.pathname = `/fa${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
