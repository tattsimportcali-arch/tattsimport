import Link from "next/link";
import type { ModalidadVenta } from "@/generated/prisma/enums";
import type { ProductoCatalogo } from "../queries";
import { FotoProducto } from "./FotoProducto";
import { SelectorCompra } from "./SelectorCompra";

export function TarjetaProducto({
  producto,
  modalidad,
  prioridad,
  nuevo,
}: {
  producto: ProductoCatalogo;
  modalidad?: ModalidadVenta;
  prioridad?: boolean;
  nuevo?: boolean;
}) {
  const href = `/producto/${producto.slug}`;
  return (
    <article className="flex w-full flex-col overflow-hidden rounded-2xl border border-linea bg-superficie">
      <Link href={href} className="relative block" tabIndex={-1} aria-hidden>
        <FotoProducto
          imagenId={producto.imagenId}
          nombre={producto.nombre}
          sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
          prioridad={prioridad}
        />
        {nuevo && (
          <span className="sticker absolute top-2 left-2 rounded-md bg-oro px-1.5 py-0.5 font-display text-sm text-black">
            Nuevo
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
        <div className="min-w-0">
          <h3 className="text-[15px] leading-snug font-semibold sm:text-base">
            <Link href={href} className="hover:underline hover:underline-offset-2">
              {producto.nombre}
            </Link>
          </h3>
          <p className="mt-0.5 text-xs text-suave">Ref. {producto.referencia}</p>
        </div>
        <div className="mt-auto">
          <SelectorCompra producto={producto} modalidadInicial={modalidad} />
        </div>
      </div>
    </article>
  );
}
