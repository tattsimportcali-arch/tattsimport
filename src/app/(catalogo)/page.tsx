import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MessageCircle, Search, Truck, Wallet, X } from "lucide-react";
import type { CategoriaCalzado, ModalidadVenta } from "@/generated/prisma/enums";
import { cx } from "@/components/ui/estilos";
import { formatHora } from "@/lib/formato";
import { CATEGORIA_INFO, CATEGORIAS, categoriaDesdeSlug } from "@/modules/products/categorias";
import { esModalidad, MODALIDAD_INFO, MODALIDADES, precioModalidad } from "@/modules/products/modalidades";
import { listarProductosCatalogo } from "@/modules/products/queries";
import { TarjetaProducto } from "@/modules/products/components/TarjetaProducto";
import { aISO, diaEnColombia, sumarDias } from "@/modules/reports/periodos";
import logo from "../../../public/brand/logo.webp";

const DIAS_NUEVO = 3;

export default function CatalogoPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Portada />
      <section id="catalogo" aria-labelledby="titulo-catalogo" className="scroll-mt-16">
        <h2 id="titulo-catalogo" className="sr-only">
          Catálogo
        </h2>
        <Suspense fallback={<CatalogoCargando />}>
          <Catalogo searchParams={searchParams} />
        </Suspense>
      </section>
      <ComoPedir />
    </>
  );
}

// ─── Portada ───────────────────────────────────────────────────────────────────

function Portada() {
  return (
    <section className="border-b border-black/40 bg-carbon-900">
      <div className="mx-auto grid max-w-6xl items-center gap-5 px-4 py-6 md:grid-cols-[1fr_auto] md:gap-12 md:py-12">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4 md:block">
            <Image src={logo} alt="" width={88} height={88} preload className="sticker size-22 shrink-0 rounded-2xl md:hidden" />
            <h1 className="titulo-oro text-[2.1rem] leading-[1.05] text-balance sm:text-5xl md:text-6xl lg:text-7xl">
              Calzado al por mayor y al detal
            </h1>
          </div>
          <p className="max-w-[48ch] text-[15px] leading-relaxed text-carbon-300 sm:text-base">
            Bodega en el centro de Cali. Elige si compras por unidad, par, docena o caja, arma tu pedido y lo
            terminamos contigo por WhatsApp.
          </p>
          <ul className="flex flex-col gap-2 text-sm text-hueso sm:text-[15px]">
            <li className="flex items-start gap-2.5">
              <Truck className="mt-0.5 size-4 shrink-0 text-oro" aria-hidden />
              Enviamos a toda Colombia con Inter Rapidísimo, Servientrega, Coordinadora o Envía
            </li>
            <li className="flex items-start gap-2.5">
              <Wallet className="mt-0.5 size-4 shrink-0 text-oro" aria-hidden />
              Pagas por Nequi, Bancolombia o Daviplata
            </li>
            <li className="flex items-start gap-2.5">
              <MessageCircle className="mt-0.5 size-4 shrink-0 text-oro" aria-hidden />
              Disponibilidad y pago se confirman por WhatsApp
            </li>
          </ul>
        </div>
        <Image
          src={logo}
          alt="Logo de Tatts Import"
          width={320}
          height={320}
          preload
          sizes="320px"
          className="sticker hidden rounded-[28px] md:block"
        />
      </div>
    </section>
  );
}

// ─── Catálogo: búsqueda + filtros + grilla ─────────────────────────────────────

type Filtros = { q?: string; categoria?: CategoriaCalzado; modalidad?: ModalidadVenta };

function hrefFiltros(f: Filtros): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.categoria) p.set("categoria", CATEGORIA_INFO[f.categoria].slug);
  if (f.modalidad) p.set("modalidad", f.modalidad.toLowerCase());
  const q = p.toString();
  return q ? `/?${q}#catalogo` : "/#catalogo";
}

/** Sin tildes y en minúscula: "Niño" encuentra "nino", "TI-1001" encuentra "ti1001". */
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

