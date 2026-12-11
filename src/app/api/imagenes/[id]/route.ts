import { db } from "@/lib/prisma";

/**
 * Sirve las fotos guardadas en Postgres. Cada imagen tiene un id único que nunca
 * se reutiliza (al cambiar la foto se crea otra fila), por eso puede cachearse
 * como inmutable en el navegador y en cualquier CDN.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/imagenes/[id]">) {
  const { id } = await ctx.params;
  if (!/^[a-z0-9]{20,40}$/.test(id)) {
    return new Response("No encontrada", { status: 404 });
  }

  const imagen = await db().imagenProducto.findUnique({
    where: { id },
    select: { datos: true, mime: true },
  });
  if (!imagen) return new Response("No encontrada", { status: 404 });

  return new Response(imagen.datos, {
    headers: {
      "Content-Type": imagen.mime,
      "Content-Length": String(imagen.datos.byteLength),
      // max-age: navegador. s-maxage: CDN (en Vercel, la foto se sirve desde el borde y no
      // vuelve a consultar la base de datos). Es seguro porque cada id de imagen es inmutable.
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
