/**
 * Reglas de las 4 modalidades de venta (puro: lo usan el carrito en el navegador
 * para mostrar precios y el servidor para calcular el total oficial del pedido).
 */
import { ModalidadVenta } from "@/generated/prisma/enums";

export const MODALIDADES = [
  ModalidadVenta.UNIDAD,
  ModalidadVenta.PAR,
  ModalidadVenta.DOCENA,
  ModalidadVenta.CAJA,
] as const;

export const PARES_POR_DOCENA = 12;

type InfoModalidad = {
  etiqueta: string;
  plural: string;
  /** true: se elige una curva de tallas; false: se elige una sola talla. */
  porCurva: boolean;
};

export const MODALIDAD_INFO: Record<ModalidadVenta, InfoModalidad> = {
  UNIDAD: { etiqueta: "Unidad", plural: "Unidades", porCurva: false },
  PAR: { etiqueta: "Par", plural: "Pares", porCurva: false },
  DOCENA: { etiqueta: "Docena", plural: "Docenas", porCurva: true },
  CAJA: { etiqueta: "Caja", plural: "Cajas", porCurva: true },
};

export type ProductoConPrecios = {
  precioUnidad: number | null;
  precioPar: number | null;
  precioDocena: number | null;
  precioCaja: number | null;
  paresPorCaja: number;
};

export function esModalidad(valor: unknown): valor is ModalidadVenta {
  return typeof valor === "string" && (MODALIDADES as readonly string[]).includes(valor);
}

export function precioModalidad(p: ProductoConPrecios, m: ModalidadVenta): number | null {
  switch (m) {
    case "UNIDAD":
      return p.precioUnidad;
    case "PAR":
      return p.precioPar;
    case "DOCENA":
      return p.precioDocena;
    case "CAJA":
      return p.precioCaja;
  }
}

/**
 * Pares físicos que trae 1 unidad de la modalidad.
 * UNIDAD y PAR cuentan como 1 par (son precios distintos para una sola talla).
 */
export function paresPorPaquete(p: Pick<ProductoConPrecios, "paresPorCaja">, m: ModalidadVenta): number {
  switch (m) {
    case "UNIDAD":
    case "PAR":
      return 1;
    case "DOCENA":
      return PARES_POR_DOCENA;
    case "CAJA":
      return p.paresPorCaja;
  }
}

export function modalidadesDisponibles(p: ProductoConPrecios): ModalidadVenta[] {
  return MODALIDADES.filter((m) => precioModalidad(p, m) != null);
}

/** "Docena (12 pares)", "Caja (24 pares)", "Par" */
export function describirModalidad(m: ModalidadVenta, paresPorCaja: number): string {
  if (m === "DOCENA") return `Docena (${PARES_POR_DOCENA} pares)`;
  if (m === "CAJA") return `Caja (${paresPorCaja} pares)`;
  return MODALIDAD_INFO[m].etiqueta;
}

/** Precio por par redondeado, útil para comparar modalidades mayoristas. */
export function precioPorPar(p: ProductoConPrecios, m: ModalidadVenta): number | null {
  const precio = precioModalidad(p, m);
  if (precio == null) return null;
  return Math.round(precio / paresPorPaquete(p, m));
}

/** El menor precio por par entre las modalidades disponibles (para "desde $X / par"). */
export function mejorPrecioPorPar(p: ProductoConPrecios): number | null {
  const precios = modalidadesDisponibles(p)
    .map((m) => precioPorPar(p, m))
    .filter((n): n is number => n != null);
  return precios.length ? Math.min(...precios) : null;
}
