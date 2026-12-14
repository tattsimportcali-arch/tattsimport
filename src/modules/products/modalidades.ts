/**
 * Reglas de las modalidades de venta (puro: lo usan el carrito en el navegador
 * para mostrar precios y el servidor para calcular el total oficial del pedido).
 *
 * En calzado una unidad ES un par: el detal se vende por PAR (una talla) y el mayor
 * por DOCENA o CAJA (curva de tallas).
 */
import { ModalidadVenta } from "@/generated/prisma/enums";

/** Modalidades que se venden hoy, en el orden en que se muestran. */
export const MODALIDADES = [ModalidadVenta.PAR, ModalidadVenta.DOCENA, ModalidadVenta.CAJA] as const;
export type Modalidad = (typeof MODALIDADES)[number];

export const PARES_POR_DOCENA = 12;

type InfoModalidad = {
  etiqueta: string;
  plural: string;
  /** true: se elige una curva de tallas; false: se elige una sola talla. */
  porCurva: boolean;
};

export const MODALIDAD_INFO: Record<ModalidadVenta, InfoModalidad> = {
  // Solo para leer pedidos viejos mientras el valor siga en la base de datos.
  UNIDAD: { etiqueta: "Par", plural: "Pares", porCurva: false },
  PAR: { etiqueta: "Par", plural: "Pares", porCurva: false },
  DOCENA: { etiqueta: "Docena", plural: "Docenas", porCurva: true },
  CAJA: { etiqueta: "Caja", plural: "Cajas", porCurva: true },
};

export type ProductoConPrecios = {
  precioPar: number | null;
  precioDocena: number | null;
  precioCaja: number | null;
  paresPorCaja: number;
};

export function esModalidad(valor: unknown): valor is Modalidad {
  return typeof valor === "string" && (MODALIDADES as readonly string[]).includes(valor);
}

export function precioModalidad(p: ProductoConPrecios, m: Modalidad): number | null {
  switch (m) {
    case "PAR":
      return p.precioPar;
    case "DOCENA":
      return p.precioDocena;
    case "CAJA":
      return p.precioCaja;
  }
}

/** Pares físicos que trae 1 paquete de la modalidad. */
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

export function modalidadesDisponibles(p: ProductoConPrecios): Modalidad[] {
  return MODALIDADES.filter((m) => precioModalidad(p, m) != null);
}

/** "Docena (12 pares)", "Caja (24 pares)", "Par" */
export function describirModalidad(m: ModalidadVenta, paresPorCaja: number): string {
  if (m === "DOCENA") return `Docena (${PARES_POR_DOCENA} pares)`;
  if (m === "CAJA") return `Caja (${paresPorCaja} pares)`;
  return MODALIDAD_INFO[m].etiqueta;
}

/** Precio por par redondeado, útil para comparar modalidades mayoristas. */
export function precioPorPar(p: ProductoConPrecios, m: Modalidad): number | null {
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
