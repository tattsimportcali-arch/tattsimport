"use client";

import { ShoppingBag } from "lucide-react";
import { abrirCarrito } from "../drawer";
import { useCarrito } from "../store";

export function BotonCarrito() {
  const { referencias } = useCarrito();
  return (
    <button
      type="button"
      onClick={abrirCarrito}
      className="relative grid size-11 place-items-center rounded-full bg-realce text-texto transition-colors hover:bg-linea-fuerte"
      aria-label={referencias > 0 ? `Abrir carrito: ${referencias} referencias` : "Abrir carrito (vacío)"}
    >
      <ShoppingBag className="size-5" aria-hidden />
      {referencias > 0 && (
        <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full border-2 border-black bg-oro px-1 text-[11px] leading-4 font-extrabold text-black tabular-nums">
          {referencias}
        </span>
      )}
    </button>
  );
}
