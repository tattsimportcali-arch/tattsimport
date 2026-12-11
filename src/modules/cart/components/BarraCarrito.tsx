"use client";

import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { formatCOP } from "@/lib/formato";
import { abrirCarrito } from "../drawer";
import { useCarrito } from "../store";

/** Barra fija inferior con el resumen del carrito (se oculta en la página del pedido enviado). */
export function BarraCarrito() {
  const ruta = usePathname();
  const { referencias, pares, total, version } = useCarrito();
  if (referencias === 0 || ruta.startsWith("/pedido")) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={abrirCarrito}
        key={version}
        className="sticker oro-metal pointer-events-auto mx-auto flex w-full max-w-xl items-center gap-3 rounded-2xl px-4 py-3 text-left motion-safe:animate-[rebote_320ms_var(--ease-salida)]"
      >
        <ShoppingBag className="size-5 shrink-0" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="font-bold">Ver carrito</span>
          <span className="truncate text-xs">
            {referencias} {referencias === 1 ? "referencia" : "referencias"}, {pares} {pares === 1 ? "par" : "pares"}
          </span>
        </span>
        <span className="cifra text-xl">{formatCOP(total)}</span>
      </button>
    </div>
  );
}
