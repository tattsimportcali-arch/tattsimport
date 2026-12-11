/**
 * Estados del pedido (puro). La venta se negocia y cierra por WhatsApp; aquí solo
 * se registra el resultado. El servidor usa estas reglas para rechazar saltos inválidos.
 */
import { EstadoPedido } from "@/generated/prisma/enums";

export const ESTADOS = [EstadoPedido.PENDIENTE_WPP, EstadoPedido.COMPLETADO, EstadoPedido.CANCELADO] as const;

export const TRANSICIONES: Record<EstadoPedido, readonly EstadoPedido[]> = {
  PENDIENTE_WPP: ["COMPLETADO", "CANCELADO"],
  // Reabrir corrige un clic equivocado sin perder el pedido.
  COMPLETADO: ["PENDIENTE_WPP"],
  CANCELADO: ["PENDIENTE_WPP"],
};

export function puedeTransicionar(desde: EstadoPedido, hacia: EstadoPedido): boolean {
  return TRANSICIONES[desde].includes(hacia);
}

export type Tono = "alerta" | "exito" | "peligro";

export const ESTADO_INFO: Record<EstadoPedido, { etiqueta: string; plural: string; tono: Tono }> = {
  PENDIENTE_WPP: { etiqueta: "Pendiente en WhatsApp", plural: "Pendientes", tono: "alerta" },
  COMPLETADO: { etiqueta: "Completado", plural: "Completados", tono: "exito" },
  CANCELADO: { etiqueta: "Cancelado", plural: "Cancelados", tono: "peligro" },
};

/** Textos para el cliente en la página de su pedido. */
export const ESTADO_PUBLICO: Record<EstadoPedido, { titulo: string; detalle: string }> = {
  PENDIENTE_WPP: {
    titulo: "Pedido recibido",
    detalle: "Te atendemos por WhatsApp para confirmar disponibilidad, pago y envío.",
  },
  COMPLETADO: {
    titulo: "Compra confirmada",
    detalle: "Tu pedido quedó cerrado. ¡Gracias por comprar en Tatts Import!",
  },
  CANCELADO: {
    titulo: "Pedido cancelado",
    detalle: "Este pedido fue cancelado. Si fue un error, escríbenos por WhatsApp.",
  },
};
