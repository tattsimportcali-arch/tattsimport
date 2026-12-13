import { CategoriaCalzado } from "@/generated/prisma/enums";

export const CATEGORIAS = [
  CategoriaCalzado.DAMA,
  CategoriaCalzado.CABALLERO,
  CategoriaCalzado.NINO,
  CategoriaCalzado.DEPORTIVO,
  CategoriaCalzado.CASUAL,
] as const;

/** `slug` es lo que va en la URL del catálogo: /catalogo?categoria=nino */
export const CATEGORIA_INFO: Record<CategoriaCalzado, { etiqueta: string; slug: string }> = {
  DAMA: { etiqueta: "Dama", slug: "dama" },
  CABALLERO: { etiqueta: "Caballero", slug: "caballero" },
  NINO: { etiqueta: "Niño", slug: "nino" },
  DEPORTIVO: { etiqueta: "Deportivo", slug: "deportivo" },
  CASUAL: { etiqueta: "Casual", slug: "casual" },
};

export function esCategoria(valor: unknown): valor is CategoriaCalzado {
  return typeof valor === "string" && (CATEGORIAS as readonly string[]).includes(valor);
}

export function categoriaDesdeSlug(slug: unknown): CategoriaCalzado | undefined {
  if (typeof slug !== "string") return undefined;
  return CATEGORIAS.find((c) => CATEGORIA_INFO[c].slug === slug);
}

/** Tallas típicas por categoría (atajo en el formulario; siempre se pueden ajustar). */
const rango = (desde: number, hasta: number) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

export const TALLAS_TIPICAS: Record<CategoriaCalzado, number[]> = {
  DAMA: rango(35, 40),
  CABALLERO: rango(38, 43),
  NINO: rango(27, 34),
  DEPORTIVO: rango(36, 43),
  CASUAL: rango(36, 42),
};
