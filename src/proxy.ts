import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_HEADER } from "@/lib/i18n";

/**
 * Lets a page be opened in a given language with `?lang=ar|en` (the embed
 * widget passes the host page's language) without writing a cookie.
 */
export function proxy(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang");
  if (lang !== "ar" && lang !== "en") return NextResponse.next();

  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, lang);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/", "/embed"],
};
