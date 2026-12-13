"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Truck } from "lucide-react";
import { cx } from "@/components/ui/estilos";
import { MODALIDAD_INFO, MODALIDADES } from "@/modules/products/modalidades";
import { TRANSPORTADORA_NOMBRE, TRANSPORTADORAS } from "@/modules/shared/colombia";
import logo from "../../../public/brand/logo-tatts.webp";
import zapatoClaro from "../../../public/hero/zapato-claro.webp";
import zapatoOscuro from "../../../public/hero/zapato-oscuro.webp";
import { Corona, ManchaOro, Salpicado, TrazoOro } from "./decoracion";

const TOTAL = 3;
const INTERVALO_MS = 7000;

/** CTA principal: negro con borde oro en claro, oro macizo en oscuro (como los diseños). */
const cta = cx(
  "mt-6 inline-flex items-center gap-2 rounded-full border-2 border-oro bg-noche px-6 py-3 text-[15px] font-semibold text-white",
  "transition-transform hover:-translate-y-0.5 oscuro:bg-oro oscuro:text-black",
);

/**
 * Carrusel de portada sobre scroll-snap: en el celular se desliza con el dedo; en escritorio
 * hay flechas y puntos. Avanza solo cada 7 s, se detiene al pasar el mouse o enfocar, deja de
 * avanzar para siempre al primer gesto de la persona y no se mueve si pidió menos movimiento.
 */
export function CarruselPortada() {
  const pista = useRef<HTMLDivElement>(null);
  const [activa, setActiva] = useState(0);
  const [automatico, setAutomatico] = useState(true);
  const [enPausa, setEnPausa] = useState(false);

  const ir = useCallback((indice: number) => {
    const el = pista.current;
    if (!el) return;
    const destino = (indice + TOTAL) % TOTAL;
    el.scrollTo({ left: destino * el.clientWidth, behavior: "smooth" });
  }, []);

  // Diapositiva activa según el desplazamiento real (cubre flechas, puntos y dedo).
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    let cuadro = 0;
    const alDesplazar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => setActiva(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1))));
    };
    el.addEventListener("scroll", alDesplazar, { passive: true });
    return () => {
      el.removeEventListener("scroll", alDesplazar);
      cancelAnimationFrame(cuadro);
    };
  }, []);

  useEffect(() => {
    if (!automatico || enPausa) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => {
      if (document.visibilityState === "visible") ir(activa + 1);
    }, INTERVALO_MS);
    return () => window.clearTimeout(t);
  }, [activa, automatico, enPausa, ir]);

  const manual = (indice: number) => {
    setAutomatico(false);
    ir(indice);
  };

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Destacados de Tatts Import"
      className="relative isolate overflow-hidden border-b border-linea bg-fondo"
      onMouseEnter={() => setEnPausa(true)}
      onMouseLeave={() => setEnPausa(false)}
      onFocus={() => setEnPausa(true)}
      onBlur={() => setEnPausa(false)}
      onPointerDown={() => setAutomatico(false)}
    >
      <ArteFondo />

      <div ref={pista} className="fila-desliza flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
        <Diapositiva indice={0} activa={activa}>
          <DiapositivaEstilo />
        </Diapositiva>
        <Diapositiva indice={1} activa={activa}>
          <DiapositivaMayor />
        </Diapositiva>
        <Diapositiva indice={2} activa={activa}>
          <DiapositivaEnvios />
        </Diapositiva>
      </div>

      <button
        type="button"
        onClick={() => manual(activa - 1)}
        aria-label="Diapositiva anterior"
        className="absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 place-items-center rounded-full border border-oro/60 bg-noche text-white transition-colors hover:bg-black md:grid lg:left-5"
      >
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => manual(activa + 1)}
        aria-label="Diapositiva siguiente"
        className="absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 place-items-center rounded-full border border-oro/60 bg-noche text-white transition-colors hover:bg-black md:grid lg:right-5"
      >
        <ChevronRight className="size-5" aria-hidden />
      </button>

      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1">
        {Array.from({ length: TOTAL }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => manual(i)}
            aria-label={`Ir a la diapositiva ${i + 1}`}
            aria-current={i === activa ? "true" : undefined}
            className="grid size-7 place-items-center"
          >
            <span
              className={cx(
                "block size-2.5 rounded-full transition-colors",
                i === activa ? "bg-oro ring-2 ring-black" : "bg-white/90 ring-1 ring-black/50",
              )}
            />
          </button>
        ))}
      </div>
    </section>
  );
}

