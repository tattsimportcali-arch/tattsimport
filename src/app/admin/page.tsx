import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { BarChart3, Search } from "lucide-react";
import { campoPanel, cx } from "@/components/ui/estilos";
import { getEnv } from "@/config/env";
import { formatCOP, formatFechaHora } from "@/lib/formato";
import { exigirAdminPagina } from "@/modules/auth/session";
import { PedidoCard, type PedidoVista } from "@/modules/orders/components/PedidoCard";
import {
  contarPedidosPanel,
  FILTROS,
  leerFiltro,
  listarPedidosPanel,
  type FiltroPedidos,
  type PedidoPanel,
} from "@/modules/orders/queries";
import { rangoHoy } from "@/modules/reports/periodos";
import { obtenerReporte } from "@/modules/reports/queries";

export const metadata: Metadata = { title: "Pedidos" };

const ETIQUETA_FILTRO: Record<FiltroPedidos, string> = {
  HOY: "Hoy",
  PENDIENTES: "Pendientes",
  COMPLETADOS: "Completados",
  CANCELADOS: "Cancelados",
  TODOS: "Todos",
};

export default function PedidosPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-5">
      <Suspense fallback={<PanelCargando />}>
        <Pedidos searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Pedidos({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await exigirAdminPagina("/admin");
  await connection(); // "hoy" depende de la hora actual
  const sp = await searchParams;
  const filtro = leerFiltro(sp.ver);
  const busqueda = typeof sp.q === "string" ? sp.q : "";

  const hoy = rangoHoy();
  const [pedidos, conteo, reporteHoy] = await Promise.all([
    listarPedidosPanel(filtro, busqueda),
    contarPedidosPanel(),
    obtenerReporte(hoy, false),
  ]);
  const k = reporteHoy.kpis;
  const siteUrl = getEnv().SITE_URL;

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="titulo-hoy" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 id="titulo-hoy" className="font-display text-3xl">
            {hoy.titulo}
          </h1>
          <Link href="/admin/reportes" className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-2">
            <BarChart3 className="size-4" aria-hidden />
            Ver reportes
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Dato etiqueta="Pedidos de hoy" valor={String(k.generados)} detalle={`${k.completados} ${k.completados === 1 ? "completado" : "completados"}`} />
          <Dato etiqueta="Pendientes (todos)" valor={String(conteo.PENDIENTES)} detalle="por atender en WhatsApp" destacado={conteo.PENDIENTES > 0} />
          <Dato etiqueta="Vendido hoy" valor={formatCOP(k.vendido)} detalle={k.completados === 1 ? "1 venta cerrada" : `${k.completados} ventas cerradas`} />
          <Dato etiqueta="Estimado pendiente hoy" valor={formatCOP(k.estimadoPendiente)} detalle={`${k.pendientes} sin cerrar`} />
        </div>
      </section>

      <div className="flex flex-col gap-3">
        <nav aria-label="Filtrar pedidos" className="fila-desliza -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {FILTROS.map((f) => (
            <Pestana key={f} filtro={f} actual={filtro} busqueda={busqueda} cuenta={conteo[f]} />
          ))}
        </nav>
        <form role="search" className="relative sm:max-w-sm" action="/admin">
          <input type="hidden" name="ver" value={filtro} />
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-black/40" aria-hidden />
          <input
            name="q"
            type="search"
            defaultValue={busqueda}
            placeholder="Número, cliente, celular o ciudad"
            aria-label="Buscar pedidos"
            className={cx(campoPanel, "pl-9")}
          />
        </form>
      </div>

      {pedidos.length === 0 ? (
        <SinPedidos filtro={filtro} busqueda={busqueda} />
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]">
          {pedidos.map((p) => (
            <li key={p.id} className="min-w-0">
              <PedidoCard pedido={aVista(p)} siteUrl={siteUrl} />
            </li>
          ))}
        </ul>
      )}
      {pedidos.length === 100 && (
        <p className="text-center text-sm text-black/55">Se muestran los 100 más recientes. Usa la búsqueda para encontrar otros.</p>
      )}
    </div>
  );
}

