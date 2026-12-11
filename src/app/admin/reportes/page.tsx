import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { btnPanelSecundario, cx } from "@/components/ui/estilos";
import { formatCOP, formatHora } from "@/lib/formato";
import { exigirAdminPagina } from "@/modules/auth/session";
import { EstadoBadge } from "@/modules/orders/components/EstadoBadge";
import { MODALIDAD_INFO } from "@/modules/products/modalidades";
import { GraficoPedidosDia } from "@/modules/reports/components/GraficoPedidosDia";
import {
  aISO,
  desdeISO,
  diaEnColombia,
  esPeriodo,
  nombreDia,
  nombreDiaCorto,
  rangoDelPeriodo,
  type Periodo,
  type Rango,
} from "@/modules/reports/periodos";
import { obtenerReporte, type Reporte } from "@/modules/reports/queries";

export const metadata: Metadata = { title: "Reportes" };

const PESTANAS: { periodo: Periodo; etiqueta: string }[] = [
  { periodo: "dia", etiqueta: "Diario" },
  { periodo: "semana", etiqueta: "Semanal" },
  { periodo: "mes", etiqueta: "Mensual" },
];

export default function ReportesPage({ searchParams }: PageProps<"/admin/reportes">) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-5">
      <h1 className="font-display text-3xl">Reportes</h1>
      <Suspense fallback={<div className="mt-4 h-96 animate-pulse rounded-2xl bg-black/5" aria-busy="true" />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const href = (periodo: Periodo, fecha?: string) =>
  `/admin/reportes?periodo=${periodo}${fecha ? `&fecha=${fecha}` : ""}`;

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/reportes">["searchParams"] }) {
  await exigirAdminPagina("/admin/reportes");
  await connection(); // los períodos se calculan desde la fecha actual de Colombia
  const sp = await searchParams;
  const periodo: Periodo = esPeriodo(sp.periodo) ? sp.periodo : "dia";
  const hoy = diaEnColombia(new Date());
  const referencia = desdeISO(sp.fecha) ?? hoy;
  const rango = rangoDelPeriodo(periodo, referencia);
  const reporte = await obtenerReporte(rango, periodo === "dia");
  const fecha = aISO(referencia);

  return (
    <div className="mt-4 flex flex-col gap-5">
      {/* Filtros: una sola fila sobre todo el contenido que afectan */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Período" className="inline-flex self-start rounded-xl border border-black/10 bg-white p-1">
          {PESTANAS.map((p) => (
            <Link
              key={p.periodo}
              href={href(p.periodo, rango.esActual ? undefined : fecha)}
              aria-current={p.periodo === periodo ? "page" : undefined}
              className={cx(
                "rounded-lg px-4 py-2 text-sm font-semibold",
                p.periodo === periodo ? "bg-tinta text-white" : "text-black/60 hover:text-tinta",
              )}
            >
              {p.etiqueta}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={href(periodo, rango.anterior)} className={cx(btnPanelSecundario, "px-2.5")} aria-label="Período anterior">
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
          <p className="min-w-0 px-1 text-sm font-semibold">{rango.titulo}</p>
          {rango.siguiente ? (
            <Link href={href(periodo, rango.siguiente)} className={cx(btnPanelSecundario, "px-2.5")} aria-label="Período siguiente">
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : (
            <span className={cx(btnPanelSecundario, "cursor-default px-2.5 opacity-40")} aria-hidden>
              <ChevronRight className="size-4" />
            </span>
          )}
          {!rango.esActual && (
            <Link href={href(periodo)} className="text-sm font-semibold underline underline-offset-2">
              Ir a {periodo === "dia" ? "hoy" : periodo === "semana" ? "esta semana" : "este mes"}
            </Link>
          )}
          <a href={`/admin/reportes/csv?periodo=${periodo}&fecha=${fecha}`} className={cx(btnPanelSecundario, "ml-auto lg:ml-2")} download>
            <Download className="size-4" aria-hidden />
            Descargar CSV
          </a>
        </div>
      </div>

      <Kpis reporte={reporte} />
      <Movido reporte={reporte} />

      {periodo !== "dia" && (
        <GraficoPedidosDia
          dias={reporte.filas.map((f) => ({
            etiqueta: nombreDia(f.dia),
            corta: periodo === "semana" ? nombreDiaCorto(f.dia) : String(f.dia.dia),
            completados: f.completados,
            otros: f.generados - f.completados,
            vendido: f.vendido,
            esHoy: f.iso === aISO(hoy),
          }))}
        />
      )}

      {periodo === "dia" ? (
        // En el día lo principal es el detalle de cada pedido: la tabla va a todo el ancho
        // para que nombres y referencias no se partan en varias líneas.
        <div className="grid gap-5">
          <TablaPedidos reporte={reporte} />
          <TopReferencias reporte={reporte} />
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <TopReferencias reporte={reporte} />
          <TablaDias reporte={reporte} rango={rango} />
        </div>
      )}
      <p className="text-xs text-black/50">
        Los pedidos se agrupan por la fecha en que se crearon (hora de Colombia). “Vendido” usa el valor final
        registrado al completar; si no se registró, el total estimado.
      </p>
    </div>
  );
}

function Tile({ etiqueta, valor, detalle, destacado }: { etiqueta: string; valor: string; detalle?: string; destacado?: boolean }) {
  return (
    <div className={cx("@container rounded-xl border px-4 py-3", destacado ? "border-black bg-oro/30" : "border-black/10 bg-white")}>
      <p className="text-xs text-black/60">{etiqueta}</p>
      {/* Tamaño según el ancho de la tarjeta: "$345.600.000" cabe en 2 columnas de celular. */}
      <p className="cifra text-2xl whitespace-nowrap @min-[10rem]:text-3xl">{valor}</p>
      {detalle && <p className="text-xs text-black/55">{detalle}</p>}
    </div>
  );
}

function Kpis({ reporte }: { reporte: Reporte }) {
  const k = reporte.kpis;
  return (
    <section aria-label="Indicadores" className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
      <Tile etiqueta="Pedidos generados" valor={String(k.generados)} detalle={`${k.cancelados} cancelados`} />
      <Tile
        etiqueta="Completados"
        valor={String(k.completados)}
        detalle={k.tasaCierre != null ? `${k.tasaCierre}% de cierre` : "Sin pedidos"}
      />
      <Tile etiqueta="Vendido" valor={formatCOP(k.vendido)} detalle="en pedidos completados" destacado />
      <Tile
        etiqueta="Estimado pendiente"
        valor={formatCOP(k.estimadoPendiente)}
        detalle={`${k.pendientes} ${k.pendientes === 1 ? "pedido" : "pedidos"} sin cerrar`}
      />
      <Tile etiqueta="Ticket promedio" valor={k.ticketPromedio != null ? formatCOP(k.ticketPromedio) : "—"} detalle="por venta cerrada" />
      <Tile
        etiqueta="Ganancia registrada"
        valor={formatCOP(k.ganancia)}
        detalle={`en ${k.pedidosConGanancia} de ${k.completados} ventas`}
      />
    </section>
  );
}

function Movido({ reporte }: { reporte: Reporte }) {
  return (
    <section aria-labelledby="titulo-movido" className="rounded-2xl border border-black/10 bg-white p-4">
      <h2 id="titulo-movido" className="font-bold">
        Mercancía movida <span className="font-normal text-black/55">(pedidos completados)</span>
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {reporte.movido.map((m) => (
          <div key={m.modalidad}>
            <dt className="text-xs text-black/55">{MODALIDAD_INFO[m.modalidad].plural}</dt>
            <dd className="cifra text-2xl">{m.cantidad}</dd>
            {(m.modalidad === "DOCENA" || m.modalidad === "CAJA") && (
              <dd className="text-xs text-black/50 tabular-nums">{m.pares} pares</dd>
            )}
          </div>
        ))}
        <div className="col-span-2 rounded-xl bg-papel px-3 py-2 sm:col-span-1">
          <dt className="text-xs text-black/55">Total de pares</dt>
          <dd className="cifra text-2xl">{reporte.paresMovidos}</dd>
        </div>
      </dl>
    </section>
  );
}

function TopReferencias({ reporte }: { reporte: Reporte }) {
  const max = Math.max(1, ...reporte.top.map((t) => t.pares));
  return (
    <section aria-labelledby="titulo-top" className="rounded-2xl border border-black/10 bg-white p-4">
      <h2 id="titulo-top" className="font-bold">
        Top 5 referencias más pedidas
      </h2>
      <p className="text-xs text-black/55">Por pares pedidos (sin contar cancelados)</p>
      {reporte.top.length === 0 ? (
        <p className="mt-6 text-sm text-black/55">Sin pedidos en este período.</p>
      ) : (
        <ol className="mt-4 flex flex-col gap-3.5">
          {reporte.top.map((t) => (
            <li key={t.referencia}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="min-w-0 truncate">
                  <span className="font-semibold">{t.nombre}</span>{" "}
                  <span className="text-black/50">{t.referencia}</span>
                </p>
                <p className="shrink-0 text-xs text-black/55">
                  {t.pedidos} {t.pedidos === 1 ? "pedido" : "pedidos"}, {formatCOP(t.ventas)}
                </p>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-3 flex-1">
                  <div className="h-full rounded-r-[4px] bg-[#8f6a07]" style={{ width: `${(t.pares / max) * 100}%` }} />
                </div>
                <span className="w-16 text-right text-sm font-bold tabular-nums">{t.pares} {t.pares === 1 ? "par" : "pares"}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TablaDias({ reporte, rango }: { reporte: Reporte; rango: Rango }) {
  const suma = (c: "generados" | "completados" | "cancelados" | "pendientes" | "vendido" | "estimado" | "paresVendidos") =>
    reporte.filas.reduce((a, f) => a + f[c], 0);
  const celda = "px-3 py-2 text-right tabular-nums";
  return (
    <section aria-labelledby="titulo-tabla" className="min-w-0 rounded-2xl border border-black/10 bg-white">
      <h2 id="titulo-tabla" className="p-4 pb-2 font-bold">
        Resumen por día
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="border-y border-black/10 bg-papel/60 text-xs text-black/60">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-semibold">Día</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Generados</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Completados</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Cancelados</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Pendientes</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Vendido</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Estimado</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Pares</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {reporte.filas.map((f) => (
              <tr key={f.iso} className={f.generados === 0 ? "text-black/35" : undefined}>
                <th scope="row" className="px-3 py-2 text-left font-medium whitespace-nowrap">
                  <Link href={href("dia", f.iso)} className="hover:underline" title={nombreDia(f.dia)}>
                    <span aria-hidden>{nombreDiaCorto(f.dia)}</span>
                    <span className="sr-only">{nombreDia(f.dia)}</span>
                  </Link>
                </th>
                <td className={celda}>{f.generados}</td>
                <td className={celda}>{f.completados}</td>
                <td className={celda}>{f.cancelados}</td>
                <td className={celda}>{f.pendientes}</td>
                <td className={cx(celda, "font-semibold")}>{formatCOP(f.vendido)}</td>
                <td className={celda}>{formatCOP(f.estimado)}</td>
                <td className={celda}>{f.paresVendidos}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-black/15 font-bold">
            <tr>
              <th scope="row" className="px-3 py-2 text-left">
                Total {rango.periodo === "semana" ? "de la semana" : "del mes"}
              </th>
              <td className={celda}>{suma("generados")}</td>
              <td className={celda}>{suma("completados")}</td>
              <td className={celda}>{suma("cancelados")}</td>
              <td className={celda}>{suma("pendientes")}</td>
              <td className={celda}>{formatCOP(suma("vendido"))}</td>
              <td className={celda}>{formatCOP(suma("estimado"))}</td>
              <td className={celda}>{suma("paresVendidos")}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

function TablaPedidos({ reporte }: { reporte: Reporte }) {
  const celda = "px-3 py-2 text-right tabular-nums";
  return (
    <section aria-labelledby="titulo-tabla" className="min-w-0 rounded-2xl border border-black/10 bg-white">
      <h2 id="titulo-tabla" className="p-4 pb-2 font-bold">
        Pedidos del día
      </h2>
      {reporte.pedidos.length === 0 ? (
        <p className="px-4 pb-6 text-sm text-black/55">No entraron pedidos este día.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="border-y border-black/10 bg-papel/60 text-xs text-black/60">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-semibold">Pedido</th>
                <th scope="col" className="px-3 py-2 text-left font-semibold">Hora</th>
                <th scope="col" className="px-3 py-2 text-left font-semibold">Cliente</th>
                <th scope="col" className="px-3 py-2 text-left font-semibold">Estado</th>
                <th scope="col" className="px-3 py-2 text-left font-semibold">Referencias</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Pares</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Estimado</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Valor final</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Ganancia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {reporte.pedidos.map((p) => (
                <tr key={p.numero}>
                  <th scope="row" className="px-3 py-2 text-left font-bold">
                    #{p.numero}
                  </th>
                  <td className="px-3 py-2 whitespace-nowrap">{formatHora(p.creadoAt)}</td>
                  <td className="px-3 py-2">
                    {p.cliente}
                    <span className="block text-xs text-black/50">{p.ciudad}</span>
                  </td>
                  <td className="px-3 py-2">
                    <EstadoBadge estado={p.estado} />
                  </td>
                  <td className="px-3 py-2 text-xs">{p.referencias}</td>
                  <td className={celda}>{p.pares}</td>
                  <td className={celda}>{formatCOP(p.total)}</td>
                  <td className={cx(celda, "font-semibold")}>
                    {p.estado === "COMPLETADO" ? formatCOP(p.valorFinal ?? p.total) : "—"}
                  </td>
                  <td className={celda}>{p.ganancia != null ? formatCOP(p.ganancia) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
