import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Search, X } from "lucide-react";
import type { CategoriaCalzado, ModalidadVenta } from "@/generated/prisma/enums";
import { cx } from "@/components/ui/estilos";
import { formatHora } from "@/lib/formato";
import { TrazoOro } from "@/modules/portada/decoracion";
import { GrillaCargando } from "@/modules/portada/secciones";
import { CATEGORIA_INFO, CATEGORIAS, categoriaDesdeSlug } from "@/modules/products/categorias";
import { esModalidad, MODALIDAD_INFO, MODALIDADES, precioModalidad } from "@/modules/products/modalidades";
import { listarProductosCatalogo } from "@/modules/products/queries";
import { TarjetaProducto } from "@/modules/products/components/TarjetaProducto";
import { aISO, diaEnColombia, sumarDias } from "@/modules/reports/periodos";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Sneakers y calzado de dama, caballero y niños por par, docena o caja. Bodega en Cali.",
};

const DIAS_NUEVO = 3;
/** Las categorías principales siempre se muestran; las demás, solo si tienen referencias. */
const PRINCIPALES: CategoriaCalzado[] = ["DAMA", "CABALLERO", "NINO"];
const ETIQUETA: Record<CategoriaCalzado, string> = {
  ...Object.fromEntries(CATEGORIAS.map((c) => [c, CATEGORIA_INFO[c].etiqueta])),
  NINO: "Niños",
} as Record<CategoriaCalzado, string>;

export default function CatalogoPage({ searchParams }: PageProps<"/catalogo">) {
  return (
    <>
      <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-2">
        <h1 className="text-4xl leading-none sm:text-5xl">
          <span className="relative inline-block">
            <span className="brocha">Catálogo</span>
            <TrazoOro className="absolute -bottom-2 left-1 h-2 w-[96%] text-oro" />
          </span>
        </h1>
      </div>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 pt-28">
            <GrillaCargando />
          </div>
        }
      >
        <Catalogo searchParams={searchParams} />
      </Suspense>
      <ComoPedir />
    </>
  );
}

// ─── Búsqueda + filtros + grilla ───────────────────────────────────────────────

type Filtros = { q?: string; categoria?: CategoriaCalzado; modalidad?: ModalidadVenta };

function hrefFiltros(f: Filtros): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.categoria) p.set("categoria", CATEGORIA_INFO[f.categoria].slug);
  if (f.modalidad) p.set("modalidad", f.modalidad.toLowerCase());
  const q = p.toString();
  return q ? `/catalogo?${q}` : "/catalogo";
}

/** Sin tildes y en minúscula: "Niño" encuentra "nino", "TI-1001" encuentra "ti1001". */
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

