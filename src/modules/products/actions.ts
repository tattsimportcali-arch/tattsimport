"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma";
import { slugify } from "@/lib/formato";
import { exigirAdmin } from "@/modules/auth/session";
import { curvaSugerida, totalCurva, validarCurva } from "./curvas";
import { ErrorImagen, procesarImagen, type ImagenProcesada } from "./imagenes";
import { PARES_POR_DOCENA } from "./modalidades";
import { TAG_PRODUCTOS } from "./queries";
import {
  cambiosRapidosSchema,
  leerFormularioProducto,
  productoFormSchema,
  type CambioRapido,
  type CampoProducto,
} from "./schemas";

export type EstadoFormProducto = {
  mensaje: string | null;
  errores: Partial<Record<CampoProducto, string>>;
};

export type ResultadoProducto = { ok: true; mensaje?: string } | { ok: false; error: string };

const RUTA_PANEL = "/admin/productos";

/** La tienda muestra el cambio al instante: se invalida el catálogo en caché. */
function refrescarCatalogo() {
  updateTag(TAG_PRODUCTOS);
  revalidatePath(RUTA_PANEL);
}

async function sesionValida(): Promise<boolean> {
  try {
    await exigirAdmin();
    return true;
  } catch {
    return false;
  }
}

/** Crea o edita una referencia (si viene `id`, edita). */
export async function guardarProducto(_prev: EstadoFormProducto, formData: FormData): Promise<EstadoFormProducto> {
  if (!(await sesionValida())) return { mensaje: "Tu sesión expiró. Vuelve a iniciar sesión.", errores: {} };

  const parsed = productoFormSchema.safeParse(leerFormularioProducto(formData));
  const errores: Partial<Record<CampoProducto, string>> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const campo = issue.path[0] as CampoProducto | undefined;
      if (campo) errores[campo] ??= issue.message;
    }
    return { mensaje: "Revisa los campos marcados", errores };
  }
  const d = parsed.data;

  if ([d.precioUnidad, d.precioPar, d.precioDocena, d.precioCaja].every((p) => p == null)) {
    errores.precios = "Define el precio de al menos una modalidad";
  }

  // Si la modalidad se vende, su curva debe cuadrar exacto. Si no se vende y la curva no
  // cuadra, se guarda la sugerida para que activarla después (o en la edición rápida) no rompa nada.
  let curvaDocena = d.curvaDocena;
  let curvaCaja = d.curvaCaja;
  if (d.precioDocena != null) {
    const error = validarCurva(curvaDocena, d.tallas, PARES_POR_DOCENA);
    if (error) errores.curvaDocena = error;
  } else if (validarCurva(curvaDocena, d.tallas, PARES_POR_DOCENA)) {
    curvaDocena = curvaSugerida(d.tallas, PARES_POR_DOCENA);
  }
  if (d.precioCaja != null) {
    const error = validarCurva(curvaCaja, d.tallas, d.paresPorCaja);
    if (error) errores.curvaCaja = error;
  } else if (totalCurva(curvaCaja) !== d.paresPorCaja || validarCurva(curvaCaja, d.tallas, d.paresPorCaja)) {
    curvaCaja = curvaSugerida(d.tallas, d.paresPorCaja);
  }

  let imagen: ImagenProcesada | null = null;
  const archivo = formData.get("imagen");
  if (archivo instanceof File && archivo.size > 0) {
    try {
      imagen = await procesarImagen(archivo);
    } catch (e) {
      errores.imagen = e instanceof ErrorImagen ? e.message : "No se pudo procesar la foto";
    }
  } else if (!d.id) {
    errores.imagen = "Sube una foto de la referencia";
  }

  if (Object.keys(errores).length > 0) return { mensaje: "Revisa los campos marcados", errores };

  const datos = {
    nombre: d.nombre,
    referencia: d.referencia,
    slug: `${slugify(d.nombre)}-${slugify(d.referencia)}`,
    categoria: d.categoria,
    descripcion: d.descripcion,
    precioUnidad: d.precioUnidad,
    precioPar: d.precioPar,
    precioDocena: d.precioDocena,
    precioCaja: d.precioCaja,
    paresPorCaja: d.paresPorCaja,
    tallas: d.tallas,
    curvaDocena,
    curvaCaja,
    activo: d.activo,
  };

  let guardadoId: string;
  try {
    guardadoId = await db().$transaction(async (tx) => {
      const nuevaImagen = imagen ? await tx.imagenProducto.create({ data: imagen }) : null;
      const conImagen = nuevaImagen ? { imagenId: nuevaImagen.id } : {};

      if (d.id) {
        const actual = await tx.producto.findUnique({ where: { id: d.id }, select: { imagenId: true } });
        if (!actual) throw new Error("PRODUCTO_NO_EXISTE");
        await tx.producto.update({ where: { id: d.id }, data: { ...datos, ...conImagen } });
        // URLs de imagen inmutables (/api/imagenes/<id>): la foto vieja se borra y la nueva
        // tiene otra URL, así ningún navegador ni CDN sigue mostrando la anterior.
        if (nuevaImagen && actual.imagenId) await tx.imagenProducto.delete({ where: { id: actual.imagenId } });
        return d.id;
      }
      const creado = await tx.producto.create({ data: { ...datos, ...conImagen }, select: { id: true } });
      return creado.id;
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { mensaje: "Ya existe una referencia con ese código", errores: { referencia: "Este código ya está en uso" } };
    }
    if (e instanceof Error && e.message === "PRODUCTO_NO_EXISTE") {
      return { mensaje: "La referencia ya no existe", errores: {} };
    }
    console.error("[guardarProducto]", e);
    return { mensaje: "No se pudo guardar. Intenta de nuevo.", errores: {} };
  }

  refrescarCatalogo();
  // "Guardar y crear otra": abre un formulario nuevo con esta referencia como plantilla.
  if (d.intencion === "otra") redirect(`${RUTA_PANEL}/nuevo?base=${guardadoId}&creada=${encodeURIComponent(d.referencia)}`);
  redirect(`${RUTA_PANEL}?guardado=${encodeURIComponent(d.referencia)}`);
}

