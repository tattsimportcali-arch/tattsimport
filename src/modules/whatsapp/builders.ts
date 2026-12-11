/**
 * Constructores de mensajes y enlaces de WhatsApp.
 *
 * Funciones PURAS: sin base de datos, sin variables de entorno, sin efectos.
 * Todo llega por parámetro, así sirven en servidor y navegador y se prueban sin montar nada.
 *
 * - wa.me/<número>?text=...        → abre el chat de ESE número.
 * - api.whatsapp.com/send?text=... → sin número: WhatsApp deja elegir chats, grupos o listas de difusión.
 *
 * Un enlace de WhatsApp solo puede prellenar TEXTO (no adjunta fotos). Por eso se incluye la
 * URL pública de la foto o del producto: WhatsApp muestra la vista previa con la imagen.
 */
import type { ModalidadVenta, Transportadora } from "@/generated/prisma/enums";
import { curvaATexto, type Curva } from "@/modules/products/curvas";
import { MODALIDAD_INFO } from "@/modules/products/modalidades";
import { TRANSPORTADORA_NOMBRE } from "@/modules/shared/colombia";
import { enUnaLinea, formatCelular, formatCOP } from "@/lib/formato";

// ─── Tipos de entrada ──────────────────────────────────────────────────────────

export type ItemMensaje = {
  referencia: string;
  nombreProducto: string;
  modalidad: ModalidadVenta;
  talla: number | null;
  curva: Curva | null;
  cantidad: number;
  paresTotales: number;
  subtotal: number;
  /** URL absoluta de la foto (para los mensajes a grupos de difusión). */
  imagenUrl?: string | null;
};

export type PedidoMensaje = {
  numero: number;
  clienteNombre: string;
  clienteTelefono: string;
  ciudad: string;
  transportadora: Transportadora | null;
  total: number;
  items: ItemMensaje[];
};

export type ReferenciaMensaje = {
  nombre: string;
  referencia: string;
  tallas: number[];
  /** Precios por modalidad (solo los que se venden). */
  precios: { modalidad: ModalidadVenta; precio: number; paresPorPaquete: number }[];
  imagenUrl: string | null;
  urlProducto: string;
};

// ─── Enlaces base ──────────────────────────────────────────────────────────────

/** Chat directo con un número (formato internacional sin "+", ej. 573001234567). */
export function waMe(telefono: string, texto: string): string {
  return `https://wa.me/${telefono.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
}

/** Sin destinatario: se eligen los chats, grupos o listas de difusión al enviar. */
export function waCompartir(texto: string): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
}

// ─── Fragmentos ────────────────────────────────────────────────────────────────

const primerNombre = (nombre: string) => enUnaLinea(nombre).split(" ")[0] ?? "";

/** "Docena × 2 = 24 pares", "Caja de 18 pares × 1 = 18 pares", "Par × 3" */
export function lineaModalidad(item: Pick<ItemMensaje, "modalidad" | "cantidad" | "paresTotales">): string {
  const porPaquete = Math.max(1, Math.round(item.paresTotales / item.cantidad));
  switch (item.modalidad) {
    case "DOCENA":
      return `Docena × ${item.cantidad} = ${item.paresTotales} pares`;
    case "CAJA":
      return `Caja de ${porPaquete} pares × ${item.cantidad} = ${item.paresTotales} pares`;
    default:
      return `${MODALIDAD_INFO[item.modalidad].etiqueta} × ${item.cantidad}`;
  }
}

function detalleTallas(item: ItemMensaje): string | null {
  if (item.curva && Object.keys(item.curva).length > 0) return `Curva: ${curvaATexto(item.curva)}`;
  return item.talla != null ? `Talla ${item.talla}` : null;
}

function rangoTallas(tallas: number[]): string {
  if (tallas.length === 0) return "";
  const min = Math.min(...tallas);
  const max = Math.max(...tallas);
  return min === max ? `Talla ${min}` : `Tallas ${min} a ${max}`;
}

// ─── 1. Cliente → WhatsApp de Pedidos de Tatts Import ─────────────────────────

export function mensajePedidoClienteATatts(pedido: PedidoMensaje): string {
  const productos = pedido.items
    .map((item, i) => {
      const tallas = detalleTallas(item);
      return [
        `${i + 1}. *${enUnaLinea(item.nombreProducto)}* (Ref. ${enUnaLinea(item.referencia)})`,
        `   ${lineaModalidad(item)}`,
        ...(tallas ? [`   ${tallas}`] : []),
        `   ${formatCOP(item.subtotal)}`,
      ].join("\n");
    })
    .join("\n");

  return [
    "¡Hola Tatts Import! 👋 Quiero hacer este pedido desde el catálogo:",
    "",
    `🧾 *Pedido #${pedido.numero}*`,
    "",
    productos,
    "",
    `💰 *Total estimado: ${formatCOP(pedido.total)}*`,
    "",
    `👤 Nombre: ${enUnaLinea(pedido.clienteNombre)}`,
    `📍 Ciudad: ${enUnaLinea(pedido.ciudad)}`,
    `📱 WhatsApp: ${formatCelular(pedido.clienteTelefono)}`,
    `🚚 Transportadora: ${pedido.transportadora ? TRANSPORTADORA_NOMBRE[pedido.transportadora] : "Sin preferencia"}`,
    "",
    "¿Me confirman disponibilidad y datos de pago? ¡Gracias!",
  ].join("\n");
}

