import { type NextRequest, NextResponse } from "next/server";
import { isLang, LANG_COOKIE, pickLang } from "@/lib/i18n";

/** Adresse sans langue : renvoie vers la langue du visiteur (/fr, /en, /es, /pt, /zh, /ja) selon le choix enregistré, puis selon le navigateur. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isLang(pathname.split("/")[1])) return NextResponse.next();
  const chosen = request.cookies.get(LANG_COOKIE)?.value, lang = isLang(chosen) ? chosen : pickLang(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname === "/mentions-legales" ? "/legal" : pathname}`;
  // 307 : la destination change d'un visiteur à l'autre, elle ne doit pas être mémorisée.
  return NextResponse.redirect(url, { status: 307, headers: { Vary: "Accept-Language, Cookie", "Cache-Control": "private, no-store" } });
}

/** Jamais redirigés vers une langue : ce que lisent les moteurs de recherche et tous les fichiers (dernier motif : toute adresse contenant un point). */
export const config = { matcher: ["/((?!sitemap\\.xml$|robots\\.txt$|manifest\\.webmanifest$|favicon\\.ico$|api/|admin-videos$|admin-classement$|_next/|_vercel/|data/|images/|.*\\..*).*)"] };
