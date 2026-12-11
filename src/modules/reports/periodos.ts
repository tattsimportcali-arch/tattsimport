/**
 * Lógica de fechas de los reportes, en hora de Colombia (America/Bogota). Puro y testeable.
 *
 * Colombia está en UTC-5 todo el año (no usa horario de verano desde 1993), así que la
 * medianoche en Bogotá es siempre las 05:00 UTC. Aun así, la fecha "de hoy" se obtiene con
 * Intl en la zona America/Bogota: nunca con la zona del servidor (Vercel corre en UTC y a
 * las 7 p. m. de Cali ya sería "mañana").
 *
 * Los rangos son semiabiertos: [desde, hasta).
 */

export const ZONA_COLOMBIA = "America/Bogota";
const DESFASE_HORAS = 5; // UTC-5
const MS_DIA = 24 * 60 * 60 * 1000;

export type Periodo = "dia" | "semana" | "mes";
export const PERIODOS: readonly Periodo[] = ["dia", "semana", "mes"];

/** Fecha de calendario sin hora. */
export type Dia = { anio: number; mes: number; dia: number };

export function esPeriodo(v: unknown): v is Periodo {
  return v === "dia" || v === "semana" || v === "mes";
}

/** Día de calendario en Colombia para un instante dado. */
export function diaEnColombia(instante: Date): Dia {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_COLOMBIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instante);
  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value);
  return { anio: valor("year"), mes: valor("month"), dia: valor("day") };
}

/** Instante UTC de la medianoche en Colombia de ese día. */
export function inicioDelDia(d: Dia): Date {
  return new Date(Date.UTC(d.anio, d.mes - 1, d.dia, DESFASE_HORAS));
}

export function sumarDias(d: Dia, n: number): Dia {
  const t = new Date(Date.UTC(d.anio, d.mes - 1, d.dia) + n * MS_DIA);
  return { anio: t.getUTCFullYear(), mes: t.getUTCMonth() + 1, dia: t.getUTCDate() };
}

export function sumarMeses(d: Dia, n: number): Dia {
  const t = new Date(Date.UTC(d.anio, d.mes - 1 + n, 1));
  return { anio: t.getUTCFullYear(), mes: t.getUTCMonth() + 1, dia: 1 };
}

/** Lunes = 0 … domingo = 6 (en Colombia la semana empieza el lunes). */
function diaDeLaSemana(d: Dia): number {
  return (new Date(Date.UTC(d.anio, d.mes - 1, d.dia)).getUTCDay() + 6) % 7;
}

export function aISO(d: Dia): string {
  return `${d.anio}-${String(d.mes).padStart(2, "0")}-${String(d.dia).padStart(2, "0")}`;
}

/** "2026-12-11" → Dia. Devuelve null si no es una fecha real. */
export function desdeISO(texto: unknown): Dia | null {
  if (typeof texto !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  const [anio, mes, dia] = texto.split("-").map(Number);
  const t = new Date(Date.UTC(anio, mes - 1, dia));
  if (t.getUTCFullYear() !== anio || t.getUTCMonth() !== mes - 1 || t.getUTCDate() !== dia) return null;
  return { anio, mes, dia };
}

const comparar = (a: Dia, b: Dia) => aISO(a).localeCompare(aISO(b));

export type Rango = {
  periodo: Periodo;
  /** Primer día del período. */
  inicio: Dia;
  /** Instantes UTC para consultar la base de datos: [desde, hasta). */
  desde: Date;
  hasta: Date;
  /** Días que cubre el período (para la tabla resumen). */
  dias: Dia[];
  titulo: string;
  /** true si el período contiene el día de hoy. */
  esActual: boolean;
  anterior: string;
  /** null si el siguiente período está en el futuro. */
  siguiente: string | null;
};

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS_SEMANA = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

export function nombreDia(d: Dia): string {
  return `${DIAS_SEMANA[diaDeLaSemana(d)]} ${d.dia} de ${MESES[d.mes - 1]}`;
}

export function nombreDiaCorto(d: Dia): string {
  return `${DIAS_SEMANA[diaDeLaSemana(d)].slice(0, 3)} ${d.dia}`;
}

/**
 * Rango del período que contiene `referencia`.
 * - dia: ese día.
 * - semana: de lunes a domingo.
 * - mes: del 1 al último día del mes.
 */
export function rangoDelPeriodo(periodo: Periodo, referencia: Dia, ahora = new Date()): Rango {
  const hoy = diaEnColombia(ahora);
  let inicio: Dia;
  let fin: Dia; // exclusivo
  let titulo: string;

  if (periodo === "dia") {
    inicio = referencia;
    fin = sumarDias(referencia, 1);
    titulo = comparar(referencia, hoy) === 0 ? `Hoy, ${nombreDia(referencia)}` : nombreDia(referencia);
  } else if (periodo === "semana") {
    inicio = sumarDias(referencia, -diaDeLaSemana(referencia));
    fin = sumarDias(inicio, 7);
    const domingo = sumarDias(inicio, 6);
    titulo =
      inicio.mes === domingo.mes
        ? `Semana del ${inicio.dia} al ${domingo.dia} de ${MESES[inicio.mes - 1]}`
        : `Semana del ${inicio.dia} de ${MESES[inicio.mes - 1]} al ${domingo.dia} de ${MESES[domingo.mes - 1]}`;
  } else {
    inicio = { anio: referencia.anio, mes: referencia.mes, dia: 1 };
    fin = sumarMeses(inicio, 1);
    const nombre = MESES[inicio.mes - 1];
    titulo = `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} de ${inicio.anio}`;
  }

  const dias: Dia[] = [];
  for (let d = inicio; comparar(d, fin) < 0; d = sumarDias(d, 1)) dias.push(d);

  const anterior =
    periodo === "dia" ? sumarDias(inicio, -1) : periodo === "semana" ? sumarDias(inicio, -7) : sumarMeses(inicio, -1);

  return {
    periodo,
    inicio,
    desde: inicioDelDia(inicio),
    hasta: inicioDelDia(fin),
    dias,
    titulo,
    esActual: comparar(inicio, hoy) <= 0 && comparar(hoy, fin) < 0,
    anterior: aISO(anterior),
    siguiente: comparar(fin, hoy) <= 0 ? aISO(fin) : null,
  };
}

/** Rango del día de hoy en Colombia (para el resumen del panel). */
export function rangoHoy(ahora = new Date()): Rango {
  return rangoDelPeriodo("dia", diaEnColombia(ahora), ahora);
}
