"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { EstadoPedido } from "@/generated/prisma/enums";
import { db } from "@/lib/prisma";
import { exigirAdmin } from "@/modules/auth/session";
import { limpiarCurva, validarCurva, type Curva } from "@/modules/products/curvas";
import { MODALIDAD_INFO, paresPorPaquete, precioModalidad } from "@/modules/products/modalidades";
import { ESTADO_INFO, puedeTransicionar } from "./estados";
import { cierreSchema, crearPedidoSchema, idSchema, type CampoCliente } from "./schemas";

export type Resultado = { ok: true } | { ok: false; error: string };

export type ResultadoCrearPedido =
  | { ok: true; token: string }
  | { ok: false; error: string; errores?: Partial<Record<CampoCliente, string>> };

const TOTAL_MAXIMO = 1_500_000_000;
const PANEL = "/admin";

// ═══════════════════════════════════════════════════════════════════════════════
// Público: el cliente envía su pedido desde el carrito
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Guarda el pedido como PENDIENTE_WPP. El navegador solo manda QUÉ quiere (producto,
 * modalidad, talla/curva, cantidad); precios y total se calculan aquí con la base de datos.
 */
export async function crearPedido(input: unknown): Promise<ResultadoCrearPedido> {
  const parsed = crearPedidoSchema.safeParse(input);
  if (!parsed.success) {
    const errores: Partial<Record<CampoCliente, string>> = {};
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === "cliente" && typeof issue.path[1] === "string") {
        errores[issue.path[1] as CampoCliente] ??= issue.message;
      }
    }
    const general = parsed.error.issues.find((i) => i.path[0] !== "cliente");
    return { ok: false, error: general ? general.message : "Revisa tus datos", errores };
  }

  const { claveIdempotencia, cliente, items, sitioWeb } = parsed.data;
  if (sitioWeb) return { ok: false, error: "No pudimos procesar el pedido." };

  // Reintento del mismo envío (doble toque, señal lenta): devolver el pedido ya creado.
  const previo = await db().pedido.findUnique({ where: { claveIdempotencia }, select: { token: true } });
  if (previo) return { ok: true, token: previo.token };

  const ids = [...new Set(items.map((i) => i.productoId))];
  const productos = await db().producto.findMany({ where: { id: { in: ids }, activo: true } });
  const porId = new Map(productos.map((p) => [p.id, p]));

  const lineas: Prisma.ItemPedidoCreateWithoutPedidoInput[] = [];
  for (const item of items) {
    const p = porId.get(item.productoId);
    if (!p) return { ok: false, error: "Una de las referencias ya no está disponible. Revisa tu carrito." };

    const precio = precioModalidad(p, item.modalidad);
    if (precio == null) {
      return {
        ok: false,
        error: `${p.nombre} ya no se vende por ${MODALIDAD_INFO[item.modalidad].etiqueta.toLowerCase()}. Quítalo del carrito.`,
      };
    }

    const porPaquete = paresPorPaquete(p, item.modalidad);
    let talla: number | null = null;
    let curva: Curva | null = null;
    if (MODALIDAD_INFO[item.modalidad].porCurva) {
      curva = limpiarCurva(item.curva ?? {});
      const error = validarCurva(curva, p.tallas, porPaquete);
      if (error) return { ok: false, error: `${p.nombre}: ${error}` };
    } else {
      if (item.talla == null || !p.tallas.includes(item.talla)) {
        return { ok: false, error: `${p.nombre}: elige una talla disponible.` };
      }
      talla = item.talla;
    }

    lineas.push({
      producto: { connect: { id: p.id } },
      referencia: p.referencia,
      nombreProducto: p.nombre,
      modalidad: item.modalidad,
      talla,
      curva: curva ?? Prisma.DbNull,
      cantidad: item.cantidad,
      paresTotales: porPaquete * item.cantidad,
      precioUnitario: precio,
      subtotal: precio * item.cantidad,
    });
  }

  const total = lineas.reduce((acc, l) => acc + l.subtotal, 0);
  if (total > TOTAL_MAXIMO) {
    return { ok: false, error: "El pedido es muy grande para la tienda en línea. Escríbenos directo por WhatsApp." };
  }

  try {
    const pedido = await db().pedido.create({
      data: {
        claveIdempotencia,
        clienteNombre: cliente.nombre,
        clienteTelefono: cliente.telefono,
        ciudad: cliente.ciudad,
        transportadora: cliente.transportadora,
        total,
        items: { create: lineas },
      },
      select: { token: true },
    });
    revalidatePath(PANEL);
    return { ok: true, token: pedido.token };
  } catch (e) {
    // Dos envíos simultáneos con la misma clave: el segundo choca con el índice único.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const existente = await db().pedido.findUnique({ where: { claveIdempotencia }, select: { token: true } });
      if (existente) return { ok: true, token: existente.token };
    }
    console.error("[crearPedido]", e);
    return { ok: false, error: "No pudimos guardar el pedido. Intenta de nuevo en un momento." };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// Panel: todas verifican sesión (las Server Actions son endpoints POST públicos)
