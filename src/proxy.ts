import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isTradeId } from "@/lib/catalog";

/**
 * - Rutas privadas: sin sesión redirige a /ingresar. Las páginas igual validan la sesión en el servidor.
 * - 404 real (no "soft 404") para URLs que no existen: con cacheComponents la página
 *   empieza a enviarse con 200 antes de saber si el recurso existe, así que se filtra acá.
 *   Solo chequeos de formato, sin consultar la base.
 */
const PRIVATE = new Set(["publicar", "mi-panel", "favoritos", "pedidos", "cuenta", "admin"]);
const PUBLIC = new Set(["", "ingresar", "profesional", "terminos", "privacidad"]);

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const [first = "", second, ...rest] = pathname.split("/").slice(1);

  if (PRIVATE.has(first) && !req.auth?.user) {
    const url = new URL("/ingresar", req.url);
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  }

  const ok =
    PRIVATE.has(first) ||
    (PUBLIC.has(first) && (first !== "profesional" || (!!second && /^[a-z0-9]{20,32}$/.test(second) && rest.length === 0))) ||
    (isTradeId(first) && [second, ...rest].filter(Boolean).length <= 2);
  if (!ok) return NextResponse.rewrite(new URL("/_no-existe", req.url), { status: 404 });
});

export const config = {
  // Todo menos API, internos de Next y archivos públicos (public/brand, icon, sitemap, robots)
  matcher: ["/((?!api/|_next/|brand/|icon\\.png|favicon\\.ico|sitemap\\.xml|robots\\.txt).*)"],
};
