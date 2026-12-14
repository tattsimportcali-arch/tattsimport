import { z } from "zod";
import { MODALIDADES, type Modalidad } from "@/modules/products/modalidades";
import { TALLA_MAX, TALLA_MIN } from "@/modules/products/curvas";
import { TRANSPORTADORAS } from "@/modules/shared/colombia";
import { normalizarCelularCO } from "@/lib/formato";

export const idSchema = z.string().trim().min(1).max(40);

export const itemCarritoSchema = z.object({
  productoId: idSchema,
  // Un navegador con la versión anterior de la página aún puede mandar "UNIDAD":
  // en calzado es un par, así que se recibe como tal en vez de rechazar el pedido.
  modalidad: z.enum(["UNIDAD", ...MODALIDADES]).transform((m): Modalidad => (m === "UNIDAD" ? "PAR" : m)),
  talla: z.number().int().min(TALLA_MIN).max(TALLA_MAX).nullable(),
  curva: z.record(z.string().regex(/^\d{1,2}$/), z.number().int().min(0).max(500)).nullable(),
  cantidad: z.number().int().min(1, "Mínimo 1").max(500, "Máximo 500 por referencia"),
});

export const clienteSchema = z.object({
  nombre: z.string().trim().min(3, "Escribe tu nombre completo").max(80),
  telefono: z
    .string()
    .trim()
    .transform((valor, ctx) => {
      const normalizado = normalizarCelularCO(valor);
      if (!normalizado) {
        ctx.addIssue({ code: "custom", message: "Escribe un celular colombiano válido, ej: 300 123 4567" });
        return z.NEVER;
      }
      return normalizado;
    }),
  ciudad: z.string().trim().min(2, "Escribe la ciudad de destino").max(60),
  /** Opcional: "" = sin preferencia. */
  transportadora: z
    .union([z.enum(TRANSPORTADORAS), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
});

export const crearPedidoSchema = z.object({
  claveIdempotencia: z.uuid(),
  cliente: clienteSchema,
  items: z.array(itemCarritoSchema).min(1, "El carrito está vacío").max(40, "Máximo 40 líneas por pedido"),
  /** Honeypot: campo invisible que solo llenan los bots. */
  sitioWeb: z.string().optional(),
});

export type CrearPedidoInput = z.input<typeof crearPedidoSchema>;
export type CampoCliente = keyof z.infer<typeof clienteSchema>;

const pesosOpcionales = (min: number) =>
  z.number().int("Debe ser un valor en pesos").min(min).max(1_500_000_000).nullable();

/** Cierre de la venta: ambos opcionales. La ganancia puede ser negativa (venta a pérdida). */
export const cierreSchema = z.object({
  valorFinal: pesosOpcionales(0),
  ganancia: pesosOpcionales(-1_500_000_000),
});
