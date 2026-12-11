/**
 * Curvas de tallas (puro, sirve en cliente y servidor).
 * Una curva es cuántos pares van por talla dentro de un paquete (docena o caja):
 * { "37": 2, "38": 3, "39": 3, "40": 2, "41": 2 } → 12 pares.
 */

export type Curva = Record<string, number>;

export const TALLA_MIN = 20;
export const TALLA_MAX = 46;
export const TALLAS_POSIBLES = Array.from(
  { length: TALLA_MAX - TALLA_MIN + 1 },
  (_, i) => TALLA_MIN + i,
);

export function totalCurva(curva: Curva): number {
  return Object.values(curva).reduce((acc, n) => acc + n, 0);
}

/**
 * Reparte `total` pares entre las tallas lo más parejo posible.
 * El sobrante va a las tallas del centro, que en calzado son las que más rotan.
 */
export function curvaSugerida(tallas: number[], total: number): Curva {
  const ordenadas = [...new Set(tallas)].sort((a, b) => a - b);
  if (ordenadas.length === 0 || total <= 0) return {};

  const base = Math.floor(total / ordenadas.length);
  let sobrante = total % ordenadas.length;
  const cantidades = new Map(ordenadas.map((t) => [t, base]));

  const centro = (ordenadas.length - 1) / 2;
  const porCercania = [...ordenadas.keys()].sort(
    (a, b) => Math.abs(a - centro) - Math.abs(b - centro) || a - b,
  );
  for (const idx of porCercania) {
    if (sobrante === 0) break;
    const talla = ordenadas[idx];
    cantidades.set(talla, (cantidades.get(talla) ?? 0) + 1);
    sobrante--;
  }

  return limpiarCurva(Object.fromEntries([...cantidades].map(([t, n]) => [String(t), n])));
}

/** Quita ceros y ordena por talla. */
export function limpiarCurva(curva: Curva): Curva {
  return Object.fromEntries(
    Object.entries(curva)
      .filter(([, n]) => n > 0)
      .sort(([a], [b]) => Number(a) - Number(b)),
  );
}

/** Lee una curva desde un campo Json de Prisma de forma segura. */
export function leerCurva(valor: unknown): Curva {
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return {};
  const salida: Curva = {};
  for (const [talla, n] of Object.entries(valor as Record<string, unknown>)) {
    if (/^\d{1,2}$/.test(talla) && typeof n === "number" && Number.isInteger(n) && n > 0) {
      salida[talla] = n;
    }
  }
  return limpiarCurva(salida);
}

/** Devuelve un mensaje de error o null si la curva es válida. */
export function validarCurva(curva: Curva, tallasDisponibles: number[], totalEsperado: number): string | null {
  const permitidas = new Set(tallasDisponibles.map(String));
  for (const [talla, n] of Object.entries(curva)) {
    if (!permitidas.has(talla)) return `La talla ${talla} no está disponible en esta referencia`;
    if (!Number.isInteger(n) || n < 0) return `Cantidad inválida para la talla ${talla}`;
  }
  const total = totalCurva(curva);
  if (total !== totalEsperado) {
    return `La curva suma ${total} pares y debe sumar ${totalEsperado}`;
  }
  return null;
}

/** { "37": 2, "38": 3 } → "37×2, 38×3" */
export function curvaATexto(curva: Curva): string {
  return Object.entries(limpiarCurva(curva))
    .map(([talla, n]) => `${talla}×${n}`)
    .join(", ");
}

/** Firma estable para identificar la misma curva (ej. para agrupar en el carrito). */
export function firmaCurva(curva: Curva): string {
  return curvaATexto(curva).replace(/\s/g, "");
}