/**
 * Edición rápida del día: visibilidad y precios de varias referencias en una sola transacción.
 * Si un cambio deja una referencia sin ningún precio, se rechaza todo el lote con el motivo.
 */
export async function actualizacionRapida(cambios: CambioRapido[]): Promise<ResultadoProducto> {
  if (!(await sesionValida())) return { ok: false, error: "Tu sesión expiró. Vuelve a iniciar sesión." };
  const parsed = cambiosRapidosSchema.safeParse(cambios);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };

  const sinPrecio = parsed.data.find(
    (c) => c.precioUnidad == null && c.precioPar == null && c.precioDocena == null && c.precioCaja == null,
  );
  if (sinPrecio) {
    const p = await db().producto.findUnique({ where: { id: sinPrecio.id }, select: { referencia: true } });
    return { ok: false, error: `La referencia ${p?.referencia ?? ""} quedó sin precios: deja al menos uno.` };
  }

  try {
    await db().$transaction(
      parsed.data.map(({ id, ...datos }) => db().producto.update({ where: { id }, data: datos })),
    );
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return { ok: false, error: "Una referencia ya no existe. Recarga la página." };
    }
    console.error("[actualizacionRapida]", e);
    return { ok: false, error: "No se pudieron guardar los cambios" };
  }

  refrescarCatalogo();
  const n = parsed.data.length;
  return { ok: true, mensaje: `${n} ${n === 1 ? "referencia actualizada" : "referencias actualizadas"}. La tienda ya muestra los cambios.` };
}

/**
 * Borra la referencia. Los pedidos históricos NO se pierden: cada ítem guarda una copia de
 * nombre/referencia/precio. Para dejar de venderla sin borrarla, es mejor ocultarla.
 */
export async function eliminarProducto(id: string): Promise<ResultadoProducto> {
  if (!(await sesionValida())) return { ok: false, error: "Tu sesión expiró" };
  if (typeof id !== "string" || id.length > 40) return { ok: false, error: "Datos inválidos" };

  try {
    await db().$transaction(async (tx) => {
      const p = await tx.producto.delete({ where: { id }, select: { imagenId: true } });
      if (p.imagenId) await tx.imagenProducto.delete({ where: { id: p.imagenId } });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return { ok: false, error: "La referencia ya no existe" };
    }
    console.error("[eliminarProducto]", e);
    return { ok: false, error: "No se pudo eliminar" };
  }
  refrescarCatalogo();
  return { ok: true };
}
