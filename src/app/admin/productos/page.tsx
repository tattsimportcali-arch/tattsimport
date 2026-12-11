import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Plus, Sparkles } from "lucide-react";
import { btnPanelPrimario, btnPanelSecundario, cx } from "@/components/ui/estilos";
import { getEnv } from "@/config/env";
import { exigirAdminPagina } from "@/modules/auth/session";
import { aReferenciaMensaje } from "@/modules/orders/mappers";
import { EdicionRapida, type FilaRapida } from "@/modules/products/components/EdicionRapida";
import { listarProductosPanel } from "@/modules/products/queries";
import { aISO, diaEnColombia } from "@/modules/reports/periodos";
import { linkNovedades } from "@/modules/whatsapp/builders";

export const metadata: Metadata = { title: "Catálogo" };

export default function CatalogoAdminPage({ searchParams }: PageProps<"/admin/productos">) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-5">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-black/5" aria-busy="true" />}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/admin/productos">["searchParams"] }) {
  await exigirAdminPagina("/admin/productos");
  await connection(); // "nuevas hoy" depende de la hora actual
  const sp = await searchParams;
  const productos = await listarProductosPanel();
  const siteUrl = getEnv().SITE_URL;

  const hoy = aISO(diaEnColombia(new Date()));
  const filas: FilaRapida[] = productos.map((p) => ({
    id: p.id,
    slug: p.slug,
    nombre: p.nombre,
    referencia: p.referencia,
    categoria: p.categoria,
    imagenId: p.imagenId,
    activo: p.activo,
    tallas: p.tallas,
    paresPorCaja: p.paresPorCaja,
    precioUnidad: p.precioUnidad,
    precioPar: p.precioPar,
    precioDocena: p.precioDocena,
    precioCaja: p.precioCaja,
    creadaHoy: aISO(diaEnColombia(p.createdAt)) === hoy,
    lineasPedido: p.lineasPedido,
  }));

  const novedades = productos.filter((p) => p.activo && aISO(diaEnColombia(p.createdAt)) === hoy);
  const enlaceNovedades = novedades.length
    ? linkNovedades(novedades.slice(0, 15).map((p) => aReferenciaMensaje(p, siteUrl)), siteUrl)
    : null;
  const guardada = typeof sp.guardado === "string" ? sp.guardado : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Catálogo</h1>
          <p className="text-sm text-black/60">
            Actualiza precios y lo que está disponible hoy. Los cambios se ven en la tienda al guardar.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {enlaceNovedades ? (
            <a href={enlaceNovedades} target="_blank" rel="noopener noreferrer" className={btnPanelSecundario}>
              <Sparkles className="size-4 text-emerald-700" aria-hidden />
              Compartir novedades de hoy ({novedades.length})
            </a>
          ) : (
            <span className={cx(btnPanelSecundario, "cursor-default opacity-50")} title="Crea referencias hoy para compartirlas">
              <Sparkles className="size-4" aria-hidden />
              Sin novedades hoy
            </span>
          )}
          <Link href="/admin/productos/nuevo" className={btnPanelPrimario}>
            <Plus className="size-4" strokeWidth={3} aria-hidden />
            Nueva referencia
          </Link>
        </div>
      </div>

      {guardada && (
        <p role="status" className="rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          Referencia {guardada} guardada. La tienda ya muestra los cambios.
        </p>
      )}

      {filas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/20 bg-white px-6 py-12 text-center">
          <p className="font-display text-2xl">Aún no hay referencias</p>
          <p className="mt-1 text-sm text-black/60">Crea la primera para que aparezca en el catálogo.</p>
        </div>
      ) : (
        <EdicionRapida productos={filas} siteUrl={siteUrl} />
      )}
    </div>
  );
}
