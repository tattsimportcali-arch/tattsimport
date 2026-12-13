import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, CreditCard, Headset, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import type { CategoriaCalzado } from "@/generated/prisma/enums";
import { cx } from "@/components/ui/estilos";
import { CATEGORIA_INFO } from "@/modules/products/categorias";
import { TarjetaProducto } from "@/modules/products/components/TarjetaProducto";
import { listarProductosCatalogo } from "@/modules/products/queries";
import zapatoOscuro from "../../../public/hero/zapato-oscuro.webp";
import { Corona, Salpicado, TrazoOro } from "./decoracion";
import { IconoRed } from "./IconoRed";
import { enlaceNovedades, redesSociales } from "./redes";

const contenedor = "mx-auto w-full max-w-6xl px-4";

// ─── Título de sección (brocha, segunda palabra en oro, subrayado y acción) ────

export function TituloSeccion({
  id,
  inicio,
  destacado,
  accion,
}: {
  id: string;
  inicio: string;
  /** Segunda palabra en oro (opcional). Sin ella, el subrayado va bajo `inicio`. */
  destacado?: string;
  accion?: { href: string; texto: string };
}) {
  const subrayado = <TrazoOro className="absolute -bottom-2 left-1 h-2 w-[96%] text-oro" />;
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div className="flex min-w-0 flex-1 items-end gap-5">
        <h2 id={id} className="min-w-0 text-[24px] leading-[1.1] min-[400px]:text-[28px] sm:text-4xl sm:leading-none">
          {destacado ? (
            <>
              <span className="brocha">{inicio}</span>{" "}
              <span className="relative inline-block">
                <span className="brocha text-oro-texto">{destacado}</span>
                {subrayado}
              </span>
            </>
          ) : (
            <span className="relative inline-block">
              <span className="brocha">{inicio}</span>
              {subrayado}
            </span>
          )}
        </h2>
        <TrazoOro className="mb-1 hidden h-1.5 max-w-60 flex-1 text-oro/80 md:block" />
      </div>
      {accion && (
        <Link
          href={accion.href}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-oro px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-oro hover:text-black"
        >
          {accion.texto}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

// ─── Franja de beneficios ──────────────────────────────────────────────────────

const BENEFICIOS = [
  { Icono: Truck, linea1: "Envíos", linea2: "a todo el país" },
  { Icono: ShieldCheck, linea1: "Compra", linea2: "segura" },
  { Icono: CreditCard, linea1: "Múltiples", linea2: "medios de pago" },
  { Icono: Headset, linea1: "Atención", linea2: "personalizada" },
];

export function Beneficios() {
  return (
    <section aria-label="Por qué comprar en Tatts Import" className={cx(contenedor, "pt-6")}>
      <ul className="grid grid-cols-2 gap-y-4 rounded-2xl border border-linea bg-superficie px-3 py-4 oscuro:border-oro/25 md:grid-cols-4 md:divide-x md:divide-linea-fuerte md:py-5">
        {BENEFICIOS.map(({ Icono, linea1, linea2 }) => (
          <li key={linea1} className="flex items-center justify-center gap-3 px-2">
            <Icono className="size-8 shrink-0 text-texto oscuro:text-oro" strokeWidth={1.6} aria-hidden />
            <p className="text-[13px] leading-tight font-medium sm:text-sm">
              {linea1}
              <br />
              <span className="text-suave">{linea2}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ─── Nuevos lanzamientos (las referencias más recientes) ──────────────────────

const CANTIDAD_LANZAMIENTOS = 8;

export async function Lanzamientos() {
  await connection(); // datos de la base: se resuelven al pedir la página, no en la build
  const productos = await listarProductosCatalogo();
  const recientes = [...productos]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, CANTIDAD_LANZAMIENTOS);

  if (recientes.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-linea-fuerte px-6 py-12 text-center text-suave">
        Muy pronto nuevas referencias. Escríbenos por WhatsApp y te contamos qué llegó.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {recientes.map((p) => (
        <li key={p.id} className="flex">
          <TarjetaProducto producto={p} />
        </li>
      ))}
    </ul>
  );
}

export function GrillaCargando({ cantidad = 4 }: { cantidad?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: cantidad }, (_, i) => (
        <li key={i} className="overflow-hidden rounded-2xl border border-linea bg-superficie">
          <div className="aspect-square animate-pulse bg-realce" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-3/4 rounded bg-realce" />
            <div className="h-16 rounded bg-realce" />
          </div>
        </li>
      ))}
    </ul>
  );
}

// ─── Categorías: Dama, Caballero, Niños (foto de su referencia más reciente) ───

const CATEGORIAS_PORTADA: Array<{ categoria: CategoriaCalzado; etiqueta: string }> = [
  { categoria: "DAMA", etiqueta: "Dama" },
  { categoria: "CABALLERO", etiqueta: "Caballero" },
  { categoria: "NINO", etiqueta: "Niños" },
];

export async function Categorias() {
  await connection();
  const productos = await listarProductosCatalogo();
  const datos = CATEGORIAS_PORTADA.map(({ categoria, etiqueta }) => {
    const deLaCategoria = productos
      .filter((p) => p.categoria === categoria)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return {
      etiqueta,
      href: `/catalogo?categoria=${CATEGORIA_INFO[categoria].slug}`,
      total: deLaCategoria.length,
      imagenId: deLaCategoria.find((p) => p.imagenId)?.imagenId ?? null,
    };
  });

  return (
    <ul className="grid grid-cols-3 gap-2.5 sm:gap-4">
      {datos.map((c) => (
        <li key={c.etiqueta}>
          <Link
            href={c.href}
            className="group relative isolate flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-2xl border border-linea-fuerte bg-noche p-2.5 text-white sm:aspect-[16/10] sm:p-5 oscuro:border-oro/30"
          >
            {c.imagenId ? (
              <Image
                src={`/api/imagenes/${c.imagenId}`}
                alt=""
                fill
                sizes="(min-width: 640px) 33vw, 34vw"
                className="-z-10 object-cover opacity-55 grayscale transition duration-300 group-hover:scale-105 group-hover:opacity-70 group-hover:grayscale-0"
              />
            ) : (
              <Corona className="absolute top-1/2 left-1/2 -z-10 w-1/2 -translate-x-1/2 -translate-y-2/3 text-oro/20" />
            )}
            <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <span className="brocha text-[15px] sm:text-3xl">{c.etiqueta}</span>
            <span className="mt-1 flex items-center gap-1 text-[11px] text-white/80 sm:text-sm">
              {c.total === 0 ? "Próximamente" : `${c.total} ${c.total === 1 ? "referencia" : "referencias"}`}
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function CategoriasCargando() {
  return (
    <ul className="grid grid-cols-3 gap-2.5 sm:gap-4" aria-busy="true" aria-label="Cargando categorías">
      {CATEGORIAS_PORTADA.map((c) => (
        <li key={c.categoria} className="aspect-[3/4] animate-pulse rounded-2xl bg-realce sm:aspect-[16/10]" />
      ))}
    </ul>
  );
}

// ─── ¡Quédate conectado! (novedades por WhatsApp) ─────────────────────────────

export async function QuedateConectado() {
  await connection(); // el número viene de variables de entorno
  return (
    <section aria-labelledby="titulo-conectado" className={cx(contenedor, "pt-14")}>
      <div className="relative isolate flex flex-col items-center gap-5 overflow-hidden rounded-2xl border border-oro/30 bg-noche px-5 py-8 text-center text-white md:flex-row md:gap-8 md:py-6 md:pr-64 md:pl-8 md:text-left">
        <Corona className="w-16 shrink-0 -rotate-12 text-oro md:w-20" />
        <div className="flex-1">
          <h2 id="titulo-conectado" className="text-3xl leading-none md:text-4xl">
            <span className="brocha">¡Quédate</span> <span className="brocha text-oro">conectado!</span>
          </h2>
          <p className="mt-2 text-sm text-white/75 md:text-[15px]">
            Recibe nuestras novedades y ofertas directo en tu WhatsApp.
          </p>
        </div>
        <a
          href={enlaceNovedades()}
          target="_blank"
          rel="noopener noreferrer"
          className="sticker oro-metal inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
        >
          <MessageCircle className="size-4" aria-hidden />
          Quiero recibir novedades
        </a>
        <Image
          src={zapatoOscuro}
          alt=""
          sizes="256px"
          className="absolute top-0 right-0 -z-10 hidden h-full w-64 object-cover [mask-image:linear-gradient(to_right,transparent,black_45%)] md:block"
        />
      </div>
    </section>
  );
}

// ─── Banda "Más que una tienda, una comunidad" + redes ─────────────────────────

export async function BandaComunidad() {
  await connection();
  const redes = redesSociales();
  const hayRedes = redes.some((r) => r.nombre !== "WhatsApp");
  return (
    <section aria-label="Comunidad Tatts Import" className="relative isolate mt-14 overflow-hidden border-y-2 border-black bg-noche text-white">
      <Salpicado className="absolute inset-y-0 left-[22%] -z-10 hidden w-40 text-oro/50 md:block" />
      <div className={cx(contenedor, "flex flex-col items-center gap-5 py-7 md:flex-row md:gap-8 md:py-5")}>
        <p className="oro-metal -rotate-2 rounded-xl border-2 border-black px-5 py-1 font-display text-5xl text-black shadow-[4px_4px_0_0_#000] md:text-6xl">
          Tatt&apos;s
        </p>
        <p className="flex flex-1 items-center justify-center gap-3 text-center text-2xl leading-tight md:text-3xl">
          <span>
            <span className="brocha">Más que una tienda,</span>{" "}
            <span className="brocha text-oro">una comunidad</span>
          </span>
          <Corona className="hidden w-12 shrink-0 text-oro sm:block" />
        </p>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-oro px-4 py-1.5 text-sm font-bold text-black">
            {hayRedes ? "Síguenos en redes" : "Escríbenos"}
          </span>
          <ul className="flex gap-2">
            {redes.map((r) => (
              <li key={r.nombre}>
                <a
                  href={r.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={r.nombre}
                  title={r.nombre}
                  className="grid size-10 place-items-center rounded-full border border-white/25 transition-colors hover:border-oro hover:text-oro"
                >
                  <IconoRed nombre={r.nombre} className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