// ═══════════════════════════════════════════════════════════════════════════════

async function autorizar(id: unknown): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    await exigirAdmin();
  } catch {
    return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  }
  const r = idSchema.safeParse(id);
  return r.success ? { ok: true, id: r.data } : { ok: false, error: "Pedido inválido" };
}

/**
 * Cambia el estado con control de concurrencia optimista: el UPDATE solo aplica si el
 * estado sigue siendo el que se leyó. Si otra persona lo cambió entretanto, no se pisa.
 */
async function cambiarEstado(
  id: string,
  hacia: EstadoPedido,
  extra: (actual: { total: number; valorFinal: number | null }) => Prisma.PedidoUpdateManyMutationInput,
): Promise<Resultado> {
  const actual = await db().pedido.findUnique({
    where: { id },
    select: { estado: true, total: true, valorFinal: true },
  });
  if (!actual) return { ok: false, error: "Pedido no encontrado" };
  if (actual.estado === hacia) return { ok: true };
  if (!puedeTransicionar(actual.estado, hacia)) {
    return {
      ok: false,
      error: `No se puede pasar de "${ESTADO_INFO[actual.estado].etiqueta}" a "${ESTADO_INFO[hacia].etiqueta}"`,
    };
  }
  const r = await db().pedido.updateMany({
    where: { id, estado: actual.estado },
    data: { ...extra(actual), estado: hacia },
  });
  if (r.count === 0) return { ok: false, error: "Alguien más actualizó este pedido. Recarga la página." };
  revalidatePath(PANEL);
  return { ok: true };
}

/** Un clic: venta cerrada en WhatsApp. El valor final arranca igual al total estimado. */
export async function completarPedido(pedidoId: string): Promise<Resultado> {
  const a = await autorizar(pedidoId);
  if (!a.ok) return a;
  return cambiarEstado(a.id, "COMPLETADO", (actual) => ({
    completadoAt: new Date(),
    canceladoAt: null,
    valorFinal: actual.valorFinal ?? actual.total,
  }));
}

export async function cancelarPedido(pedidoId: string): Promise<Resultado> {
  const a = await autorizar(pedidoId);
  if (!a.ok) return a;
  return cambiarEstado(a.id, "CANCELADO", () => ({ canceladoAt: new Date(), completadoAt: null }));
}

/** Deshace un Completado o Cancelado por error. Conserva valor final y ganancia ya escritos. */
export async function reabrirPedido(pedidoId: string): Promise<Resultado> {
  const a = await autorizar(pedidoId);
  if (!a.ok) return a;
  return cambiarEstado(a.id, "PENDIENTE_WPP", () => ({ completadoAt: null, canceladoAt: null }));
}

/** Valor final y ganancia (opcionales) de una venta completada. */
export async function guardarCierre(
  pedidoId: string,
  datos: { valorFinal: number | null; ganancia: number | null },
): Promise<Resultado> {
  const a = await autorizar(pedidoId);
  if (!a.ok) return a;
  const parsed = cierreSchema.safeParse(datos);
  if (!parsed.success) return { ok: false, error: "Revisa los valores: deben ser pesos sin decimales" };

  const r = await db().pedido.updateMany({
    where: { id: a.id, estado: "COMPLETADO" },
    data: { valorFinal: parsed.data.valorFinal, ganancia: parsed.data.ganancia },
  });
  if (r.count === 0) return { ok: false, error: "Solo se registra valor final en pedidos completados" };
  revalidatePath(PANEL);
  return { ok: true };
}
