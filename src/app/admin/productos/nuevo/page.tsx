import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { exigirAdminPagina } from "@/modules/auth/session";
import { ProductoForm } from "@/modules/products/components/ProductoForm";
import { obtenerProductoPanel } from "@/modules/products/queries";

export const metadata: Metadata = { title: "Nueva referencia" };

export default function NuevoProductoPage({ searchParams }: PageProps<"/admin/productos/nuevo">) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <Link href="/admin/productos" className="mb-3 inline-flex items-center gap-1 text-sm text-black/60 hover:text-tinta">
        <ChevronLeft className="size-4" aria-hidden />
        Catálogo
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-black/5" aria-busy="true" />}>
        <Formulario searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Formulario({ searchParams }: { searchParams: PageProps<"/admin/productos/nuevo">["searchParams"] }) {
  await exigirAdminPagina("/admin/productos/nuevo");
  const sp = await searchParams;
  // ?base=<id>: "Crear otra parecida" (o "Guardar y crear otra") usa esa referencia como plantilla.
  const plantilla = typeof sp.base === "string" ? await obtenerProductoPanel(sp.base) : null;
  const recienCreada = typeof sp.creada === "string" ? sp.creada : null;

  return (
    <>
      <h1 className="font-display text-3xl">Nueva referencia</h1>
      {plantilla && (
        <p className="mt-1 mb-4 text-sm text-black/60">
          Copiando categoría, tallas, curvas y precios de <strong>{plantilla.nombre}</strong>. Pon nombre, código y foto.
        </p>
      )}
      {recienCreada && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          {recienCreada} quedó guardada y ya está en la tienda.
        </p>
      )}
      <div className={plantilla || recienCreada ? "" : "mt-5"}>
        <ProductoForm key={plantilla?.id ?? "nueva"} plantilla={plantilla ?? undefined} />
      </div>
    </>
  );
}
