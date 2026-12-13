import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { CATEGORIA_INFO } from "@/modules/products/categorias";
import { FotoProducto } from "@/modules/products/components/FotoProducto";
import { SelectorCompra } from "@/modules/products/components/SelectorCompra";
import { obtenerProductoPorSlug } from "@/modules/products/queries";

export async function generateMetadata({ params }: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await obtenerProductoPorSlug(slug);
  if (!p) return { title: "Referencia no encontrada" };
  return {
    title: p.nombre,
    description:
      p.descripcion ?? `${p.nombre}, referencia ${p.referencia}. Por unidad, par, docena o caja en Tatts Import, Cali.`,
    // La foto del producto es la vista previa cuando se comparte el enlace por WhatsApp.
    openGraph: p.imagenId ? { images: [{ url: `/api/imagenes/${p.imagenId}`, alt: p.nombre }] } : undefined,
  };
}

export default function ProductoPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 md:py-8">
      <Link href="/catalogo" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-suave hover:text-texto">
        <ChevronLeft className="size-4" aria-hidden />
        Catálogo
      </Link>
      <Suspense fallback={<DetalleCargando />}>
        <Detalle params={params} />
      </Suspense>
    </div>
  );
}

async function Detalle({ params }: { params: PageProps<"/producto/[slug]">["params"] }) {
  const { slug } = await params;
  const p = await obtenerProductoPorSlug(slug);
  if (!p) notFound();

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-10">
      <FotoProducto
        imagenId={p.imagenId}
        nombre={p.nombre}
        sizes="(min-width: 768px) 50vw, 100vw"
        prioridad
        className="rounded-3xl md:sticky md:top-24 md:self-start"
      />
      <div className="flex flex-col gap-5">
        <div>
          <p className="text-sm font-semibold text-oro-texto">{CATEGORIA_INFO[p.categoria].etiqueta}</p>
          <h1 className="mt-1 font-display text-4xl leading-tight sm:text-5xl">{p.nombre}</h1>
          <p className="mt-1 text-sm text-suave">
            Ref. {p.referencia}. Tallas {p.tallas[0]} a {p.tallas[p.tallas.length - 1]}.
          </p>
          {p.descripcion && <p className="mt-4 max-w-[60ch] leading-relaxed text-suave">{p.descripcion}</p>}
        </div>
        <div className="rounded-3xl border border-linea bg-superficie p-4 sm:p-5">
          <SelectorCompra producto={p} variante="pagina" />
        </div>
      </div>
    </div>
  );
}

function DetalleCargando() {
  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-10" aria-busy="true" aria-label="Cargando referencia">
      <div className="aspect-square animate-pulse rounded-3xl bg-realce" />
      <div className="space-y-3">
        <div className="h-10 w-3/4 rounded bg-realce" />
        <div className="h-4 w-1/3 rounded bg-realce" />
        <div className="mt-6 h-72 rounded-3xl bg-superficie" />
      </div>
    </div>
  );
}
