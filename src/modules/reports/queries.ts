import "server-only";
import type { EstadoPedido, ModalidadVenta } from "@/generated/prisma/enums";
import { db } from "@/lib/prisma";
import { MODALIDADES } from "@/modules/products/modalidades";
import { aISO, type Dia, type Rango } from "./periodos";

/**
 * Reportes por período. Todos los conteos agrupan por la FECHA EN QUE SE CREÓ el pedido
 * (en hora de Colombia): "lo que entró hoy y cómo terminó". Así generados vs. completados
 * compara siempre el mismo grupo de pedidos.
 */

export type Kpis = {
  generados: number;
  completados: number;
  cancelados: number;
  pendientes: number;
  /** completados / generados, 0–100. null si no hubo pedidos. */
  tasaCierre: number | null;
  /** Dinero de pedidos completados (valor final; si no se registró, el total estimado). */
  vendido: number;
  /** Total estimado de los pedidos que siguen pendientes. */
  estimadoPendiente: number;
  ticketPromedio: number | null;
  ganancia: number;
  pedidosConGanancia: number;
};

export type MovidoModalidad = { modalidad: ModalidadVenta; cantidad: number; pares: number };

export type TopReferencia = {
  referencia: string;
  nombre: string;
  pares: number;
  pedidos: number;
  ventas: number;
};

export type FilaDia = {
  dia: Dia;
  iso: string;
  generados: number;
  completados: number;
  cancelados: number;
  pendientes: number;
  vendido: number;
  estimado: number;
  paresVendidos: number;
};

export type PedidoDelDia = {
  numero: number;
  creadoAt: Date;
  cliente: string;
  ciudad: string;
  estado: EstadoPedido;
  referencias: string;
  pares: number;
  total: number;
  valorFinal: number | null;
  ganancia: number | null;
};

export type Reporte = {
  kpis: Kpis;
  movido: MovidoModalidad[];
  paresMovidos: number;
  top: TopReferencia[];
  filas: FilaDia[];
  pedidos: PedidoDelDia[];
};

