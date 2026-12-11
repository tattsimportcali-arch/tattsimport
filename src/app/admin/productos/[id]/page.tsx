import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, Copy, ExternalLink } from "lucide-react";
import { exigirAdminPagina } from "@/modules/auth/session";
import { ProductoForm } from "@/modules/products/components/ProductoForm";
import { obtenerProductoPanel } from "@/modules/products/queries";

export const metadata: Metadata = { title: "Editar referencia" };

export default function EditarProductoPage({ params }: PageProps<"/admin/productos/[id]">) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <Link href="/admin/productos" className="mb-3 inline-flex items-center gap-1 text-sm text-black/60 hover:text-tinta">
        <ChevronLeft className="size-4" aria-hidden />
        Catálogo
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-black/5" aria-busy="true" />}>
        <Formulario params={params} />
      </Suspense>
    </main>
  );
}

async function Formulario({ params }: { params: PageProps<"/admin/productos/[id]">["params"] }) {
  const { id } = await params;
  await exigirAdminPagina(`/admin/productos/${id}`);
  const producto = await obtenerProductoPanel(id);
  if (!producto) notFound();
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{producto.nombre}</h1>
          <p className="text-sm text-black/55">Ref. {producto.referencia}</p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm font-semibold">
          <Link href={`/admin/productos/nuevo?base=${producto.id}`} className="inline-flex items-center gap-1 underline underline-offset-2">
            <Copy className="size-3.5" aria-hidden />
            Crear otra parecida
          </Link>
          {producto.activo && (
            <Link href={`/producto/${producto.slug}`} target="_blank" className="inline-flex items-center gap-1 underline underline-offset-2">
              Ver en la tienda
              <ExternalLink className="size-3.5" aria-hidden />
            </Link>
          )}
        </div>
      </div>
      <ProductoForm producto={producto} />
    </>
  );
}