async function Catalogo({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const sp = await searchParams;
  // Esta parte usa la hora actual ("Nuevo", "actualizado hoy"): se resuelve en cada solicitud.
  await connection();
  const productos = await listarProductosCatalogo();

  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const categoria = categoriaDesdeSlug(sp.categoria);
  const modalidadParam = typeof sp.modalidad === "string" ? sp.modalidad.toUpperCase() : undefined;
  const modalidad = esModalidad(modalidadParam) ? modalidadParam : undefined;
  const busqueda = normalizar(q);

  const visibles = productos.filter(
    (p) =>
      (!categoria || p.categoria === categoria) &&
      (!modalidad || precioModalidad(p, modalidad) != null) &&
      (!busqueda || normalizar(`${p.nombre} ${p.referencia}`).includes(busqueda)),
  );

  // Frescura del catálogo (se calcula por solicitud, en hora de Colombia).
  const ahora = new Date();
  const hoy = aISO(diaEnColombia(ahora));
  const ayer = aISO(sumarDias(diaEnColombia(ahora), -1));
  const ultima = productos.reduce<Date | null>((max, p) => (!max || p.updatedAt > max ? p.updatedAt : max), null);
  const diaUltima = ultima ? aISO(diaEnColombia(ultima)) : null;
  const limiteNuevo = ahora.getTime() - DIAS_NUEVO * 24 * 60 * 60 * 1000;

  return (
    <>
      <div className="sticky top-16 z-10 border-b border-black/40 bg-carbon-850/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 py-3">
          <form action="/" role="search" className="relative mx-4">
            {categoria && <input type="hidden" name="categoria" value={CATEGORIA_INFO[categoria].slug} />}
            {modalidad && <input type="hidden" name="modalidad" value={modalidad.toLowerCase()} />}
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-carbon-400" aria-hidden />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Buscar por nombre o referencia"
              aria-label="Buscar en el catálogo"
              enterKeyHint="search"
              className="h-11 w-full rounded-xl border border-carbon-600 bg-carbon-950 pr-10 pl-10 text-hueso placeholder:text-carbon-400 focus:border-oro focus:outline-none"
            />
            {q && (
              <Link
                href={hrefFiltros({ categoria, modalidad })}
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-carbon-300 hover:bg-carbon-800"
                aria-label="Borrar búsqueda"
              >
                <X className="size-4" aria-hidden />
              </Link>
            )}
          </form>
          <nav aria-label="Filtros del catálogo" className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
            <ul className="fila-desliza flex gap-2 overflow-x-auto px-4" aria-label="Categoría">
              <li>
                <Chip href={hrefFiltros({ q, modalidad })} activo={!categoria}>
                  Todo
                </Chip>
              </li>
              {CATEGORIAS.map((c) => (
                <li key={c}>
                  <Chip href={hrefFiltros({ q, categoria: c, modalidad })} activo={categoria === c}>
                    {CATEGORIA_INFO[c].etiqueta}
                  </Chip>
                </li>
              ))}
            </ul>
            <ul className="fila-desliza flex gap-1 overflow-x-auto px-4 md:ml-auto" aria-label="Modalidad de venta">
              <li>
                <Chip href={hrefFiltros({ q, categoria })} activo={!modalidad} variante="modalidad">
                  Todas
                </Chip>
              </li>
              {MODALIDADES.map((m) => (
                <li key={m}>
                  <Chip href={hrefFiltros({ q, categoria, modalidad: m })} activo={modalidad === m} variante="modalidad">
                    {MODALIDAD_INFO[m].etiqueta}
                  </Chip>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-4">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-carbon-300">
          <p aria-live="polite">
            {visibles.length} {visibles.length === 1 ? "referencia" : "referencias"}
            {q && <> para “{q}”</>}
            {(q || categoria || modalidad) && (
              <Link href="/#catalogo" className="ml-2 text-oro underline underline-offset-2">
                Quitar filtros
              </Link>
            )}
          </p>
          {ultima && (
            <p>
              Catálogo actualizado{" "}
              {diaUltima === hoy ? "hoy" : diaUltima === ayer ? "ayer" : `el ${ultima.toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "long" })}`}
              , {formatHora(ultima)}
            </p>
          )}
        </div>

        {visibles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-carbon-600 px-6 py-12 text-center">
            <p className="font-display text-2xl">No encontramos referencias</p>
            <p className="mt-2 text-sm text-carbon-300">
              {q ? "Revisa el nombre o la referencia, o prueba otra categoría." : "Prueba otra categoría o modalidad."}
            </p>
            <Link href="/#catalogo" className="mt-5 inline-block text-oro underline underline-offset-2">
              Ver todo el catálogo
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {visibles.map((p, i) => (
              <li key={p.id} className="flex">
                <TarjetaProducto
                  producto={p}
                  modalidad={modalidad}
                  prioridad={i < 2}
                  nuevo={p.createdAt.getTime() > limiteNuevo}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Chip({
  href,
  activo,
  children,
  variante = "categoria",
}: {
  href: string;
  activo: boolean;
  children: React.ReactNode;
  variante?: "categoria" | "modalidad";
}) {
  return (
    <Link
      href={href}
      aria-current={activo ? "true" : undefined}
      className={cx(
        "inline-flex h-9 items-center px-4 text-sm font-semibold whitespace-nowrap transition-colors",
        variante === "categoria" ? "rounded-full" : "rounded-lg",
        activo
          ? "border-2 border-black bg-oro text-black"
          : "border-2 border-transparent bg-carbon-800 text-hueso hover:bg-carbon-700",
      )}
    >
      {children}
    </Link>
  );
}

function CatalogoCargando() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-32" aria-busy="true" aria-label="Cargando catálogo">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="overflow-hidden rounded-2xl bg-carbon-800">
            <div className="aspect-square animate-pulse bg-carbon-700" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 rounded bg-carbon-700" />
              <div className="h-16 rounded bg-carbon-700" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Cómo pedir (secuencia real: por eso va numerada) ─────────────────────────

const PASOS = [
  { titulo: "Elige y agrega", texto: "En cada zapato eliges unidad, par, docena o caja y ves el precio al instante." },
  { titulo: "Envía tu pedido", texto: "En el carrito pones tu nombre, ciudad y WhatsApp. Se abre WhatsApp con todo el detalle." },
  { titulo: "Confirmamos y pagas", texto: "Te confirmamos disponibilidad y el total por WhatsApp. Pagas por Nequi, Bancolombia o Daviplata." },
  { titulo: "Despachamos", texto: "Enviamos con tu transportadora y te pasamos el número de guía." },
];

function ComoPedir() {
  return (
    <section aria-labelledby="titulo-como-pedir" className="mx-auto max-w-6xl px-4 pt-16">
      <h2 id="titulo-como-pedir" className="font-display text-3xl text-hueso">
        Cómo pedir
      </h2>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PASOS.map((paso, i) => (
          <li key={paso.titulo} className="flex gap-3 rounded-2xl bg-carbon-900 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-black bg-oro font-display text-lg text-black">
              {i + 1}
            </span>
            <div>
              <h3 className="font-semibold">{paso.titulo}</h3>
              <p className="mt-1 text-sm leading-relaxed text-carbon-300">{paso.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
