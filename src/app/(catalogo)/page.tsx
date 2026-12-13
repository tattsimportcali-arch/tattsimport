import { Suspense } from "react";
import { CarruselPortada } from "@/modules/portada/CarruselPortada";
import {
  BandaComunidad,
  Beneficios,
  Categorias,
  CategoriasCargando,
  GrillaCargando,
  Lanzamientos,
  QuedateConectado,
  TituloSeccion,
} from "@/modules/portada/secciones";

/**
 * Portada. Lo visual (carrusel, beneficios, títulos) se prerenderiza; los productos y los
 * datos de contacto llegan en streaming dentro de Suspense.
 */
export default function Inicio() {
  return (
    <>
      <CarruselPortada />
      <Beneficios />

      <section aria-labelledby="titulo-lanzamientos" className="mx-auto w-full max-w-6xl px-4 pt-12">
        <TituloSeccion
          id="titulo-lanzamientos"
          inicio="Nuevos"
          destacado="Lanzamientos"
          accion={{ href: "/catalogo", texto: "Ver todos" }}
        />
        <Suspense fallback={<GrillaCargando />}>
          <Lanzamientos />
        </Suspense>
      </section>

      <section id="categorias" aria-labelledby="titulo-categorias" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 pt-14">
        <TituloSeccion
          id="titulo-categorias"
          inicio="Categorías"
          accion={{ href: "/catalogo", texto: "Ver todas" }}
        />
        <Suspense fallback={<CategoriasCargando />}>
          <Categorias />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <QuedateConectado />
      </Suspense>
      <Suspense fallback={<div className="mt-14 h-40 bg-noche" />}>
        <BandaComunidad />
      </Suspense>
    </>
  );
}