export async function obtenerReporte(rango: Rango, conDetalle: boolean): Promise<Reporte> {
  const enRango = { createdAt: { gte: rango.desde, lt: rango.hasta } };

  const [porEstado, completadosSinValor, conGanancia, movidoRaw, topRaw, filasRaw, pedidosRaw] = await Promise.all([
    // 1. Conteos y sumas por estado
    db().pedido.groupBy({
      by: ["estado"],
      where: enRango,
      _count: { _all: true },
      _sum: { total: true, valorFinal: true, ganancia: true },
    }),
    // 2. Completados sin valor final registrado: cuentan por su total estimado
    db().pedido.aggregate({
      where: { ...enRango, estado: "COMPLETADO", valorFinal: null },
      _sum: { total: true },
    }),
    db().pedido.count({ where: { ...enRango, estado: "COMPLETADO", ganancia: { not: null } } }),
    // 3. Pares / docenas / cajas movidas (pedidos completados)
    db().itemPedido.groupBy({
      by: ["modalidad"],
      where: { pedido: { ...enRango, estado: "COMPLETADO" } },
      _sum: { cantidad: true, paresTotales: true },
    }),
    // 4. Top 5 referencias más pedidas (todo lo que no se canceló)
    db().itemPedido.groupBy({
      by: ["referencia"],
      where: { pedido: { ...enRango, estado: { not: "CANCELADO" } } },
      _sum: { paresTotales: true, subtotal: true },
      orderBy: [{ _sum: { paresTotales: "desc" } }, { _sum: { subtotal: "desc" } }],
      take: 5,
    }),
    // 5. Serie por día en hora de Colombia (SQL: Prisma no agrupa por expresiones de fecha)
    filasPorDia(rango),
    // 6. Detalle de pedidos (solo en el reporte diario)
    conDetalle
      ? db().pedido.findMany({
          where: enRango,
          orderBy: { createdAt: "asc" },
          select: {
            numero: true,
            createdAt: true,
            clienteNombre: true,
            ciudad: true,
            estado: true,
            total: true,
            valorFinal: true,
            ganancia: true,
            items: { select: { referencia: true, paresTotales: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  // ── KPIs ──
  const g = (e: EstadoPedido) => porEstado.find((x) => x.estado === e);
  const completados = g("COMPLETADO")?._count._all ?? 0;
  const pendientes = g("PENDIENTE_WPP")?._count._all ?? 0;
  const cancelados = g("CANCELADO")?._count._all ?? 0;
  const generados = completados + pendientes + cancelados;
  const vendido = (g("COMPLETADO")?._sum.valorFinal ?? 0) + (completadosSinValor._sum.total ?? 0);

  const kpis: Kpis = {
    generados,
    completados,
    cancelados,
    pendientes,
    tasaCierre: generados > 0 ? Math.round((completados / generados) * 100) : null,
    vendido,
    estimadoPendiente: g("PENDIENTE_WPP")?._sum.total ?? 0,
    ticketPromedio: completados > 0 ? Math.round(vendido / completados) : null,
    ganancia: g("COMPLETADO")?._sum.ganancia ?? 0,
    pedidosConGanancia: conGanancia,
  };

  // ── Movido por modalidad (siempre todas, aunque sea en cero) ──
  // Las líneas viejas en "Unidad" cuentan como par: en calzado es lo mismo.
  const movido = MODALIDADES.map((m) => {
    const filas = movidoRaw.filter((x) => x.modalidad === m || (m === "PAR" && x.modalidad === "UNIDAD"));
    return {
      modalidad: m,
      cantidad: filas.reduce((acc, f) => acc + (f._sum.cantidad ?? 0), 0),
      pares: filas.reduce((acc, f) => acc + (f._sum.paresTotales ?? 0), 0),
    };
  });

  // ── Top 5: nombre más reciente y número de pedidos distintos ──
  const refs = topRaw.map((t) => t.referencia);
  const lineas = refs.length
    ? await db().itemPedido.findMany({
        where: { referencia: { in: refs }, pedido: { ...enRango, estado: { not: "CANCELADO" } } },
        select: { referencia: true, nombreProducto: true, pedidoId: true },
        orderBy: { pedido: { createdAt: "desc" } },
      })
    : [];
  const top: TopReferencia[] = topRaw.map((t) => {
    const suyas = lineas.filter((l) => l.referencia === t.referencia);
    return {
      referencia: t.referencia,
      nombre: suyas[0]?.nombreProducto ?? t.referencia,
      pares: t._sum.paresTotales ?? 0,
      pedidos: new Set(suyas.map((l) => l.pedidoId)).size,
      ventas: t._sum.subtotal ?? 0,
    };
  });

  // ── Serie completa: también los días sin pedidos ──
  const porDia = new Map(filasRaw.map((f) => [f.dia, f]));
  const filas: FilaDia[] = rango.dias.map((dia) => {
    const iso = aISO(dia);
    const f = porDia.get(iso);
    return {
      dia,
      iso,
      generados: f?.generados ?? 0,
      completados: f?.completados ?? 0,
      cancelados: f?.cancelados ?? 0,
      pendientes: f?.pendientes ?? 0,
      vendido: Number(f?.vendido ?? 0),
      estimado: Number(f?.estimado ?? 0),
      paresVendidos: f?.paresVendidos ?? 0,
    };
  });

  const pedidos: PedidoDelDia[] = pedidosRaw.map((p) => ({
    numero: p.numero,
    creadoAt: p.createdAt,
    cliente: p.clienteNombre,
    ciudad: p.ciudad,
    estado: p.estado,
    referencias: [...new Set(p.items.map((i) => i.referencia))].join(", "),
    pares: p.items.reduce((acc, i) => acc + i.paresTotales, 0),
    total: p.total,
    valorFinal: p.valorFinal,
    ganancia: p.ganancia,
  }));

  return { kpis, movido, paresMovidos: movido.reduce((a, m) => a + m.pares, 0), top, filas, pedidos };
}

type FilaSql = {
  dia: string;
  generados: number;
  completados: number;
  cancelados: number;
  pendientes: number;
  vendido: bigint;
  estimado: bigint;
  paresVendidos: number;
};

/**
 * Agrupa por día CALENDARIO DE COLOMBIA. Prisma guarda `timestamp` en UTC:
 *   ("createdAt" AT TIME ZONE 'UTC')        → lo marca como UTC (timestamptz)
 *   ... AT TIME ZONE 'America/Bogota'        → lo pasa a la hora local de Colombia
 * Los límites se envían como texto ISO y se castean a `timestamp`, sin depender de la zona
 * horaria configurada en el servidor de Postgres. Consulta parametrizada (sin inyección SQL).
 */
function filasPorDia(rango: Rango): Promise<FilaSql[]> {
  return db().$queryRaw<FilaSql[]>`
    SELECT
      to_char((p."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD') AS "dia",
      COUNT(*)::int AS "generados",
      COUNT(*) FILTER (WHERE p."estado" = 'COMPLETADO')::int AS "completados",
      COUNT(*) FILTER (WHERE p."estado" = 'CANCELADO')::int AS "cancelados",
      COUNT(*) FILTER (WHERE p."estado" = 'PENDIENTE_WPP')::int AS "pendientes",
      COALESCE(SUM(COALESCE(p."valorFinal", p."total")) FILTER (WHERE p."estado" = 'COMPLETADO'), 0)::bigint AS "vendido",
      COALESCE(SUM(p."total") FILTER (WHERE p."estado" = 'PENDIENTE_WPP'), 0)::bigint AS "estimado",
      COALESCE(SUM(ip."pares") FILTER (WHERE p."estado" = 'COMPLETADO'), 0)::int AS "paresVendidos"
    FROM "Pedido" p
    LEFT JOIN LATERAL (
      SELECT SUM(i."paresTotales") AS "pares" FROM "ItemPedido" i WHERE i."pedidoId" = p."id"
    ) ip ON true
    WHERE p."createdAt" >= ${rango.desde.toISOString()}::timestamp
      AND p."createdAt" <  ${rango.hasta.toISOString()}::timestamp
    GROUP BY 1
    ORDER BY 1
  `;
}
