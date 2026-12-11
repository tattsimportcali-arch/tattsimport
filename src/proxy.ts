import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, verificarSesion } from "@/modules/auth/token";

/**
 * Chequeo optimista del panel: redirige al login sin sesión válida.
 * NO es la única barrera: páginas y Server Actions vuelven a verificar la sesión
 * (un proxy nunca debe ser la única capa de autorización).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const secret = process.env.AUTH_SECRET;
  const password = process.env.ADMIN_PASSWORD;

  const autenticado =
    secret && password
      ? await verificarSesion(request.cookies.get(COOKIE_SESION)?.value, secret, password)
      : false;

  if (pathname.startsWith("/admin") && !autenticado) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  if (pathname === "/login" && autenticado) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
