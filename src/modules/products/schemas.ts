import { z } from "zod";
import { parsearPesos } from "@/lib/formato";
import { CATEGORIAS } from "./categorias";
import { leerCurva, TALLA_MAX, TALLA_MIN } from "./curvas";

const PRECIO_MAXIMO = 100_000_000;

export { PRECIO_MAXIMO };

/** Campo de precio del formulario: "" → null (modalidad no disponible); "150.000" → 150000. */
const precio = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (v == null || v.trim() === "") return null;
    const n = parsearPesos(v);
    if (n == null || n <= 0 || n > PRECIO_MAXIMO) {
      ctx.addIssue({ code: "custom", message: "Precio inválido" });
      return z.NEVER;
    }
    return n;
  });

const curvaJson = z
  .string()
  .optional()
  .transform((v, ctx) => {
    try {
      return leerCurva(v ? JSON.parse(v) : {});
    } catch {
      ctx.addIssue({ code: "custom", message: "Curva inválida" });
      return z.NEVER;
    }
  });

export const productoFormSchema = z.object({
  id: z.string().trim().max(40).optional().transform((v) => v || null),
  nombre: z.string().trim().min(2, "Escribe el nombre").max(80, "Máximo 80 caracteres"),
  referencia: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase().replace(/\s+/g, "-"))
    .pipe(
      z
        .string()
        .min(2, "Escribe la referencia")
        .max(30, "Máximo 30 caracteres")
        .regex(/^[A-Z0-9-]+$/, "Solo letras, números y guiones"),
    ),
  categoria: z.enum(CATEGORIAS, { error: "Elige la categoría" }),
  descripcion: z
    .string()
    .trim()
    .max(600, "Máximo 600 caracteres")
    .optional()
    .transform((v) => v || null),
  precioUnidad: precio,
  precioPar: precio,
  precioDocena: precio,
  precioCaja: precio,
  paresPorCaja: z.coerce
    .number({ error: "Número de pares inválido" })
    .int("Número de pares inválido")
    .min(2, "Mínimo 2 pares")
    .max(120, "Máximo 120 pares"),
  tallas: z
    .array(z.coerce.number().int().min(TALLA_MIN).max(TALLA_MAX))
    .min(1, "Elige al menos una talla")
    .transform((t) => [...new Set(t)].sort((a, b) => a - b)),
  curvaDocena: curvaJson,
  curvaCaja: curvaJson,
  activo: z.boolean(),
  /** "otra" = guardar y seguir creando referencias parecidas. */
  intencion: z.enum(["guardar", "otra"]).optional().catch("guardar"),
});

export type ProductoForm = z.infer<typeof productoFormSchema>;
export type CampoProducto = keyof ProductoForm | "imagen" | "precios";

/** FormData → objeto plano para zod. */
export function leerFormularioProducto(fd: FormData) {
  const texto = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : undefined;
  };
  return {
    id: texto("id"),
    nombre: texto("nombre") ?? "",
    referencia: texto("referencia") ?? "",
    categoria: texto("categoria") ?? "",
    intencion: texto("intencion"),
    descripcion: texto("descripcion"),
    precioUnidad: texto("precioUnidad"),
    precioPar: texto("precioPar"),
    precioDocena: texto("precioDocena"),
    precioCaja: texto("precioCaja"),
    paresPorCaja: texto("paresPorCaja") ?? "12",
    tallas: fd.getAll("tallas").filter((v): v is string => typeof v === "string"),
    curvaDocena: texto("curvaDocena"),
    curvaCaja: texto("curvaCaja"),
    activo: fd.get("activo") === "on",
  };
}

/** Edición rápida del catálogo: visibilidad y precios de varias referencias a la vez. */
const precioRapido = z.number().int().min(1).max(PRECIO_MAXIMO).nullable();

export const cambiosRapidosSchema = z
  .array(
    z.object({
      id: z.string().trim().min(1).max(40),
      activo: z.boolean(),
      precioUnidad: precioRapido,
      precioPar: precioRapido,
      precioDocena: precioRapido,
      precioCaja: precioRapido,
    }),
  )
  .min(1, "No hay cambios para guardar")
  .max(500);

export type CambioRapido = z.infer<typeof cambiosRapidosSchema>[number];
