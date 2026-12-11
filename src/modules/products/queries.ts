import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma";
import { leerCurva, type Curva } from "./curvas";

export const TAG_PRODUCTOS = "productos";

const selectCatalogo = {
  id: true,
  slug: true,
  referencia: true,
  nombre: true,
  descripcion: true,
  categoria: true,
  precioUnidad: true,
  precioPar: true,
  precioDocena: true,
  precioCaja: true,
  paresPorCaja: true,
  tallas: true,
  curvaDocena: true,
  curvaCaja: true,
  imagenId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProductoSelect;

type FilaCatalogo = Prisma.ProductoGetPayload<{ select: typeof selectCatalogo }>;

export type ProductoCatalogo = Omit<FilaCatalogo, "curvaDocena" | "curvaCaja"> & {
  curvaDocena: Curva;
  curvaCaja: Curva;
};

function normalizar(p: FilaCatalogo): ProductoCatalogo {
  return {
    ...p,
    tallas: [...p.tallas].sort((a, b) => a - b),
    curvaDocena: leerCurva(p.curvaDocena),
    curvaCaja: leerCurva(p.curvaCaja),
  };
}

/**
 * Catálogo público en caché (Cache Components). Cada cambio desde el panel llama
 * updateTag("productos") y la tienda muestra lo nuevo de inmediato, sin redeploy.
 * Un catálogo de bodega cabe completo en memoria: buscar y filtrar sobre esta lista
 * cacheada es más rápido que una consulta por cada combinación de filtros.
 */
export async function listarProductosCatalogo(): Promise<ProductoCatalogo[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_PRODUCTOS);

  const filas = await db().producto.findMany({
    where: { activo: true },
    select: selectCatalogo,
    orderBy: { createdAt: "desc" },
  });
  return filas.map(normalizar);
}

export async function obtenerProductoPorSlug(slug: string): Promise<ProductoCatalogo | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_PRODUCTOS);

  const fila = await db().producto.findFirst({ where: { slug, activo: true }, select: selectCatalogo });
  return fila ? normalizar(fila) : null;
}

// ─── Panel (sin caché: siempre datos frescos) ──────────────────────────────────

export async function listarProductosPanel() {
  const filas = await db().producto.findMany({
    orderBy: [{ activo: "desc" }, { createdAt: "desc" }],
    select: { ...selectCatalogo, activo: true, _count: { select: { items: true } } },
  });
  return filas.map(({ _count, ...p }) => ({ ...normalizar(p), activo: p.activo, lineasPedido: _count.items }));
}

export type ProductoPanel = Awaited<ReturnType<typeof listarProductosPanel>>[number];

export async function obtenerProductoPanel(id: string) {
  if (id.length > 40) return null;
  const fila = await db().producto.findUnique({ where: { id }, select: { ...selectCatalogo, activo: true } });
  return fila ? { ...normalizar(fila), activo: fila.activo } : null;
}

export type ProductoEditable = NonNullable<Awaited<ReturnType<typeof obtenerProductoPanel>>>;
