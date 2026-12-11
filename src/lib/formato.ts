/**
 * Utilidades de formato puras (sirven en servidor y cliente).
 * El formato de dinero es manual a propósito: Intl puede variar entre Node y
 * navegadores (espacios, símbolo) y eso causa errores de hidratación.
 */

export function formatCOP(valor: number): string {
  const signo = valor < 0 ? "-" : "";
  const entero = Math.round(Math.abs(valor)).toString();
  return `${signo}$${entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** "150.000" | "$150,000" | " 150000 " → 150000. Devuelve null si no hay dígitos. */
export function parsearPesos(texto: string | null | undefined): number | null {
  if (texto == null) return null;
  const digitos = String(texto).replace(/[^\d]/g, "");
  if (!digitos) return null;
  const n = Number.parseInt(digitos, 10);
  return Number.isSafeInteger(n) ? n : null;
}

/**
 * Normaliza un celular colombiano a formato wa.me: 57 + 10 dígitos empezando en 3.
 * Acepta "300 123 4567", "+57 300-123-4567", "573001234567". Devuelve null si no es válido.
 */
export function normalizarCelularCO(entrada: string): string | null {
  const d = entrada.replace(/\D/g, "");
  const local = d.length === 12 && d.startsWith("57") ? d.slice(2) : d;
  return /^3\d{9}$/.test(local) ? `57${local}` : null;
}

/** 573001234567 → "+57 300 123 4567" */
export function formatCelular(normalizado: string): string {
  const d = normalizado.replace(/\D/g, "");
  const local = d.startsWith("57") ? d.slice(2) : d;
  if (local.length !== 10) return normalizado;
  return `+57 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Colapsa saltos de línea y espacios: evita que texto del usuario "inyecte" líneas en un mensaje. */
export function enUnaLinea(texto: string | null | undefined, max = 300): string {
  return (texto ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

const ZONA = "America/Bogota";

/** Solo en servidor o pasando el string ya formateado al cliente (evita desajustes de hidratación). */
export function formatFechaHora(fecha: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: ZONA,
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(fecha);
}

/** "9:30 a. m." en hora de Colombia. */
export function formatHora(fecha: Date): string {
  return new Intl.DateTimeFormat("es-CO", { timeZone: ZONA, hour: "numeric", minute: "2-digit" }).format(fecha);
}

export function formatFechaLarga(fecha: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: ZONA,
    dateStyle: "long",
    timeStyle: "short",
  }).format(fecha);
}
