import { NextResponse, type NextRequest } from "next/server";

/** Contrôle optimiste : sans cookie de session, l'espace connecté renvoie vers la connexion. Les vraies vérifications sont faites côté serveur. */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("izimmo_session")) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/espace/:path*"] };