function Diapositiva({ indice, activa, children }: { indice: number; activa: number; children: React.ReactNode }) {
  return (
    <div
      role="group"
      aria-roledescription="diapositiva"
      aria-label={`${indice + 1} de ${TOTAL}`}
      inert={indice !== activa}
      className="w-full shrink-0 snap-start snap-always"
    >
      {children}
    </div>
  );
}

/** Fondo común: trazos dorados en claro; salpicado de aerosol en oscuro. */
function ArteFondo() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <ManchaOro className="absolute bottom-3 -left-36 w-56 -rotate-12 text-oro md:bottom-8 md:-left-52 md:w-[22rem]" />
      <ManchaOro className="absolute -top-6 -right-20 w-48 rotate-[170deg] text-oro/85 md:w-80" />
      <Salpicado className="absolute top-0 left-0 hidden h-full w-40 text-oro/80 oscuro:block md:w-56" />
      <Corona className="absolute top-10 left-[44%] hidden w-36 -rotate-6 text-black/[0.07] oscuro:text-oro/15 md:block" />
    </div>
  );
}

// ─── 1. Estilo: logo, frase y foto fundida con el fondo ────────────────────────

function DiapositivaEstilo() {
  const mascara =
    "[mask-image:linear-gradient(to_bottom,black_62%,transparent)] md:[mask-image:linear-gradient(to_right,transparent,black_32%)]";
  return (
    <div className="relative md:flex md:min-h-[480px] lg:min-h-[520px] md:items-center">
      <div className="relative aspect-[16/10] md:absolute md:inset-y-0 md:right-0 md:aspect-auto md:w-[54%]">
        <Image
          src={zapatoClaro}
          alt="Sneakers amarillos y blancos de caña alta sobre piso mojado"
          fill
          preload
          sizes="(min-width: 768px) 54vw, 100vw"
          className={cx("object-cover oscuro:hidden", mascara)}
        />
        <Image
          src={zapatoOscuro}
          alt="Sneakers amarillos y blancos de caña alta puestos, con jogger negro"
          fill
          sizes="(min-width: 768px) 54vw, 100vw"
          className={cx("hidden object-cover oscuro:block", mascara)}
        />
      </div>

      <div className="mx-auto w-full max-w-6xl">
        <div className="relative z-10 -mt-16 flex flex-col items-center px-5 pb-14 text-center md:mt-0 md:w-[48%] md:items-start md:px-6 md:py-12 md:pb-16 md:text-left lg:px-4">
          <h1>
            <Image
              src={logo}
              alt="Tatts Import"
              preload
              sizes="(min-width: 768px) 460px, 300px"
              className="h-auto w-[78vw] max-w-[300px] drop-shadow-[0_6px_18px_rgb(0_0_0/0.18)] md:w-full md:max-w-[460px]"
            />
          </h1>
          <p className="mt-3 text-[15px] sm:whitespace-nowrap md:mt-5 lg:text-[21px] xl:text-[24px]">
            <span className="brocha">Sneakers</span>
            <span className="mx-2 text-oro-texto" aria-hidden>
              •
            </span>
            <span className="relative inline-block">
              <span className="brocha text-oro-texto">Streetwear</span>
              <TrazoOro className="absolute -bottom-1.5 left-0 h-2 w-full text-oro" />
            </span>
            <span className="mx-2 text-oro-texto" aria-hidden>
              •
            </span>
            <span className="brocha oscuro:text-oro">Estilo único</span>
          </p>
          <p className="mt-3 text-[15px] text-suave md:text-base">Luce diferente, camina con actitud.</p>
          <Link href="/catalogo" className={cta}>
            Comprar ahora
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── 2. Al por mayor y al detal ────────────────────────────────────────────────

function DiapositivaMayor() {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-14 md:min-h-[480px] md:grid-cols-2 md:gap-8 md:px-16 md:py-12 lg:min-h-[520px]">
      <div className="relative mx-auto w-[50%] max-w-[360px] -rotate-3 md:order-last md:w-[64%]">
        <Image
          src={zapatoOscuro}
          alt=""
          sizes="(min-width: 768px) 360px, 64vw"
          className="aspect-square rounded-2xl border-2 border-black object-cover shadow-[6px_6px_0_0_#000] oscuro:hidden"
        />
        <Image
          src={zapatoClaro}
          alt=""
          sizes="(min-width: 768px) 360px, 64vw"
          className="hidden aspect-square rounded-2xl border-2 border-black object-cover shadow-[6px_6px_0_0_#000] oscuro:block"
        />
        <span className="sticker oro-metal cifra absolute -bottom-4 -left-5 -rotate-6 rounded-lg px-3 py-1 text-xl">
          Docena: 12 pares
        </span>
      </div>
      <div className="text-center md:text-left">
        <h2 className="text-[40px] leading-[0.95] sm:text-5xl md:text-6xl">
          <span className="brocha">Al por mayor</span>{" "}
          <span className="brocha text-oro-texto">y al detal</span>
        </h2>
        <p className="mx-auto mt-4 max-w-[40ch] text-[15px] text-suave md:mx-0 md:text-base">
          Compra por unidad, par, docena o caja y mira el precio al instante en cada referencia.
        </p>
        <ul className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start" aria-label="Modalidades de compra">
          {MODALIDADES.map((m) => (
            <li key={m} className="rounded-lg border-2 border-black bg-oro px-3 py-1 text-sm font-bold text-black">
              {MODALIDAD_INFO[m].etiqueta}
            </li>
          ))}
        </ul>
        <Link href="/catalogo?modalidad=docena" className={cta}>
          Ver precios por docena
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

// ─── 3. Envíos a toda Colombia ─────────────────────────────────────────────────

function DiapositivaEnvios() {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-7 px-5 pt-12 pb-14 md:min-h-[480px] md:grid-cols-2 lg:min-h-[520px] md:px-16 md:py-12">
      <div className="relative mx-auto grid size-40 place-items-center md:order-last md:size-72">
        <Corona className="absolute -top-11 w-24 rotate-6 text-oro md:-top-16 md:w-36" />
        <div className="sticker oro-metal grid size-full place-items-center rounded-full">
          <Truck className="size-20 text-black md:size-32" strokeWidth={1.6} aria-hidden />
        </div>
        <span className="sticker absolute -right-4 bottom-4 rotate-6 rounded-lg bg-noche px-3 py-1 text-sm font-bold text-white">
          Desde Cali
        </span>
      </div>
      <div className="text-center md:text-left">
        <h2 className="text-[40px] leading-[0.95] sm:text-5xl md:text-6xl">
          <span className="brocha">Envíos a toda</span> <span className="brocha text-oro-texto">Colombia</span>
        </h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-[15px] text-suave md:mx-0 md:text-base">
          Despachamos desde el centro de Cali con la transportadora que prefieras y te pasamos la guía por WhatsApp.
        </p>
        <ul className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start" aria-label="Transportadoras">
          {TRANSPORTADORAS.map((t) => (
            <li key={t} className="rounded-full border border-linea-fuerte bg-superficie px-3 py-1 text-sm font-semibold">
              {TRANSPORTADORA_NOMBRE[t]}
            </li>
          ))}
        </ul>
        <Link href="/catalogo#como-pedir" className={cta}>
          Cómo pedir
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
