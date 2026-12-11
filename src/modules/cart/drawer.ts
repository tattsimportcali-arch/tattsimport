/** Estado abierto/cerrado del carrito lateral (compartido entre header, barra y tarjetas). */
import { useSyncExternalStore } from "react";

let abierto = false;
const oyentes = new Set<() => void>();
const emitir = () => oyentes.forEach((f) => f());

export function abrirCarrito() {
  abierto = true;
  emitir();
}

export function cerrarCarrito() {
  abierto = false;
  emitir();
}

export function useCarritoAbierto(): boolean {
  return useSyncExternalStore(
    (cb) => {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
    () => abierto,
    () => false,
  );
}
