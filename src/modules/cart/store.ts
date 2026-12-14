/**
 * Carrito en el navegador (localStorage) con useSyncExternalStore:
 * sin librerías, sin errores de hidratación y sincronizado entre pestañas.
 *
 * Los precios aquí son REFERENCIALES para mostrar. El total oficial lo calcula
 * el servidor al crear el pedido con los precios vigentes de la base de datos.
 */
import { useSyncExternalStore } from "react";
import { firmaCurva, type Curva } from "@/modules/products/curvas";
import { esModalidad, type Modalidad } from "@/modules/products/modalidades";

export type LineaCarrito = {
  clave: string;
  productoId: string;
  slug: string;
  nombre: string;
  referencia: string;
  imagenId: string | null;
  modalidad: Modalidad;
  talla: number | null;
  curva: Curva | null;
  cantidad: number;
  precioUnitario: number;
  paresPorPaquete: number;
};

type Estado = { lineas: LineaCarrito[]; version: number };

const CLAVE_STORAGE = "tatts:carrito:v1";
const MAX_CANTIDAD = 500;
const VACIO: Estado = { lineas: [], version: 0 };

let estado: Estado = VACIO;
let cargado = false;
const oyentes = new Set<() => void>();

function lineaValida(l: unknown): l is LineaCarrito {
  if (!l || typeof l !== "object") return false;
  const x = l as Record<string, unknown>;
  return (
    typeof x.clave === "string" &&
    typeof x.productoId === "string" &&
    typeof x.nombre === "string" &&
    esModalidad(x.modalidad) &&
    (x.talla === null || typeof x.talla === "number") &&
    (x.curva === null || (typeof x.curva === "object" && !Array.isArray(x.curva))) &&
    typeof x.cantidad === "number" &&
    typeof x.precioUnitario === "number"
  );
}

/**
 * Limpia lo que venga de localStorage. Los carritos guardados cuando existía "Unidad"
 * pasan a "Par" (en calzado es lo mismo) y, si ya había esa talla por par, se suman.
 */
export function normalizarLineas(crudas: unknown[]): LineaCarrito[] {
  const porClave = new Map<string, LineaCarrito>();
  for (const cruda of crudas) {
    const l =
      cruda && typeof cruda === "object" && (cruda as { modalidad?: unknown }).modalidad === "UNIDAD"
        ? { ...cruda, modalidad: "PAR" }
        : cruda;
    if (!lineaValida(l)) continue;
    const clave = claveLinea(l.productoId, l.modalidad, l.talla, l.curva);
    const previa = porClave.get(clave);
    porClave.set(
      clave,
      previa ? { ...previa, cantidad: Math.min(MAX_CANTIDAD, previa.cantidad + l.cantidad) } : { ...l, clave },
    );
  }
  return [...porClave.values()];
}

function leerStorage(): Estado {
  try {
    const crudo = window.localStorage.getItem(CLAVE_STORAGE);
    if (!crudo) return VACIO;
    const datos = JSON.parse(crudo) as { lineas?: unknown };
    const lineas = Array.isArray(datos.lineas) ? normalizarLineas(datos.lineas) : [];
    return { lineas, version: 0 };
  } catch {
    return VACIO;
  }
}

function asegurarCarga() {
  if (cargado || typeof window === "undefined") return;
  cargado = true;
  estado = leerStorage();
}

function escribir(lineas: LineaCarrito[], nuevaAdicion = false) {
  estado = { lineas, version: nuevaAdicion ? estado.version + 1 : estado.version };
  try {
    window.localStorage.setItem(CLAVE_STORAGE, JSON.stringify({ lineas }));
  } catch {
    // Modo privado o almacenamiento lleno: el carrito sigue funcionando en memoria.
  }
  oyentes.forEach((f) => f());
}

function suscribir(cb: () => void) {
  asegurarCarga();
  oyentes.add(cb);
  const alCambiarOtraPestana = (e: StorageEvent) => {
    if (e.key !== CLAVE_STORAGE) return;
    estado = leerStorage();
    oyentes.forEach((f) => f());
  };
  window.addEventListener("storage", alCambiarOtraPestana);
  return () => {
    oyentes.delete(cb);
    window.removeEventListener("storage", alCambiarOtraPestana);
  };
}

const leerEstado = () => {
  asegurarCarga();
  return estado;
};
const leerEstadoServidor = () => VACIO;

export function claveLinea(productoId: string, modalidad: Modalidad, talla: number | null, curva: Curva | null) {
  return `${productoId}|${modalidad}|${talla ?? ""}|${curva ? firmaCurva(curva) : ""}`;
}

// ─── Acciones (referencias estables: se pueden usar fuera de React) ───────────

export function agregarAlCarrito(nueva: Omit<LineaCarrito, "clave">) {
  asegurarCarga();
  const clave = claveLinea(nueva.productoId, nueva.modalidad, nueva.talla, nueva.curva);
  const existente = estado.lineas.find((l) => l.clave === clave);
  const lineas = existente
    ? estado.lineas.map((l) =>
        l.clave === clave
          ? { ...l, ...nueva, clave, cantidad: Math.min(MAX_CANTIDAD, l.cantidad + nueva.cantidad) }
          : l,
      )
    : [...estado.lineas, { ...nueva, clave, cantidad: Math.min(MAX_CANTIDAD, nueva.cantidad) }];
  escribir(lineas, true);
}

export function cambiarCantidad(clave: string, cantidad: number) {
  const n = Math.max(1, Math.min(MAX_CANTIDAD, Math.round(cantidad)));
  escribir(estado.lineas.map((l) => (l.clave === clave ? { ...l, cantidad: n } : l)));
}

export function quitarDelCarrito(clave: string) {
  escribir(estado.lineas.filter((l) => l.clave !== clave));
}

export function vaciarCarrito() {
  escribir([]);
}

// ─── Hooks ─────────────────────────────────────────────────────────────────────

export function useCarrito() {
  const { lineas, version } = useSyncExternalStore(suscribir, leerEstado, leerEstadoServidor);
  const total = lineas.reduce((acc, l) => acc + l.precioUnitario * l.cantidad, 0);
  const pares = lineas.reduce((acc, l) => acc + l.paresPorPaquete * l.cantidad, 0);
  return { lineas, version, total, pares, referencias: lineas.length };
}

const noop = () => () => {};

/** false durante el render del servidor y la hidratación; true después. */
export function useHidratado() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
