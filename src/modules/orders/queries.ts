import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma";
import { leerCurva } from "@/modules/products/curvas";
import { rangoHoy } from "@/modules/reports/periodos";

/**
 * Lecturas del panel: SIN caché a propósito. Quien atiende necesita ver siempre
 * el estado real (dos personas pueden estar marcando pedidos a la vez).
 */

export const FILTROS = ["HOY", "PENDIENTES", "COMPLETADOS", "CANCELADOS", "TODOS"] as const;
export type FiltroPedidos = (typeof FILTROS)[number];

export function leerFiltro(valor: string | string[] | undefined): FiltroPedidos {
  const v = Array.isArray(valor) ? valor[0] : valor;
  return (FILTROS as readonly string[]).includes(v ?? "") ? (v as FiltroPedidos) : "HOY";
}

function whereFiltro(filtro: FiltroPedidos): Prisma.PedidoWhereInput {
  switch (filtro) {
    case "HOY": {
      const { desde, hasta } = rangoHoy();
      return { createdAt: { gte: desde, lt: hasta } };
    }
    case "PENDIENTES":
      return { estado: "PENDIENTE_WPP" };
    case "COMPLETADOS":
      return { estado: "COMPLETADO" };
    case "CANCELADOS":
      return { estado: "CANCELADO" };
    case "TODOS":
      return {};
  }
}

export async function listarPedidosPanel(filtro: FiltroPedidos, busqueda: string) {
  const where: Prisma.PedidoWhereInput = { ...whereFiltro(filtro) };

  const q = busqueda.trim().slice(0, 60);
  if (q) {
    const numero = Number.parseInt(q.replace(/^#/, ""), 10);
    const digitos = q.replace(/\D/g, "");
    where.OR = [
      { clienteNombre: { contains: q, mode: "insensitive" } },
      { ciudad: { contains: q, mode: "insensitive" } },
      { items: { some: { referencia: { contains: q, mode: "insensitive" } } } },
      { items: { some: { nombreProducto: { contains: q, mode: "insensitive" } } } },
      ...(digitos.length >= 4 ? [{ clienteTelefono: { contains: digitos } }] : []),
      ...(Number.isSafeInteger(numero) && numero > 0 && numero < 2_000_000_000 ? [{ numero }] : []),
    ];
  }

  const pedidos = await db().pedido.findMany({
    where,
    include: {
      items: { orderBy: { id: "asc" }, include: { producto: { select: { imagenId: true } } } },
    },
    // Pendientes primero: son los que necesitan atención.
    orderBy: [{ estado: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  return pedidos.map((p) => ({
    ...p,
    items: p.items.map((i) => ({ ...i, curva: i.curva ? leerCurva(i.curva) : null })),
  }));
}

export type PedidoPanel = Awaited<ReturnType<typeof listarPedidosPanel>>[number];

export async function contarPedidosPanel(): Promise<Record<FiltroPedidos, number>> {
  const { desde, hasta } = rangoHoy();
  const [hoy, grupos] = await Promise.all([
    db().pedido.count({ where: { createdAt: { gte: desde, lt: hasta } } }),
    db().pedido.groupBy({ by: ["estado"], _count: { _all: true } }),
  ]);
  const por = Object.fromEntries(grupos.map((g) => [g.estado, g._count._all]));
  return {
    HOY: hoy,
    PENDIENTES: por.PENDIENTE_WPP ?? 0,
    COMPLETADOS: por.COMPLETADO ?? 0,
    CANCELADOS: por.CANCELADO ?? 0,
    TODOS: (por.PENDIENTE_WPP ?? 0) + (por.COMPLETADO ?? 0) + (por.CANCELADO ?? 0),
  };
}

/**
 * Página pública del pedido. Se busca por token (no por consecutivo, que es adivinable)
 * y se seleccionan solo campos aptos para el cliente: nada de valor final ni ganancia.
 */
export async function obtenerPedidoPublico(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const pedido = await db().pedido.findUnique({
    where: { token },
    select: {
      numero: true,
      estado: true,
      createdAt: true,
      clienteNombre: true,
      clienteTelefono: true,
      ciudad: true,
      transportadora: true,
      total: true,
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          referencia: true,
          nombreProducto: true,
          modalidad: true,
          talla: true,
          curva: true,
          cantidad: true,
          paresTotales: true,
          precioUnitario: true,
          subtotal: true,
          producto: { select: { imagenId: true } },
        },
      },
    },
  });
  if (!pedido) return null;
  return {
    ...pedido,
    items: pedido.items.map((i) => ({
      ...i,
      curva: i.curva ? leerCurva(i.curva) : null,
      imagenId: i.producto?.imagenId ?? null,
    })),
  };
}

export type PedidoPublico = NonNullable<Awaited<ReturnType<typeof obtenerPedidoPublico>>>;