export function linkPedidoClienteATatts(pedido: PedidoMensaje, telefonoTatts: string): string {
  return waMe(telefonoTatts, mensajePedidoClienteATatts(pedido));
}

// ─── 2. Admin → Grupos de difusión de bodegas (conseguir la mercancía) ────────

/**
 * Para buscar la mercancía de un pedido en otras bodegas del centro de Cali.
 * A propósito NO incluye precios de venta ni datos del cliente.
 */
export function mensajeDifusionBusquedaBodegas(items: ItemMensaje[]): string {
  const bloques = items.map((item, i) => {
    const tallas = detalleTallas(item);
    return [
      `${items.length > 1 ? `${i + 1}. ` : ""}*${enUnaLinea(item.nombreProducto)}*`,
      `Ref. ${enUnaLinea(item.referencia)}`,
      lineaModalidad(item),
      ...(tallas ? [tallas] : []),
      ...(item.imagenUrl ? [`📷 ${item.imagenUrl}`] : []),
    ].join("\n");
  });
  return [
    "🔎 *SE BUSCA* (Tatts Import)",
    "",
    bloques.join("\n\n"),
    "",
    "¿Quién lo tiene disponible? Envíenme precio y disponibilidad, por favor 🙏",
  ].join("\n");
}

export function linkDifusionBusquedaBodegas(items: ItemMensaje[]): string {
  return waCompartir(mensajeDifusionBusquedaBodegas(items));
}

/** Buscar una referencia del catálogo en bodegas (sin precios de venta). */
export function mensajeBuscarReferencia(
  ref: Pick<ReferenciaMensaje, "nombre" | "referencia" | "tallas" | "imagenUrl">,
): string {
  return [
    "🔎 *SE BUSCA* (Tatts Import)",
    "",
    `*${enUnaLinea(ref.nombre)}*`,
    `Ref. ${enUnaLinea(ref.referencia)}`,
    rangoTallas(ref.tallas),
    ...(ref.imagenUrl ? [`📷 ${ref.imagenUrl}`] : []),
    "",
    "¿Quién la tiene disponible? Envíenme precio por docena y por caja, por favor 🙏",
  ].join("\n");
}

export function linkBuscarReferencia(ref: Parameters<typeof mensajeBuscarReferencia>[0]): string {
  return waCompartir(mensajeBuscarReferencia(ref));
}

// ─── 3. Admin → Listas de difusión de clientes (ofrecer el catálogo) ──────────

function lineasPrecios(ref: ReferenciaMensaje): string[] {
  return ref.precios.map(({ modalidad, precio, paresPorPaquete }) => {
    const etiqueta =
      modalidad === "DOCENA"
        ? "Docena"
        : modalidad === "CAJA"
          ? `Caja de ${paresPorPaquete}`
          : MODALIDAD_INFO[modalidad].etiqueta;
    return `• ${etiqueta}: ${formatCOP(precio)}`;
  });
}

export function mensajeOfrecerReferencia(ref: ReferenciaMensaje): string {
  return [
    `👟 *${enUnaLinea(ref.nombre)}* (Ref. ${enUnaLinea(ref.referencia)})`,
    rangoTallas(ref.tallas),
    "",
    ...lineasPrecios(ref),
    "",
    `🛒 Pídelo aquí: ${ref.urlProducto}`,
    "Despachamos desde Cali a toda Colombia 🇨🇴",
  ].join("\n");
}

export function linkOfrecerReferencia(ref: ReferenciaMensaje): string {
  return waCompartir(mensajeOfrecerReferencia(ref));
}

/** Novedades del día para las listas de difusión de clientes. */
export function mensajeNovedades(refs: ReferenciaMensaje[], urlCatalogo: string): string {
  const bloques = refs.map((ref) => {
    const desde = ref.precios.reduce(
      (min, p) => Math.min(min, Math.round(p.precio / p.paresPorPaquete)),
      Number.POSITIVE_INFINITY,
    );
    return [
      `👟 *${enUnaLinea(ref.nombre)}* (Ref. ${enUnaLinea(ref.referencia)})`,
      `${rangoTallas(ref.tallas)}${Number.isFinite(desde) ? `. Desde ${formatCOP(desde)} el par` : ""}`,
      ref.urlProducto,
    ].join("\n");
  });
  return [
    "✨ *Novedades de hoy en Tatts Import* ✨",
    "",
    bloques.join("\n\n"),
    "",
    `Mira todo el catálogo: ${urlCatalogo}`,
    "Por unidad, par, docena o caja. Despachos a toda Colombia 🚚",
  ].join("\n");
}

export function linkNovedades(refs: ReferenciaMensaje[], urlCatalogo: string): string {
  return waCompartir(mensajeNovedades(refs, urlCatalogo));
}

// ─── 4. Admin → Cliente (abrir el chat del pedido) ────────────────────────────

export function linkContactoCliente(
  pedido: Pick<PedidoMensaje, "numero" | "clienteNombre" | "clienteTelefono">,
): string {
  return waMe(
    pedido.clienteTelefono,
    `¡Hola ${primerNombre(pedido.clienteNombre)}! 👋 Te escribimos de *Tatts Import* por tu pedido *#${pedido.numero}*.`,
  );
}