/** Solo lo que la tarjeta necesita, con la fecha ya formateada en hora de Colombia. */
function aVista(p: PedidoPanel): PedidoVista {
  return {
    id: p.id,
    numero: p.numero,
    estado: p.estado,
    creado: formatFechaHora(p.createdAt),
    clienteNombre: p.clienteNombre,
    clienteTelefono: p.clienteTelefono,
    ciudad: p.ciudad,
    transportadora: p.transportadora,
    total: p.total,
    valorFinal: p.valorFinal,
    ganancia: p.ganancia,
    items: p.items.map((i) => ({
      id: i.id,
      referencia: i.referencia,
      nombreProducto: i.nombreProducto,
      modalidad: i.modalidad,
      talla: i.talla,
      curva: i.curva,
      cantidad: i.cantidad,
      paresTotales: i.paresTotales,
      subtotal: i.subtotal,
      imagenId: i.producto?.imagenId ?? null,
    })),
  };
}

function Dato({ etiqueta, valor, detalle, destacado }: { etiqueta: string; valor: string; detalle: string; destacado?: boolean }) {
  return (
    <div className={cx("rounded-xl border px-3.5 py-2.5", destacado ? "border-black bg-oro/30" : "border-black/10 bg-white")}>
      <p className="text-xs text-black/60">{etiqueta}</p>
      <p className="cifra text-2xl">{valor}</p>
      <p className="text-xs text-black/50">{detalle}</p>
    </div>
  );
}

function Pestana({
  filtro,
  actual,
  busqueda,
  cuenta,
}: {
  filtro: FiltroPedidos;
  actual: FiltroPedidos;
  busqueda: string;
  cuenta: number;
}) {
  const params = new URLSearchParams();
  if (filtro !== "HOY") params.set("ver", filtro);
  if (busqueda) params.set("q", busqueda);
  const href = params.size ? `/admin?${params}` : "/admin";
  const activa = filtro === actual;
  return (
    <Link
      href={href}
      aria-current={activa ? "page" : undefined}
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold whitespace-nowrap",
        activa ? "border-black bg-tinta text-white" : "border-black/10 bg-white hover:border-black/30",
      )}
    >
      {ETIQUETA_FILTRO[filtro]}
      <span
        className={cx(
          "rounded-full px-1.5 text-xs tabular-nums",
          activa ? "bg-oro text-black" : cuenta > 0 ? "bg-black/10" : "text-black/35",
        )}
      >
        {cuenta}
      </span>
    </Link>
  );
}

function SinPedidos({ filtro, busqueda }: { filtro: FiltroPedidos; busqueda: string }) {
  const titulo = busqueda
    ? "Sin resultados"
    : filtro === "HOY"
      ? "Hoy aún no hay pedidos"
      : filtro === "PENDIENTES"
        ? "No hay pedidos pendientes"
        : "No hay pedidos aquí";
  return (
    <div className="rounded-2xl border border-dashed border-black/20 bg-white px-6 py-12 text-center">
      <p className="font-display text-2xl">{titulo}</p>
      <p className="mt-1 text-sm text-black/60">
        {busqueda
          ? `Nada coincide con "${busqueda}". Prueba con el número de pedido o el celular.`
          : "Los pedidos que envíen desde el catálogo aparecen aquí como Pendientes en WhatsApp."}
      </p>
      {(busqueda || filtro !== "PENDIENTES") && (
        <Link href="/admin?ver=PENDIENTES" className="mt-4 inline-block text-sm font-semibold underline underline-offset-2">
          Ver pendientes
        </Link>
      )}
    </div>
  );
}

function PanelCargando() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Cargando pedidos">
      <div className="h-9 w-64 animate-pulse rounded bg-black/5" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-black/5" />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-black/5" />
        ))}
      </div>
    </div>
  );
}