async function Catalogo({ searchParams }: { searchParams: PageProps<"/catalogo">["searchParams"] }) {
  const sp = await searchParams;
  // Usa la hora actual ("Nuevo", "actualizado hoy"): se resuelve en cada solicitud.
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
  const categoriasChip = CATEGORIAS.filter(
    (c) => PRINCIPALES.includes(c) || c === categoria || productos.some((p) => p.categoria === c),
  );
  // Docena y Caja aparecen cuando alguna referencia tiene ese precio. Si todo se vende
  // solo por par, filtrar por modalidad no aporta nada y la fila se oculta.
  const modalidadesChip = MODALIDADES.filter(
    (m) => m === modalidad || productos.some((p) => precioModalidad(p, m) != null),
  );
  const mostrarModalidades = modalidad != null || modalidadesChip.length > 1;

  const ahora = new Date();
  const hoy = aISO(diaEnColombia(ahora));
  const ayer = aISO(sumarDias(diaEnColombia(ahora), -1));
  const ultima = productos.reduce<Date | null>((max, p) => (!max || p.updatedAt > max ? p.updatedAt : max), null);
  const diaUltima = ultima ? aISO(diaEnColombia(ultima)) : null;
  const limiteNuevo = ahora.getTime() - DIAS_NUEVO * 24 * 60 * 60 * 1000;

  return (
    <>
      <div className="z-10 border-b border-linea bg-fondo/95 backdrop-blur md:sticky md:top-16">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 py-3">
          <form action="/catalogo" role="search" className="relative mx-4">
            {categoria && <input type="hidden" name="categoria" value={CATEGORIA_INFO[categoria].slug} />}
            {modalidad && <input type="hidden" name="modalidad" value={modalidad.toLowerCase()} />}
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-suave" aria-hidden />
            <input
              id="buscar"
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Buscar por nombre o referencia"
              aria-label="Buscar en el catálogo"
              enterKeyHint="search"
              className="h-11 w-full scroll-mt-40 rounded-xl border border-linea-fuerte bg-superficie pr-10 pl-10 text-texto placeholder:text-suave focus:border-oro focus:outline-none"
            />
            {q && (
              <Link
                href={hrefFiltros({ categoria, modalidad })}
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-suave hover:bg-realce"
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
              {categoriasChip.map((c) => (
                <li key={c}>
                  <Chip href={hrefFiltros({ q, categoria: c, modalidad })} activo={categoria === c}>
                    {ETIQUETA[c]}
                  </Chip>
                </li>
              ))}
            </ul>
            {mostrarModalidades && (
              <ul className="fila-desliza flex gap-1 overflow-x-auto px-4 md:ml-auto" aria-label="Modalidad de venta">
                <li>
                  <Chip href={hrefFiltros({ q, categoria })} activo={!modalidad} variante="modalidad">
                    Todas
                  </Chip>
                </li>
                {modalidadesChip.map((m) => (
                  <li key={m}>
                    <Chip href={hrefFiltros({ q, categoria, modalidad: m })} activo={modalidad === m} variante="modalidad">
                      {MODALIDAD_INFO[m].etiqueta}
                    </Chip>
                  </li>
                ))}
              </ul>
            )}
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-4">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-suave">
          <p aria-live="polite">
            {visibles.length} {visibles.length === 1 ? "referencia" : "referencias"}
            {q && <> para “{q}”</>}
            {(q || categoria || modalidad) && (
              <Link href="/catalogo" className="ml-2 font-semibold text-oro-texto underline underline-offset-2">
                Quitar filtros
              </Link>
            )}
          </p>
          {ultima && (
            <p>
              Catálogo actualizado{" "}
              {diaUltima === hoy
                ? "hoy"
                : diaUltima === ayer
                  ? "ayer"
                  : `el ${ultima.toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "long" })}`}
              , {formatHora(ultima)}
            </p>
          )}
        </div>

        {visibles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-linea-fuerte px-6 py-12 text-center">
            <p className="font-display text-2xl">No encontramos referencias</p>
            <p className="mt-2 text-sm text-suave">
              {q
                ? "Revisa el nombre o la referencia, o prueba otra categoría."
                : productos.length === 0
                  ? "Estamos cargando el catálogo. Escríbenos por WhatsApp y te contamos qué hay."
                  : "Prueba otra categoría o modalidad."}
            </p>
            {productos.length > 0 && (
              <Link href="/catalogo" className="mt-5 inline-block font-semibold text-oro-texto underline underline-offset-2">
                Ver todo el catálogo
              </Link>
            )}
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
          : "border-2 border-transparent bg-realce text-texto hover:bg-linea-fuerte",
      )}
    >
      {children}
    </Link>
  );
}

// ─── Cómo pedir (secuencia real: por eso va numerada) ─────────────────────────

const PASOS = [
  { titulo: "Elige y agrega", texto: "En cada zapato eliges talla y modalidad (par, docena o caja) y ves el precio al instante." },
  { titulo: "Envía tu pedido", texto: "En el carrito pones tu nombre, ciudad y WhatsApp. Se abre WhatsApp con todo el detalle." },
  { titulo: "Confirmamos y pagas", texto: "Te confirmamos disponibilidad y el total por WhatsApp. Pagas por Nequi, Bancolombia o Daviplata." },
  { titulo: "Despachamos", texto: "Enviamos con tu transportadora y te pasamos el número de guía." },
];

function ComoPedir() {
  return (
    <section id="como-pedir" aria-labelledby="titulo-como-pedir" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-16 pb-6">
      <h2 id="titulo-como-pedir" className="text-3xl leading-none">
        <span className="brocha">Cómo</span> <span className="brocha text-oro-texto">pedir</span>
      </h2>
      <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PASOS.map((paso, i) => (
          <li key={paso.titulo} className="flex gap-3 rounded-2xl border border-linea bg-superficie p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-black bg-oro font-display text-lg text-black">
              {i + 1}
            </span>
            <div>
              <h3 className="font-semibold">{paso.titulo}</h3>
              <p className="mt-1 text-sm leading-relaxed text-suave">{paso.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
