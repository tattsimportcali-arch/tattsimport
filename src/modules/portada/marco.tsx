import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { CreditCard, MessageCircle, Search, ShieldCheck, Truck } from "lucide-react";
import { getEnv } from "@/config/env";
import { cx } from "@/components/ui/estilos";
import { formatCelular } from "@/lib/formato";
import { BotonCarrito } from "@/modules/cart/components/BotonCarrito";
import { BotonTema } from "@/modules/tema/BotonTema";
import { waMe } from "@/modules/whatsapp/builders";
import logo from "../../../public/brand/logo-tatts.webp";
import { Corona } from "./decoracion";
import { IconoRed } from "./IconoRed";
import { redesSociales } from "./redes";

const contenedor = "mx-auto w-full max-w-6xl px-4";

export const NAVEGACION = [
  { href: "/", texto: "Inicio" },
  { href: "/catalogo", texto: "Catálogo" },
  { href: "/catalogo?categoria=dama", texto: "Dama" },
  { href: "/catalogo?categoria=caballero", texto: "Caballero" },
  { href: "/catalogo?categoria=nino", texto: "Niños" },
];

export function LogoTienda({ className, prioridad }: { className?: string; prioridad?: boolean }) {
  return (
    <Link href="/" aria-label="Tatts Import, inicio" className="shrink-0">
      <Image src={logo} alt="" preload={prioridad} sizes="120px" className={cx("h-11 w-auto", className)} />
    </Link>
  );
}

// ─── Barra superior negra (igual en los dos modos) ─────────────────────────────

export function BarraSuperior({ redes }: { redes: React.ReactNode }) {
  return (
    <div className="bg-noche text-[12px] text-white/85">
      <div className={cx(contenedor, "flex h-9 items-center justify-between gap-4")}>
        <ul className="flex flex-1 items-center justify-center gap-4 sm:gap-6 md:justify-center">
          <li className="flex items-center gap-1.5">
            <Truck className="size-3.5 text-oro" aria-hidden />
            Envíos a todo el país
          </li>
          <li className="flex items-center gap-1.5 border-white/20 sm:border-l sm:pl-6">
            <ShieldCheck className="size-3.5 text-oro" aria-hidden />
            Compra segura
          </li>
          <li className="hidden items-center gap-1.5 border-l border-white/20 pl-6 md:flex">
            <CreditCard className="size-3.5 text-oro" aria-hidden />
            Todos los medios de pago
          </li>
        </ul>
        <div className="hidden sm:block">{redes}</div>
      </div>
    </div>
  );
}

/** Iconos de redes de la barra superior (dependen de variables de entorno). */
export async function RedesBarra() {
  await connection();
  return (
    <ul className="flex items-center gap-1">
      {redesSociales().map((r) => (
        <li key={r.nombre}>
          <a
            href={r.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={r.nombre}
            title={r.nombre}
            className="grid size-7 place-items-center rounded-full hover:text-oro"
          >
            <IconoRed nombre={r.nombre} className="size-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}

// ─── Encabezado fijo: logo, navegación, buscar, modo y carrito ────────────────

export function Encabezado() {
  return (
    <header className="sticky top-0 z-20 border-b border-linea bg-fondo/95 backdrop-blur supports-[backdrop-filter]:bg-fondo/85">
      <div className={cx(contenedor, "flex h-16 items-center gap-4")}>
        <LogoTienda prioridad />
        <nav aria-label="Principal" className="mx-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {NAVEGACION.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="rounded-full px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-realce"
                >
                  {n.texto}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/catalogo#buscar"
            aria-label="Buscar en el catálogo"
            className="grid size-11 place-items-center rounded-full bg-realce text-texto transition-colors hover:bg-linea-fuerte"
          >
            <Search className="size-5" aria-hidden />
          </Link>
          <BotonTema />
          <BotonCarrito />
        </div>
      </div>
      {/* En el celular, las categorías quedan a un toque en una fila deslizable. */}
      <nav aria-label="Categorías" className="border-t border-linea md:hidden">
        <ul className="fila-desliza flex gap-1 overflow-x-auto px-3 py-1.5">
          {NAVEGACION.slice(1).map((n) => (
            <li key={n.href}>
              <Link href={n.href} className="block rounded-full px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap hover:bg-realce">
                {n.texto}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

// ─── Pie de página ─────────────────────────────────────────────────────────────

export function PieDePagina({ contacto }: { contacto: React.ReactNode }) {
  return (
    <footer className="relative isolate overflow-hidden border-t border-linea bg-fondo">
      <Corona className="absolute right-6 bottom-16 -z-10 hidden w-64 -rotate-12 text-black/[0.05] oscuro:text-oro/10 md:block" />
      <div className={cx(contenedor, "grid gap-8 py-10 md:grid-cols-[1.3fr_1fr_1fr]")}>
        <div>
          <LogoTienda className="h-20" />
          <p className="mt-3 max-w-[34ch] text-sm text-suave">
            Bodega de calzado en el centro de Cali. Al por mayor y al detal, con envíos a toda Colombia.
          </p>
        </div>
        <nav aria-labelledby="titulo-informacion">
          <h2 id="titulo-informacion" className="text-sm font-bold">
            Información
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-suave">
            {NAVEGACION.slice(1).map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-texto hover:underline">
                  {n.texto}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/catalogo#como-pedir" className="hover:text-texto hover:underline">
                Cómo pedir
              </Link>
            </li>
          </ul>
        </nav>
        <div>
          <h2 className="text-sm font-bold">Contáctanos</h2>
          {contacto}
        </div>
      </div>
      <div className="bg-noche text-white/70">
        <div className={cx(contenedor, "flex items-center justify-between gap-4 py-4 pb-24 text-xs md:pb-4")}>
          <p>Tatts Import. Pedidos por WhatsApp.</p>
          <Corona className="w-7 text-oro" />
        </div>
      </div>
    </footer>
  );
}

export async function ContactoPie() {
  await connection();
  const { WHATSAPP_PEDIDOS } = getEnv();
  const redes = redesSociales().filter((r) => r.nombre !== "WhatsApp");
  return (
    <ul className="mt-3 space-y-2.5 text-sm">
      <li>
        <a
          href={waMe(WHATSAPP_PEDIDOS, "¡Hola Tatts Import! Tengo una pregunta sobre el catálogo.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 font-semibold hover:text-oro-texto"
        >
          <MessageCircle className="size-4 text-whatsapp" aria-hidden />
          {formatCelular(WHATSAPP_PEDIDOS)}
        </a>
      </li>
      {redes.map((r) => (
        <li key={r.nombre}>
          <a href={r.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-oro-texto">
            <IconoRed nombre={r.nombre} className="size-4" />
            {r.nombre}
          </a>
        </li>
      ))}
    </ul>
  );
}
