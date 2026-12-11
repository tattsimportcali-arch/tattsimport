/**
 * Adaptadores puros: datos de base de datos → entrada de los builders de WhatsApp.
 * Mantienen los builders desacoplados de Prisma.
 */
import type { ModalidadVenta, Transportadora } from "@/generated/prisma/enums";
import type { Curva } from "@/modules/products/curvas";
import {
  modalidadesDisponibles,
  paresPorPaquete,
  precioModalidad,
  type ProductoConPrecios,
} from "@/modules/products/modalidades";
import type { ItemMensaje, PedidoMensaje, ReferenciaMensaje } from "@/modules/whatsapp/builders";

type ItemBase = {
  referencia: string;
  nombreProducto: string;
  modalidad: ModalidadVenta;
  talla: number | null;
  curva: Curva | null;
  cantidad: number;
  paresTotales: number;
  subtotal: number;
  imagenId?: string | null;
};

type PedidoBase = {
  numero: number;
  clienteNombre: string;
  clienteTelefono: string;
  ciudad: string;
  transportadora: Transportadora | null;
  total: number;
  items: ItemBase[];
};

const sinBarraFinal = (url: string) => url.replace(/\/+$/, "");

export function urlImagen(siteUrl: string, imagenId: string | null | undefined): string | null {
  return imagenId ? `${sinBarraFinal(siteUrl)}/api/imagenes/${imagenId}` : null;
}

export function aItemMensaje(item: ItemBase, siteUrl?: string): ItemMensaje {
  return {
    referencia: item.referencia,
    nombreProducto: item.nombreProducto,
    modalidad: item.modalidad,
    talla: item.talla,
    curva: item.curva,
    cantidad: item.cantidad,
    paresTotales: item.paresTotales,
    subtotal: item.subtotal,
    imagenUrl: siteUrl ? urlImagen(siteUrl, item.imagenId) : null,
  };
}

export function aPedidoMensaje(pedido: PedidoBase, siteUrl?: string): PedidoMensaje {
  return {
    numero: pedido.numero,
    clienteNombre: pedido.clienteNombre,
    clienteTelefono: pedido.clienteTelefono,
    ciudad: pedido.ciudad,
    transportadora: pedido.transportadora,
    total: pedido.total,
    items: pedido.items.map((i) => aItemMensaje(i, siteUrl)),
  };
}

type ProductoBase = ProductoConPrecios & {
  nombre: string;
  referencia: string;
  slug: string;
  tallas: number[];
  imagenId: string | null;
};

export function aReferenciaMensaje(p: ProductoBase, siteUrl: string): ReferenciaMensaje {
  return {
    nombre: p.nombre,
    referencia: p.referencia,
    tallas: p.tallas,
    precios: modalidadesDisponibles(p).map((m) => ({
      modalidad: m,
      precio: precioModalidad(p, m) ?? 0,
      paresPorPaquete: paresPorPaquete(p, m),
    })),
    imagenUrl: urlImagen(siteUrl, p.imagenId),
    urlProducto: `${sinBarraFinal(siteUrl)}/producto/${p.slug}`,
  };
}
